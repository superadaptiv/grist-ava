// ======================================================
// KALENDERABO  ·  Teil der Zeiterfassung (ab v4.4)
// Termine aus einem abonnierten Kalender (ICS-Link von iCloud, Google, Outlook …)
// erscheinen in der Zeiterfassung als Vorschläge und werden mit einem Klick zur Buchung.
//
// Warum über Grist? Kalender-Server erlauben keinen Abruf aus fremden Webseiten (CORS),
// das Widget im Browser kann den Link also nicht selbst laden. Grist holt ihn mit der
// Formel-Funktion REQUEST (Server-Einstellung GRIST_ENABLE_REQUEST_FUNCTION=true) und
// legt die Termine als JSON in die Spalte „Termine“ der Tabelle „Kalender“.
// Nutzt die Helfer aus app.js und zeit.js (db, apply, esc, toast, zdb, ztRange …).
// ======================================================
"use strict";

const KAL = { table: "Kalender", col: "Kalender_ID" };

// Formel der Spalte Kalender.Termine (Python, läuft in Grist)
const KAL_FORMULA = String.raw`# Kalenderabo (LV-App): holt den ICS-Link und gibt die Termine als JSON zurück
import json, re, datetime
abruf = $Abruf or 0
url = ($Url or "").strip()
if not url:
  return ""
if url.lower().startswith("webcal://"):
  url = "https://" + url[9:]
try:
  r = REQUEST(url, headers={"User-Agent": "Mozilla/5.0 (Grist Kalenderabo)", "Accept": "text/calendar, */*", "X-Abruf": str(abruf)})
except Exception as e:
  if type(e).__name__ == "RequestingError":
    raise
  return json.dumps({"fehler": str(e), "abruf": abruf})
if r.status_code >= 400:
  return json.dumps({"fehler": "Der Kalender-Server antwortet mit %s %s" % (r.status_code, r.reason), "abruf": abruf})
text = r.content.decode("utf-8", "replace")
if "BEGIN:VCALENDAR" not in text:
  return json.dumps({"fehler": "Unter dem Link liegt kein Kalender (ICS).", "abruf": abruf})
lines = re.sub(r"\r?\n[ \t]", "", text).splitlines()
heute = datetime.date.today()
von = (heute - datetime.timedelta(days=100)).strftime("%Y%m%d")
bis = (heute + datetime.timedelta(days=10)).strftime("%Y%m%d")
def txt(v):
  return re.sub(r"\\(.)", lambda m: "\n" if m.group(1) in "nN" else m.group(1), v)
termine, ev, tiefe = [], None, 0
for ln in lines:
  if ln.startswith("BEGIN:"):
    if ev is None:
      if ln.strip() == "BEGIN:VEVENT":
        ev, tiefe = {}, 0
    else:
      tiefe += 1
    continue
  if ln.startswith("END:"):
    if ev is None:
      continue
    if tiefe:
      tiefe -= 1
      continue
    s = ev.get("s")
    if s and ev.get("status") != "CANCELLED":
      ende = (ev.get("e") or s)[:8]
      rid = (ev.get("rid") or "")[:8]
      if ev.get("rr") or (s[:8] <= bis and ende >= von) or (rid and von <= rid <= bis):
        ev.pop("status", None)
        termine.append(ev)
    ev = None
    continue
  if ev is None or tiefe:
    continue
  m = re.match(r"([A-Za-z-]+)([^:]*):(.*)", ln)
  if not m:
    continue
  k, p, v = m.group(1).upper(), m.group(2), m.group(3).strip()
  tz = re.search(r"TZID=\"?([^;:\"]+)", p)
  if k == "UID":
    ev["uid"] = v
  elif k == "SUMMARY":
    ev["t"] = txt(v)[:200]
  elif k == "LOCATION":
    ev["o"] = txt(v)[:200]
  elif k == "DESCRIPTION":
    ev["b"] = txt(v)[:300]
  elif k == "STATUS":
    ev["status"] = v.upper()
  elif k == "DTSTART":
    ev["s"] = v
    if tz:
      ev["tz"] = tz.group(1)
  elif k == "DTEND":
    ev["e"] = v
  elif k == "DURATION":
    ev["d"] = v
  elif k == "RRULE":
    ev["rr"] = v
  elif k == "EXDATE":
    ev.setdefault("ex", []).extend(v.split(","))
  elif k == "RECURRENCE-ID":
    ev["rid"] = v
stand = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")
return json.dumps({"stand": stand, "abruf": abruf, "termine": termine}, ensure_ascii=False, separators=(",", ":"))
`;

const KAL_COLS = [
  { id: "Name", type: "Text" },
  { id: "Person", type: "Text" },
  { id: "Url", type: "Text", label: "Kalender-Link (ICS)" },
  { id: "Abruf", type: "Numeric", label: "Abruf angestoßen" },
  { id: "Ausgeblendet", type: "Text" },
  { id: "Termine", type: "Text", isFormula: true, formula: KAL_FORMULA }
];
const KAL_AUTO_MIN = 15;     // so oft (Minuten) holt die App beim Öffnen der Zeiterfassung neu

const kdb = { hasTable: false, cals: [], memo: null, bumped: 0, poll: null, more: false };

// ------------------------------------------------------
// Daten
// ------------------------------------------------------
async function kalFetch() {
  const t = await grist.docApi.fetchTable(KAL.table).catch(() => null);
  kdb.hasTable = !!t;
  kdb.cals = rows(t).map(r => ({
    id: r.id, name: r.Name || "", person: r.Person || "", url: String(r.Url || "").trim(), abruf: num(r.Abruf),
    hidden: new Set(String(r.Ausgeblendet || "").split("\n").map(s => s.trim()).filter(Boolean)),
    ...kalRead(r.Termine, num(r.Abruf))
  }));
  kdb.memo = null;
}
// Zellwert der Formel lesen: JSON, leer oder Grist-Fehler ["E", Name, Meldung]
function kalRead(v, abruf) {
  if (Array.isArray(v) && v[0] === "E") return { state: "error", error: kalErrText(String(v[2] || v[1] || "")), events: [] };
  if (Array.isArray(v) && v[0] === "P") return { state: "loading", events: [] };
  if (!v) return { state: "loading", events: [] };
  try {
    const j = JSON.parse(v);
    const stale = abruf && j.abruf !== undefined && Number(j.abruf) !== abruf;
    if (j.fehler) return { state: stale ? "loading" : "error", error: kalErrText(j.fehler), events: [] };
    return { state: stale ? "loading" : "ok", stand: j.stand || "", events: Array.isArray(j.termine) ? j.termine : [] };
  } catch (e) { return { state: "error", error: "Die Antwort des Kalenders ist nicht lesbar.", events: [] }; }
}
function kalErrText(m) {
  if (/REQUEST is not enabled/i.test(m)) return "Grist darf noch keine Links abrufen. Auf dem Server GRIST_ENABLE_REQUEST_FUNCTION=true setzen und Grist neu starten (siehe Anleitung).";
  if (/NameError.*REQUEST|REQUEST.*not defined/i.test(m)) return "Diese Grist-Version kennt REQUEST nicht. Bitte Grist aktualisieren.";
  if (/ENOTFOUND|EAI_AGAIN|getaddrinfo/i.test(m)) return "Der Kalender-Server ist von Grist aus nicht erreichbar (Internet/DNS des Servers prüfen).";
  if (/404|403|401/.test(m)) return m + ". Ist der Link noch gültig bzw. der Kalender noch öffentlich?";
  return m;
}
const kalMine = () => kdb.cals.filter(c => c.url && (!c.person || !ztPerson() || c.person === ztPerson()));
// Eigener Kalender-Eintrag: mit Namen der eigene, sonst der ohne Namen
const kalOwn = () => kdb.cals.find(c => c.person === ztPerson()) || kdb.cals.find(c => !c.person) || null;

// ------------------------------------------------------
// ICS-Zeiten und Wiederholungen
// ------------------------------------------------------
function kalParse(v, tz) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/.exec(String(v || ""));
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3], allDay: m[4] == null, h: +(m[4] || 0), mi: +(m[5] || 0), utc: !!m[7], tz: m[7] ? null : tz || null };
}
// Abweichung einer Zeitzone von UTC in Minuten zum Zeitpunkt ms
const kalTzFmt = {};
function kalTzOffset(tz, ms) {
  const f = kalTzFmt[tz] || (kalTzFmt[tz] = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }));
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - Math.floor(ms / 60000) * 60000) / 60000;
}
// Wandzeit (ggf. mit TZID) → absoluter Zeitpunkt (Date)
function kalAbs(t) {
  const wall = Date.UTC(t.y, t.mo - 1, t.d, t.h, t.mi);
  if (t.utc) return new Date(wall);
  if (t.tz) {
    try {
      let ms = wall - kalTzOffset(t.tz, wall) * 60000;
      ms = wall - kalTzOffset(t.tz, ms) * 60000;
      return new Date(ms);
    } catch (e) { /* unbekannte Zeitzone (z. B. Windows-Namen): als Ortszeit lesen */ }
  }
  return new Date(t.y, t.mo - 1, t.d, t.h, t.mi);
}
const kalLocalKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const kalWallKey = t => `${t.y}-${String(t.mo).padStart(2, "0")}-${String(t.d).padStart(2, "0")}`;
const kalWallOf = (t, k) => { const [y, mo, d] = k.split("-").map(Number); return { ...t, y, mo, d }; };
function kalDurMin(s) {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/.exec(String(s || ""));
  if (!m) return null;
  return ((+m[2] || 0) * 7 * 1440) + ((+m[3] || 0) * 1440) + ((+m[4] || 0) * 60) + (+m[5] || 0);
}
const KAL_WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
// Termintage (Wandzeit-Datum) einer RRULE zwischen from und to (YYYY-MM-DD)
function kalRecur(startKey, rr, from, to) {
  const r = Object.fromEntries(String(rr).split(";").map(x => x.split("=")).filter(x => x.length === 2).map(([k, v]) => [k.toUpperCase(), v]));
  const freq = r.FREQ, iv = Math.max(1, Number(r.INTERVAL) || 1), count = Number(r.COUNT) || 0;
  const until = r.UNTIL ? `${r.UNTIL.slice(0, 4)}-${r.UNTIL.slice(4, 6)}-${r.UNTIL.slice(6, 8)}` : null;
  const s = keyDate(startKey), out = [];
  const byday = (r.BYDAY || "").split(",").filter(Boolean).map(x => { const m = /^([+-]?\d+)?([A-Z]{2})$/.exec(x.toUpperCase()); return m ? { n: m[1] ? Number(m[1]) : 0, wd: KAL_WD[m[2]] } : null; }).filter(Boolean);
  const bymd = (r.BYMONTHDAY || "").split(",").filter(Boolean).map(Number);
  let n = 0, guard = 0;
  const take = k => {                                   // false = Ende erreicht
    if (k < startKey) return true;
    if ((until && k > until) || k > to || (count && n >= count)) return false;
    n++;
    if (k >= from) out.push(k);
    return true;
  };
  const ymd = (y, m, d) => dateKey(new Date(Date.UTC(y, m, d)));
  if (freq === "DAILY") {
    for (let k = startKey; guard++ < 20000; k = addDays(k, iv)) if (!take(k)) break;
  } else if (freq === "WEEKLY") {
    const days = (byday.length ? byday.map(b => b.wd) : [s.getUTCDay()]).map(w => (w + 6) % 7).sort((a, b) => a - b);
    for (let w = weekStart(startKey); guard++ < 5000; w = addDays(w, 7 * iv)) {
      let go = true;
      for (const off of days) if (!take(addDays(w, off))) { go = false; break; }
      if (!go) break;
    }
  } else if (freq === "MONTHLY" || freq === "YEARLY") {
    const step = freq === "MONTHLY" ? iv : 12 * iv;
    for (let i = 0; guard++ < 3000; i += step) {
      const y = s.getUTCFullYear(), m = s.getUTCMonth() + i;
      const first = new Date(Date.UTC(y, m, 1)), yy = first.getUTCFullYear(), mm = first.getUTCMonth();
      const last = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
      let ks = [];
      if (byday.length) {
        for (const b of byday) {
          const all = [];
          for (let d = 1; d <= last; d++) if (new Date(Date.UTC(yy, mm, d)).getUTCDay() === b.wd) all.push(d);
          const pick = b.n > 0 ? [all[b.n - 1]] : b.n < 0 ? [all[all.length + b.n]] : all;
          pick.filter(Boolean).forEach(d => ks.push(ymd(yy, mm, d)));
        }
      } else {
        (bymd.length ? bymd : [s.getUTCDate()]).forEach(d => { const dd = d < 0 ? last + 1 + d : d; if (dd >= 1 && dd <= last) ks.push(ymd(yy, mm, dd)); });
      }
      ks = [...new Set(ks)].sort();
      let go = true;
      for (const k of ks) if (!take(k)) { go = false; break; }
      if (!go || ymd(yy, mm, 1) > to) break;
    }
  }
  return out;
}

// Alle Termine eines Kalenders als einzelne Vorkommen im Zeitraum (lokale Tage)
function kalOccurrences(cal, from, to) {
  const out = [], wFrom = addDays(from, -1), wTo = addDays(to, 1);
  const overrides = new Set(cal.events.filter(e => e.rid && e.uid).map(e => e.uid + "|" + kalWallKey(kalParse(e.rid) || {})));
  for (const ev of cal.events) {
    const s = kalParse(ev.s, ev.tz); if (!s) continue;
    const e = ev.e ? kalParse(ev.e, ev.tz || null) : null;
    let dur;                                              // Minuten
    if (s.allDay) dur = e ? Math.round((Date.UTC(e.y, e.mo - 1, e.d) - Date.UTC(s.y, s.mo - 1, s.d)) / 60000) : 1440;
    else dur = e ? Math.round((kalAbs(e) - kalAbs(s)) / 60000) : (kalDurMin(ev.d) ?? 60);
    if (s.allDay ? dur > 1440 : dur > 16 * 60) continue;  // mehrtägig (Urlaub, Messe …) ist keine Buchung
    const startKey = kalWallKey(s);
    const ex = new Set((ev.ex || []).map(x => { const t = kalParse(x); return t ? kalWallKey(t) : ""; }));
    const days = ev.rr && !ev.rid ? kalRecur(startKey, ev.rr, wFrom, wTo) : (startKey >= wFrom && startKey <= wTo ? [startKey] : []);
    for (const k of days) {
      if (ex.has(k)) continue;
      const base = ev.uid || (ev.t || "") + "@" + ev.s;
      const ridKey = ev.rid ? kalWallKey(kalParse(ev.rid) || s) : k;
      if (ev.rr && !ev.rid && overrides.has(base + "|" + k)) continue;   // geänderter Einzeltermin kommt extra
      const key = base + "|" + ridKey;
      if (s.allDay) {
        if (k < from || k > to) continue;
        out.push({ key, cal: cal.id, title: ev.t || "(ohne Titel)", place: ev.o || "", desc: ev.b || "", date: k, start: null, end: null, allDay: true });
        continue;
      }
      const a = kalAbs(kalWallOf(s, k)), b = new Date(a.getTime() + dur * 60000);
      const date = kalLocalKey(a);
      if (date < from || date > to) continue;
      const start = a.getHours() * 60 + a.getMinutes();
      const end = kalLocalKey(b) === date ? b.getHours() * 60 + b.getMinutes() : 24 * 60;
      out.push({ key, cal: cal.id, title: ev.t || "(ohne Titel)", place: ev.o || "", desc: ev.b || "", date, start, end: Math.max(end, start + 15), allDay: false });
    }
  }
  return out;
}
function kalOcc(from, to) {
  const id = from + to + kdb.cals.map(c => c.id + c.stand + c.events.length).join();
  if (kdb.memo?.id === id) return kdb.memo.list;
  const list = kalMine().filter(c => c.events.length).flatMap(c => kalOccurrences(c, from, to));
  kdb.memo = { id, list };
  return list;
}
const kalBooked = o => zdb.entries.some(e => e.kal && e.kal === o.key);
const kalHidden = o => kdb.cals.find(c => c.id === o.cal)?.hidden.has(o.key);
const kalOpen = o => !kalBooked(o) && !kalHidden(o);
const kalFind = key => kalOcc(...kalSpan()).find(o => o.key === key);
// Zeitraum, für den Vorschläge gerechnet werden: sichtbare Woche (oder Monat …) plus Tagesansicht
function kalSpan() {
  const { from, to } = ztRange(), d = typeof ztDayKey === "function" ? ztDayKey() : from;
  return [d < from ? d : from, d > to ? d : to];
}

// Projekt aus Titel/Ort/Beschreibung erraten: Projektnummer, Projektname, Straße
function kalGuessProject(o) {
  const hay = `${o.title} ${o.place} ${o.desc}`.toLowerCase();
  const by = (f, min) => db.projects.find(p => { const v = String(p[f] || "").trim().toLowerCase(); return v.length >= min && hay.includes(v); });
  return (by("Projektnummer", 3) || by("Projektname", 4) || by("Strasse", 6))?.id || null;
}

// ------------------------------------------------------
// Abruf anstoßen (Grist holt den Link neu)
// ------------------------------------------------------
async function kalRefresh({ quiet = false } = {}) {
  const cals = kalMine(); if (!cals.length) return;
  kdb.bumped = Date.now();
  const now = Math.floor(Date.now() / 1000);
  await apply(cals.map(c => ["UpdateRecord", KAL.table, c.id, { Abruf: now }]), { refresh: false });
  await kalFetch();
  if (!quiet) toast("Kalender wird abgerufen …");
  kalPoll();
  if (view === "time") ztRender();
}
// Antwort von Grist abwarten (kommt meist nach 1–3 s)
function kalPoll(n = 0) {
  clearTimeout(kdb.poll); kdb.poll = null;
  if (!kdb.cals.some(c => c.state === "loading") || n > 15) return;
  kdb.poll = setTimeout(async () => {
    await kalFetch();
    if (view === "time" || !kdb.cals.some(c => c.state === "loading")) ztRender();
    kalPoll(n + 1);
  }, n < 5 ? 1500 : 4000);
}
// Beim Öffnen der Zeiterfassung: höchstens alle 15 Minuten neu holen
function kalAuto() {
  const cals = kalMine(); if (!cals.length) return;
  const old = cals.some(c => !c.abruf || Date.now() / 1000 - c.abruf > KAL_AUTO_MIN * 60);
  if (old && Date.now() - kdb.bumped > KAL_AUTO_MIN * 60000) setTimeout(() => kalRefresh({ quiet: true }).catch(e => console.info("Kalender:", e)), 50);
  else if (cals.some(c => c.state === "loading") && !kdb.poll) kalPoll();
}

// ------------------------------------------------------
// Anzeige: Block „Aus dem Kalender“ in der Liste
// ------------------------------------------------------
const KAL_ICON = `<svg class="kal-i" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12" rx="2"/><path d="M3 8.5h14M7 2.5v4M13 2.5v4"/></svg>`;
function kalHtml() {
  const cals = kalMine();
  if (!cals.length) return "";
  kalAuto();
  const [from, to] = kalSpan(), today = todayKey(), now = nowMin();
  const list = kalOcc(from, to).filter(o => kalOpen(o) && (o.date < today || (o.date === today && (o.start == null || o.start <= now))))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.start ?? -1) - (a.start ?? -1));
  const loading = cals.some(c => c.state === "loading"), err = cals.find(c => c.state === "error");
  const stand = cals.map(c => c.stand).filter(Boolean).sort().pop();
  const st = loading ? "wird abgerufen …"
    : stand ? "Stand " + new Date(stand).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "";
  const shown = kdb.more ? list : list.slice(0, 6);
  const rowsHtml = shown.map(o => {
    const pid = kalGuessProject(o);
    const sub = [o.place, pid ? projNr(pid) || projLabel(pid) : ""].filter(Boolean).map(esc).join(" · ");
    return `<div class="zk-row" data-zkal="${esc(o.key)}">
      <span class="zk-d">${fmtDay(o.date)}</span>
      <span class="zk-tm">${o.start != null ? hm(o.start) + "–" + hm(o.end) : "ganztägig"}</span>
      <span class="zk-t"><b>${esc(o.title)}</b>${sub ? `<small>${sub}</small>` : ""}</span>
      <button type="button" class="btn btn-ghost zk-use" data-zkuse="${esc(o.key)}">Übernehmen</button>
      <button type="button" class="zk-x" data-zkhide="${esc(o.key)}" title="Nicht buchen (ausblenden)">✕</button></div>`;
  }).join("");
  const empty = !list.length && !err ? `<div class="zk-empty">${loading ? "Termine werden geholt …" : "Keine offenen Termine in diesem Zeitraum."}</div>` : "";
  return `<div class="zq-kal">
    <div class="zk-h">${KAL_ICON}<b>Aus dem Kalender</b>${list.length ? `<span class="zk-n">${list.length}</span>` : ""}<span class="muted">${esc(st)}</span>
      <span class="spacer"></span><button type="button" class="link" id="zkRefresh" title="Kalender jetzt neu abrufen">↻ abrufen</button></div>
    ${err ? `<div class="zk-err">${esc(err.error)}</div>` : ""}${rowsHtml}${empty}
    ${list.length > 6 ? `<button type="button" class="link zk-more" id="zkMore">${kdb.more ? "weniger zeigen" : `alle ${list.length} zeigen`}</button>` : ""}
  </div>`;
}

// Gestrichelte Blöcke im Tages- und Wochenkalender
function kalDayBlocks(k) {
  if (!kalMine().length) return "";
  const [from, to] = kalSpan();
  if (k < from || k > to) return "";
  return kalOcc(from, to).filter(o => o.date === k && o.start != null && kalOpen(o)).map(o => {
    const s = Math.max(o.start, CAL.h0 * 60), e = Math.min(o.end, CAL.h1 * 60);
    if (e <= s) return "";
    const top = (s / 60 - CAL.h0) * CAL.px, h = Math.max(18, (e - s) / 60 * CAL.px - 2);
    // liegt eine Buchung darunter: rechte Hälfte, oben drauf
    const over = zdb.entries.some(x => x.date === k && mine(x) && x.start != null && x.start < o.end && (x.end ?? x.start + durOf(x)) > o.start);
    return `<div class="blk kal${over ? " half" : ""}" data-zkal="${esc(o.key)}" style="top:${top + 1}px;height:${h}px" title="Aus dem Kalender: ${esc(o.title)} · Klick = übernehmen">
      <b>${KAL_ICON}${esc(o.title)}</b>${h > 30 ? `<span class="t">${hm(o.start)}–${hm(o.end)}</span>` : ""}</div>`;
  }).join("");
}

// ------------------------------------------------------
// Aktionen
// ------------------------------------------------------
// Übernehmen: Eintrag-Dialog mit allen Angaben öffnen, Speichern bucht und merkt sich den Termin
function kalUse(key) {
  const o = kalFind(key); if (!o) return toast("Termin nicht mehr im Kalender.");
  if (!zdb.hasKal) toast("Hinweis: Spalte Zeiteintraege.Kalender_ID fehlt, der Termin bleibt danach sichtbar.");
  const q = typeof ztReadQuick === "function" && $("zqProject") ? ztReadQuick() : (ztQuick || ztQuickDefaults());
  const project = kalGuessProject(o) || q.project || null;
  const same = project === q.project;
  ztOpenDialog({
    id: null, project, date: o.date, start: o.start, end: o.end,
    hours: o.start == null ? 0 : null, lp: same ? q.lp : null, tags: same ? [...(q.tags || [])] : [],
    note: o.title, person: ztPerson(), kal: o.key
  });
  $("zdTime").placeholder = o.start == null ? "Dauer, z. B. 2h" : "";
  if (o.start == null) $("zdTime").value = "";
}
async function kalHide(key) {
  const o = kalFind(key), cal = o && kdb.cals.find(c => c.id === o.cal); if (!cal) return;
  const limit = addDays(todayKey(), -120);
  const keep = [...cal.hidden].filter(k => (k.split("|").pop() || "") >= limit);
  await apply([["UpdateRecord", KAL.table, cal.id, { Ausgeblendet: [...keep, key].join("\n") }]], { refresh: false });
  await kalFetch(); ztRender();
  toast("Termin ausgeblendet.");
}

// ------------------------------------------------------
// Einstellungen (im Dialog „Zeiterfassung“)
// ------------------------------------------------------
function kalSetupOpen() {
  const c = kalOwn();
  $("zsKalUrl").value = c?.url || "";
  let info = "";
  if (!kdb.hasTable) info = "Noch nicht eingerichtet. Link einfügen und speichern, dann legt die App die Tabelle „Kalender“ an.";
  else if (c?.url) info = c.state === "error" ? "Fehler: " + c.error
    : c.state === "loading" ? "Wird gerade abgerufen …"
    : `Zuletzt abgerufen ${c.stand ? new Date(c.stand).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }) : "–"} · ${c.events.length} Termine (letzte 100 Tage, nächste 10 Tage)`;
  $("zsKalInfo").textContent = info;
  $("zsKalInfo").classList.toggle("err", c?.state === "error");
}
async function kalSetupSave() {
  let url = $("zsKalUrl").value.trim();
  const c = kalOwn();
  if (url && !/^(https?|webcal):\/\//i.test(url)) { toast("Der Kalender-Link muss mit https:// oder webcal:// beginnen."); return false; }
  if ((c?.url || "") === url) return true;
  if (!url && !c) return true;
  const now = Math.floor(Date.now() / 1000);
  const actions = [];
  if (!kdb.hasTable) {
    if (!confirm(`Für das Kalenderabo wird in Grist angelegt:\n\n• Tabelle ${KAL.table} (Link, Termine)\n${zdb.hasKal ? "" : `• Spalte ${ZT.entries}.${KAL.col}\n`}\nFortfahren?`)) return false;
    actions.push(["AddTable", KAL.table, KAL_COLS.map(col => ({ id: col.id, ...colInfo(col) }))]);
  }
  if (!zdb.hasKal) actions.push(["AddColumn", ZT.entries, KAL.col, colInfo({ id: KAL.col, type: "Text", label: "Kalender-Termin" })]);
  if (c) actions.push(["UpdateRecord", KAL.table, c.id, { Url: url, Abruf: now }]);
  else actions.push(["AddRecord", KAL.table, null, { Name: ztPerson() ? "Kalender " + ztPerson() : "Kalender", Person: ztPerson(), Url: url, Abruf: now, Ausgeblendet: "" }]);
  await apply(actions, { refresh: false });
  kdb.bumped = Date.now();
  await kalFetch();
  kalPoll();
  toast(url ? "Kalender verbunden. Die Termine werden geholt …" : "Kalenderabo entfernt.");
  return true;
}

// ------------------------------------------------------
// Ereignisse
// ------------------------------------------------------
function kalBind() {
  const onClick = e => {
    const t = e.target;
    if (t.closest("#zkRefresh")) { e.stopPropagation(); return kalRefresh(); }
    if (t.closest("#zkMore")) { e.stopPropagation(); kdb.more = !kdb.more; return ztRender(); }
    const h = t.closest("[data-zkhide]");
    if (h) { e.stopPropagation(); return kalHide(h.dataset.zkhide); }
    const u = t.closest("[data-zkuse], .blk.kal[data-zkal]");
    if (u) { e.stopPropagation(); return kalUse(u.dataset.zkuse || u.dataset.zkal); }
  };
  // vor den Klick-Handlern der Zeiterfassung (Capture), damit Zeilen/Blöcke nicht als Eintrag gelten
  $("ztBody").addEventListener("click", onClick, true);
  $("dayside").addEventListener("click", onClick, true);
}
kalBind();
// zeit.js hat beim ersten Laden schon gelesen, bevor diese Datei bereit war
kalFetch().then(() => { if (view === "time") ztRender(); }).catch(e => console.info("Kalender: Daten nicht lesbar.", e));
