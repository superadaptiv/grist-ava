// ======================================================
// VERGABE (ab v4.5) · gehört zu vergabe.css
// Dokumente › Reiter „Vergabe“: Angebote · Preisspiegel · Wertung
// Konzept: design-vorschlaege/preisspiegel/Konzept_Preisspiegel.md
// Umgesetzt: Stufe 1–4 (Firmen, Bieterliste, Preise von Hand,
// Bieter-Excel und fremde Excel/CSV einlesen, Preisspiegel, Wertung, Druck).
// Noch nicht: GAEB, Nebenangebote, Zuschlag/Auftrag (Stufe 2a, 5, 6).
// Regeln: eingegangene Preise werden nie verändert, nur bewertet;
// jede Entscheidung bekommt einen Vermerk mit Datum.
// ======================================================
"use strict";

const VG = { firmen: "Firmen", angebote: "Angebote", preise: "Angebotspreise" };
const VG_STATUS = ["angefragt", "abgegeben", "geprüft", "Zuschlag", "Absage", "kein Angebot", "ausgeschlossen"];
const VG_QUELLE = ["Bieter-Excel", "Excel", "CSV", "GAEB", "Hand"];
const VG_SCHEMA = {
  [VG.firmen]: [
    { id: "Name", type: "Text" },
    { id: "Strasse", type: "Text", label: "Straße" },
    { id: "PLZ", type: "Text" },
    { id: "Ort", type: "Text" },
    { id: "Ansprechpartner", type: "Text" },
    { id: "E_Mail", type: "Text", label: "E-Mail" },
    { id: "Telefon", type: "Text" },
    { id: "Gewerke", type: "RefList:Gewerke", show: "Name" },   // ohne Tabelle Gewerke: Text
    { id: "Aktiv", type: "Bool" },
    { id: "Excel_Zuordnung", type: "Text", label: "Excel-Zuordnung" }
  ],
  [VG.angebote]: [
    { id: "LV", type: "Ref:Leistungsverzeichnisse", show: "LV_Bezeichnung" },
    { id: "Firma", type: "Ref:Firmen", show: "Name" },
    { id: "Kuerzel", type: "Text", label: "Kürzel" },
    { id: "Art", type: "Choice", widgetOptions: ch(["Haupt", "Neben"]) },
    { id: "Status", type: "Choice", widgetOptions: ch(VG_STATUS) },
    { id: "Angefragt_am", type: "Date", label: "Angefragt am" },
    { id: "Eingang", type: "DateTime:Europe/Berlin" },
    { id: "Quelle", type: "Choice", widgetOptions: ch(VG_QUELLE) },
    { id: "Datei", type: "Text" },
    { id: "Summe_lt_Bieter", type: "Numeric", label: "Summe lt. Bieter", widgetOptions: EUR },
    { id: "Nachlass_Prozent", type: "Numeric", label: "Nachlass %" },
    { id: "Nachlass_Betrag", type: "Numeric", label: "Nachlass €", widgetOptions: EUR },
    { id: "Nachlass_Bedingung", type: "Text", label: "Nachlass Bedingung" },
    { id: "Nachlass_erfuellt", type: "Bool", label: "Bedingung erfüllt" },
    { id: "Skonto_Prozent", type: "Numeric", label: "Skonto %" },
    { id: "Skonto_Tage", type: "Numeric", label: "Skonto Tage" },
    { id: "Bindefrist", type: "Date" },
    { id: "Pruefung", type: "Text", label: "Prüfung" },
    { id: "Pruefvermerk", type: "Text", label: "Prüfvermerk" },
    { id: "Ausschluss_Grund", type: "Text", label: "Ausschluss Grund" },
    { id: "Verlauf", type: "Text" }
  ],
  [VG.preise]: [
    { id: "Angebot", type: "Ref:Angebote", show: "Kuerzel" },
    { id: "Position", type: "Ref:Positionen", show: "Positionsnummer" },
    { id: "EP", type: "Numeric", widgetOptions: EUR },
    { id: "GB_lt_Bieter", type: "Numeric", label: "GB lt. Bieter", widgetOptions: EUR },
    { id: "Enthalten", type: "Bool" },
    { id: "Hingenommen", type: "Bool" },
    { id: "Geprueft", type: "Bool", label: "Geprüft" },
    { id: "Bemerkung", type: "Text" },
    { id: "GB", type: "Numeric", isFormula: true, formula: "ROUND(($Position.Menge or 0) * ($EP or 0), 2)", widgetOptions: EUR }
  ]
};
const VG_LV_COLS = [
  { id: "Wertungsregeln", type: "Text" },
  { id: "Nebenangebote_zugelassen", type: "Bool", label: "Nebenangebote zugelassen" }
];
// Wertungsregeln: Vorbelegung, überschreibbar in den Widget-Optionen (settings.vgRules) und je LV
const VG_RULES = { bedingung: "erfuellt", skonto: false, eventual: "nein", low: 60, high: 140, mittel: "mittel", vob: false };

const vgdb = { firmen: [], bids: [], prices: [], idx: new Map(), have: {}, cols: {}, lvCols: false };
let vgMode = localStorage.getItem("lv-vg-mode") || "angebote";
let vgBid = null, vgPos = null, vgCell = null, vgHand = null;
let vgOpt = { gp: false, flags: false, brutto: false };

// ------------------------------------------------------
// Laden und Einrichtung
// ------------------------------------------------------
async function vgFetch() {
  const load = t => grist.docApi.fetchTable(t).catch(() => null);
  const [f, a, p] = await Promise.all([VG.firmen, VG.angebote, VG.preise].map(load));
  vgdb.have = { [VG.firmen]: !!f, [VG.angebote]: !!a, [VG.preise]: !!p };
  vgdb.cols = { [VG.firmen]: new Set(f ? Object.keys(f) : []), [VG.angebote]: new Set(a ? Object.keys(a) : []), [VG.preise]: new Set(p ? Object.keys(p) : []) };
  vgdb.firmen = rows(f);
  vgdb.bids = rows(a);
  vgdb.prices = rows(p);
  vgdb.idx = new Map();
  for (const r of vgdb.prices) vgdb.idx.set(refId(r.Angebot) + ":" + refId(r.Position), r);
  vgdb.lvCols = db.lvs.length ? VG_LV_COLS.every(c => c.id in db.lvs[0]) : false;
}

function vgMissing() {
  const out = [];
  for (const [t, cols] of Object.entries(VG_SCHEMA)) {
    if (!vgdb.have[t]) { out.push({ table: t, all: true }); continue; }
    for (const c of cols) if (!vgdb.cols[t].has(c.id)) out.push({ table: t, col: c });
  }
  if (db.lvs.length) for (const c of VG_LV_COLS) if (!(c.id in db.lvs[0])) out.push({ table: T.lvs, col: c });
  return out;
}
const vgReady = () => !vgMissing().length;

async function vgSetup() {
  const miss = vgMissing();
  if (!miss.length) return;
  const lines = miss.map(m => m.all ? `• Tabelle „${m.table}“` : `• Spalte ${m.table}.${m.col.id}`);
  if (!confirm(`Vergabe einrichten:\n\n${lines.join("\n")}\n\nBestehende Daten werden nicht verändert. Tipp: vorher in Grist eine Sicherung anlegen. Fortfahren?`)) return;
  const fix = c => (c.type === "RefList:Gewerke" && !gwdb.table) ? { ...c, type: "Text", show: null } : c;
  const actions = [], later = [], refCols = [];
  for (const m of miss) {
    if (m.all) {
      const cols = VG_SCHEMA[m.table].map(fix);
      const plain = cols.filter(c => !/^Ref/.test(c.type) && !c.isFormula);
      actions.push(["AddTable", m.table, plain.map(c => ({ id: c.id, ...colInfo(c) }))]);
      cols.filter(c => /^Ref/.test(c.type) || c.isFormula).forEach(c => later.push({ table: m.table, ...c }));
    } else later.push({ table: m.table, ...fix(m.col) });
  }
  for (const c of later) { actions.push(["AddColumn", c.table, c.id, colInfo(c)]); if (c.show) refCols.push(c); }
  await apply(actions, { refresh: false });
  await setRefDisplay(refCols);
  await fetchAll();
  renderAll();
  toast("Vergabe eingerichtet.");
}

// ------------------------------------------------------
// Hilfen
// ------------------------------------------------------
const vgLv = () => lv();
const vgFirm = id => vgdb.firmen.find(f => f.id === id);
const vgBidById = id => vgdb.bids.find(b => b.id === id);
const vgBidsOf = lvId => vgdb.bids.filter(b => refId(b.LV) === lvId && (b.Art || "Haupt") !== "Neben")
  .sort((a, b) => String(a.Kuerzel || "").length - String(b.Kuerzel || "").length || String(a.Kuerzel || "").localeCompare(String(b.Kuerzel || "")) || a.id - b.id);
const vgFirmName = b => vgFirm(refId(b?.Firma))?.Name || "Ohne Firma";
const vgShort = b => { const n = vgFirmName(b).replace(/\b(GmbH|KG|AG|e\.K\.|GbR|OHG|mbH|& Co\.?)\b/g, "").trim().split(/\s+/); return n.slice(0, 2).join(" "); };
const vgJson = (v, d = {}) => { try { const o = JSON.parse(v || ""); return o && typeof o === "object" ? o : d; } catch (e) { return d; } };
const vgPct = v => (v > 0 ? "+ " : v < 0 ? "− " : "") + Math.abs(v).toLocaleString("de-DE", { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + " %";
const vgMoneyS = v => (v < 0 ? "− " : "") + fmtMoney(Math.abs(v));
const vgNowStr = () => new Date().toLocaleDateString("de-DE");
const vgList = v => Array.isArray(v) ? (v[0] === "L" ? v.slice(1) : v) : (typeof v === "string" && v ? v.split(/\s*,\s*/) : []);

// Datum/Uhrzeit: Grist speichert Sekunden seit 1970 (Date = UTC-Mitternacht)
function vgDT(sec, withYear = false) {
  if (!sec) return "";
  const d = new Date(sec * 1000);
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", ...(withYear ? { year: "numeric" } : {}) }) + " " + d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}
const vgD = sec => sec ? new Date(sec * 1000).toLocaleDateString("de-DE", { timeZone: "UTC" }) : "";
const vgLocalInput = sec => { if (!sec) return ""; const d = new Date(sec * 1000); const p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const vgFromLocal = v => v ? Math.round(new Date(v).getTime() / 1000) : null;
const vgDateInput = sec => sec ? new Date(sec * 1000).toISOString().slice(0, 10) : "";
const vgFromDate = v => v ? Math.round(Date.UTC(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10)) / 1000) : null;

// Submission „05.12.2026, 10:00 Uhr“ → Date (ohne Uhrzeit: Tagesende)
function vgDeadline(l) {
  const raw = pick(l, "Submission") || pick(l, "Angebotsfrist") || l?.Abgabedatum;
  const d = parseDeDate(raw);
  if (!d) return null;
  const t = typeof raw === "string" ? raw.match(/(\d{1,2})[:.](\d{2})\s*(uhr)?\s*$/i) || raw.match(/,\s*(\d{1,2})[:.](\d{2})/) : null;
  if (t) d.setHours(+t[1], +t[2], 0, 0); else if (typeof raw !== "number") d.setHours(23, 59, 59, 0);
  return d;
}
const vgLate = (b, l) => { const d = vgDeadline(l); return !!(d && b.Eingang && b.Eingang * 1000 > d.getTime()); };
const vgCounts = b => ["abgegeben", "geprüft", "Zuschlag", "Absage"].includes(b.Status || "angefragt");

function vgRules(l = vgLv()) {
  return { ...VG_RULES, ...(settings.vgRules || {}), ...vgJson(l?.Wertungsregeln) };
}

// OZ vergleichen: „1.1.10“ = „01.01.0010“
const vgOzKey = v => String(v ?? "").trim().replace(/\s+/g, "").split(/[.,]/).filter(x => x !== "").map(x => /^\d+$/.test(x) ? String(Number(x)) : x.toUpperCase()).join(".");

// Zellwert → Preis: Zahl, „enthalten“ oder leer
function vgCellPrice(v) {
  if (v == null) return { ep: null };
  if (typeof v === "number") return { ep: v };
  const s = String(v).trim();
  if (!s) return { ep: null };
  if (/enth|inkl|incl|einkalk/i.test(s)) return { ep: 0, enthalten: true };
  if (!/^[-−]?[\d.,\s€]+$/.test(s) || !/\d/.test(s)) return { ep: null, raw: s };
  return { ep: parseDe(s.replace("−", "-")) };
}

// Preis einer Position bei einem Bieter
function vgPrice(bidId, posId) {
  const r = vgdb.idx.get(bidId + ":" + posId);
  if (!r) return { state: "fehlt", rec: null };
  if (isActive(r.Enthalten)) return { state: "enthalten", ep: 0, rec: r };
  if (r.EP === null || r.EP === undefined || r.EP === "") return { state: "fehlt", rec: r };
  return { state: "ok", ep: num(r.EP), rec: r };
}

// ------------------------------------------------------
// Rechnen: Preisspiegel und Wertung eines LV
// ------------------------------------------------------
function vgMid(list, how) {
  if (!list.length) return null;
  if (how === "median") { const s = [...list].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
  return list.reduce((a, b) => a + b, 0) / list.length;
}

function vgCompute(l = vgLv()) {
  const rules = vgRules(l);
  const nodes = walk();
  const pos = [];
  for (const t of nodes) for (const p of positionsOf(t.id)) {
    if (!isActive(p.Aktiv)) continue;
    const k = typeKey(p);
    pos.push({ p, t, k, menge: num(p.Menge), ka: num(p.Einheitspreis),
      counted: k === "normal" || (rules.eventual === "menge" && (k === "eventual" || k === "bedarf")) });
  }
  const all = vgBidsOf(l?.id);
  const active = all.filter(b => vgCounts(b) && !vgLate(b, l));
  const cells = new Map();   // posId → Map(bidId → Zelle)
  const info = new Map();    // posId → {mean, min, max, n}
  for (const x of pos) {
    const m = new Map();
    for (const b of all) {
      const pr = vgPrice(b.id, x.p.id);
      const c = { ...pr, gp: pr.ep != null ? round2(pr.ep * x.menge) : null, flag: null, calc: false };
      const gbB = pr.rec?.GB_lt_Bieter;
      if (pr.state === "ok" && gbB != null && gbB !== "" && x.k === "normal" && Math.abs(num(gbB) - c.gp) > 0.011) { c.calc = true; c.gbB = num(gbB); }
      m.set(b.id, c);
    }
    const priced = active.filter(b => m.get(b.id).state === "ok").map(b => ({ b, ep: m.get(b.id).ep }));
    const eps = priced.map(z => z.ep);
    const mean = vgMid(eps, rules.mittel);
    let min = null, max = null;
    if (eps.length >= 2 && Math.min(...eps) !== Math.max(...eps)) { min = Math.min(...eps); max = Math.max(...eps); }
    for (const z of priced) {
      const others = priced.filter(o => o.b.id !== z.b.id).map(o => o.ep);
      const om = vgMid(others, rules.mittel);
      const c = m.get(z.b.id);
      c.other = om;
      if (om && om > 0) {
        const ratio = z.ep / om;
        if (ratio < rules.low / 100) c.flag = "low";
        else if (ratio > rules.high / 100) c.flag = "high";
        c.dev = (ratio - 1) * 100;
      }
      c.min = min != null && z.ep === min; c.max = max != null && z.ep === max;
    }
    cells.set(x.p.id, m);
    info.set(x.p.id, { mean, min, max, n: eps.length });
  }
  const kaSum = round2(pos.filter(x => x.counted).reduce((s, x) => s + round2(x.ka * x.menge), 0));
  const mw = num(settings.mwst) / 100;
  const res = new Map();
  for (const b of all) {
    const r = { b, missing: [], missingAll: [], calc: [], flags: [], eventual: [], enthalten: 0 };
    let sum = 0;
    for (const x of pos) {
      const c = cells.get(x.p.id).get(b.id);
      if (c.state === "fehlt" && x.k !== "alternativ") { r.missingAll.push(x); if (!isActive(c.rec?.Hingenommen)) r.missing.push(x); }
      if (c.state === "enthalten") r.enthalten++;
      if (c.calc) r.calc.push(x);
      if (c.flag) r.flags.push({ x, c });
      if (!x.counted && (x.k === "eventual" || x.k === "bedarf")) r.eventual.push({ x, ep: c.ep });
      if (x.counted && c.gp != null) sum += c.gp;
    }
    r.sum = round2(sum);
    r.bieter = b.Summe_lt_Bieter == null || b.Summe_lt_Bieter === "" ? null : num(b.Summe_lt_Bieter);
    r.korr = r.bieter != null ? round2(r.sum - r.bieter) : null;
    const pct = num(b.Nachlass_Prozent), bet = num(b.Nachlass_Betrag);
    const nl = round2(r.sum * pct / 100 + bet);
    const cond = !!String(b.Nachlass_Bedingung || "").trim();
    r.nlCond = cond; r.nlPct = pct; r.nlBet = bet;
    r.nlOn = nl && (!cond || (rules.bedingung === "erfuellt" && isActive(b.Nachlass_erfuellt))) ? nl : 0;
    r.nlOff = nl && !r.nlOn ? nl : 0;
    const sk = num(b.Skonto_Prozent);
    r.skonto = rules.skonto && sk ? round2((r.sum - r.nlOn) * sk / 100) : 0;
    r.netto = round2(r.sum - r.nlOn - r.skonto);
    r.nettoOhneSkonto = round2(r.sum - r.nlOn);
    r.mwst = round2(r.netto * mw);
    r.brutto = round2(r.netto + r.mwst);
    r.kaDev = kaSum ? (r.netto / kaSum - 1) * 100 : null;
    r.late = vgLate(b, l);
    r.active = active.includes(b);
    res.set(b.id, r);
  }
  const ranked = active.map(b => res.get(b.id)).sort((a, b) => a.netto - b.netto || num(a.b.Eingang) - num(b.b.Eingang));
  ranked.forEach((r, i) => { r.rank = i + 1; });
  // „Rang streng“: Angebote mit nicht hingenommenen fehlenden Preisen fallen heraus
  ranked.filter(r => !r.missing.length).forEach((r, i) => { r.strict = i + 1; });
  for (const r of ranked) {
    const others = ranked.filter(o => o !== r).map(o => o.netto);
    const om = others.length ? others.reduce((a, b) => a + b, 0) / others.length : null;
    r.low = (om && r.netto < om * 0.8) || (kaSum && r.netto < kaSum * 0.8);
  }
  return { l, rules, pos, nodes, all, active, ranked, cells, info, res, kaSum, kaMwst: round2(kaSum * mw), mw };
}

// Rang, wenn sich die Menge einer Position ändert (oder ein EP ersetzt wird)
function vgWhatIf(C, posId, { factor = 1, bidId = null, ep = null } = {}) {
  const x = C.pos.find(z => z.p.id === posId); if (!x || !x.counted) return null;
  const out = C.ranked.map(r => {
    const c = C.cells.get(posId).get(r.b.id);
    let e = c.ep ?? 0;
    if (bidId === r.b.id && ep != null) e = ep;
    const gpNew = round2(e * x.menge * factor), gpOld = c.gp ?? 0;
    const sum = r.sum + gpNew - gpOld;
    const nl = r.nlOn ? round2(sum * r.nlPct / 100 + (r.nlOn ? r.nlBet : 0)) : 0;
    return { r, netto: round2(sum - nl - (r.skonto ? round2((sum - nl) * num(r.b.Skonto_Prozent) / 100) : 0)) };
  }).sort((a, b) => a.netto - b.netto);
  return out;
}

// ------------------------------------------------------
// Darstellung
// ------------------------------------------------------
function vgIsBusy() {
  const a = document.activeElement;
  return !!(document.querySelector("dialog[open]") || (a && a.closest && (a.closest("#vergabeView") || a.closest("#vgSide")) && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && a.type !== "checkbox"));
}

function vgLvOptions() {
  const list = db.lvs.filter(l => refId(l.Projekt) === sel.projectId);
  const order = st => ({ Ausschreibung: 0, Vergeben: 1, Beauftragt: 2 }[st] ?? 3);
  list.sort((a, b) => order(lvState(a)) - order(lvState(b)) || String(lvNr(a)).localeCompare(String(lvNr(b)), "de", { numeric: true }));
  return list.map(l => `<option value="${l.id}" ${l.id === sel.lvId ? "selected" : ""}>LV ${esc(lvNr(l))} ${esc(lvName(l) || "")}${lvState(l) ? " · " + esc(lvState(l)) : ""}</option>`).join("") || `<option value="">Kein LV</option>`;
}

let vgScroll = 0;
function vgRender({ keepFocus = false } = {}) {
  const root = $("vergabeView"), side = $("vgSide");
  if (!root) return;
  const sc = root.querySelector(".vg-scroll");
  if (sc) vgScroll = sc.scrollTop;
  const focus = keepFocus && document.activeElement?.dataset?.hand ? document.activeElement.dataset.hand : null;
  const l = vgLv();
  const ready = vgReady();
  const C = ready && l ? vgCompute(l) : null;
  if (C && vgBid && !C.all.some(b => b.id === vgBid)) vgBid = null;
  if (C && vgHand && !C.all.some(b => b.id === vgHand)) vgHand = null;
  const nAng = C ? C.all.filter(b => vgCounts(b)).length : 0;
  const dl = l ? vgDeadline(l) : null;
  const chip = !C ? "" : vgMode === "angebote"
    ? (dl ? `<span class="vg-chip ${dl < new Date() ? "past" : ""}"><i></i>Submission ${esc(fmtShort(dl))} ${dl.getHours() || dl.getMinutes() ? dl.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : ""}</span>` : `<span class="vg-chip none" title="In den LV-Angaben eintragen"><i></i>keine Submission eingetragen</span>`)
    : `<span class="vg-chip ok"><i></i>${C.active.length} ${C.active.length === 1 ? "Angebot" : "Angebote"} gewertet</span>`;
  const tools = !C ? "" : vgMode === "angebote"
    ? `<button type="button" class="btn btn-ghost" data-vg="import">${VG_ICON.in}Angebot einlesen</button><button type="button" class="btn btn-primary" data-vg="addBidder">+ Bieter</button>`
    : vgMode === "spiegel"
      ? `<div class="seg vg-seg"><button type="button" data-vgopt="ep" class="${vgOpt.gp ? "" : "on"}">EP</button><button type="button" data-vgopt="gp" class="${vgOpt.gp ? "on" : ""}">GP</button></div>
         <label class="vg-chk"><input type="checkbox" data-vgopt="flags" ${vgOpt.flags ? "checked" : ""}> nur Auffälligkeiten</label>
         <label class="vg-hand ${vgHand ? "on" : ""}" title="Papierangebot: Preise direkt in die Spalte eintippen, Tab springt zur nächsten Position">✎ <select id="vgHandSel"><option value="">Preise von Hand …</option>${C.all.filter(b => b.Status !== "kein Angebot").map(b => `<option value="${b.id}" ${b.id === vgHand ? "selected" : ""}>${esc(b.Kuerzel || "")} · ${esc(vgFirmName(b))}</option>`).join("")}</select></label>
         <button type="button" class="btn btn-ghost" data-vg="print">${VG_ICON.print}Drucken</button>`
      : `<div class="seg vg-seg"><button type="button" data-vgopt="netto" class="${vgOpt.brutto ? "" : "on"}">netto</button><button type="button" data-vgopt="brutto" class="${vgOpt.brutto ? "on" : ""}">brutto</button></div>
         <button type="button" class="btn btn-ghost" data-vg="print">${VG_ICON.print}Drucken</button>`;
  root.innerHTML = `
    <header class="bar vg-bar">
      <h1 class="ph">Vergabe</h1>
      <select id="vgLvSel" class="sel-lv" title="Leistungsverzeichnis">${vgLvOptions()}</select>
      ${chip}
      <span class="spacer"></span>
      ${C ? `<div class="seg vg-mode">
        <button type="button" data-vgmode="angebote" class="${vgMode === "angebote" ? "on" : ""}">Angebote <b>${nAng}</b></button>
        <button type="button" data-vgmode="spiegel" class="${vgMode === "spiegel" ? "on" : ""}">Preisspiegel</button>
        <button type="button" data-vgmode="wertung" class="${vgMode === "wertung" ? "on" : ""}">Wertung</button></div>` : ""}
    </header>
    ${C ? `<div class="vg-sub">${vgMode === "angebote" ? `<span class="muted">${C.all.length} Bieter · Kostenansatz ${fmtMoney(C.kaSum)} € netto</span>` : vgMode === "spiegel" ? `<span class="muted">Bieter in Reihenfolge der Wertung</span>` : `<span class="muted">Bieter nach Rang, ${vgOpt.brutto ? "brutto" : "netto"}</span>`}<span class="spacer"></span>${tools}</div>` : ""}
    ${!ready ? `<div class="banner"><div><b>Vergabe einrichten</b> Es werden die Tabellen Firmen, Angebote und Angebotspreise angelegt, dazu die Wertungsregeln am LV. Bestehende Daten bleiben unverändert.</div><button type="button" class="btn btn-primary" data-vg="setup">Jetzt einrichten</button></div>` : ""}
    <div class="vg-scroll">${!ready ? vgEmpty("Nach der Einrichtung erfasst du hier Bieter und Angebote, vergleichst die Preise und wertest die Angebote.")
      : !l ? vgEmpty("In diesem Projekt gibt es noch kein LV.")
      : vgMode === "angebote" ? vgRenderBids(C) : vgMode === "spiegel" ? vgRenderSpiegel(C) : vgRenderWertung(C)}</div>
    ${C && vgMode === "spiegel" ? `<div class="vg-legend"><span><i class="lg-min"></i>niedrigster Preis</span><span><i class="lg-max"></i>höchster Preis</span><span><i class="lg-flag"></i>auffällig (unter ${C.rules.low} % oder über ${C.rules.high} % vom ${C.rules.mittel === "median" ? "Median" : "Mittel"} der anderen)</span><span><i class="lg-miss"></i>Preis fehlt</span><span><b class="lg-calc">Σ</b> Rechenfehler</span><span class="muted">Mittel = ${C.rules.mittel === "median" ? "Median" : "Durchschnitt"} der gewerteten Bieter · <b class="lg-ka"></b> = Kostenansatz</span></div>` : ""}`;
  side.innerHTML = !C ? vgSideEmpty() : vgMode === "angebote" ? vgSideBid(C) : vgMode === "spiegel" ? vgSidePos(C) : vgSideWertung(C);
  $("app").classList.toggle("vg-open", !!(C && ((vgMode === "angebote" && vgBid) || (vgMode === "spiegel" && vgPos))));
  const sc2 = root.querySelector(".vg-scroll");
  if (sc2) sc2.scrollTop = vgScroll;
  if (focus) { const el = root.querySelector(`[data-hand="${focus}"]`); if (el) { el.focus(); el.select?.(); } }
}

const VG_ICON = {
  in: `<svg viewBox="0 0 20 20"><path d="M10 3v9M6 8.5l4 4 4-4M4 15.5h12"/></svg>`,
  print: `<svg viewBox="0 0 20 20"><path d="M6 7V2.5h8V7 M6 14H3.5V7h13v7H14 M6 11.5h8v6H6z"/></svg>`,
  file: `<svg viewBox="0 0 20 20"><path d="M5 2.5h6.5L15 6v11.5H5z M11.5 2.5V6H15"/></svg>`,
  grid: `<svg viewBox="0 0 20 20"><rect x="3" y="4" width="14" height="12" rx="1"/><path d="M3 8h14M3 12h14M8 4v12"/></svg>`
};
const vgEmpty = t => `<div class="vg-empty">${esc(t)}</div>`;
function vgSideEmpty() {
  return `<div class="vg-side-in"><div class="vg-kick">Vergabe</div><h3>Angebote vergleichen</h3><p class="muted">Erstellen → ausschreiben → <b>vergleichen</b> → vergeben. Bieter kommen aus den Firmen (Einstellungen › Firmen), Preise per Bieter-Excel, fremder Excel/CSV oder von Hand.</p></div>`;
}

// ---------- Angebote ----------
function vgStatusChip(b, r) {
  const st = b.Status || "angefragt";
  if (r?.late && vgCounts(b)) return `<span class="vg-st red">verspätet</span>`;
  if (st === "ausgeschlossen") return `<span class="vg-st red">ausgeschlossen</span>`;
  if (st === "abgegeben" && r && (r.missing.length || r.calc.length || r.flags.some(f => !isActive(f.c.rec?.Geprueft)))) return `<span class="vg-st warn">Hinweise</span>`;
  const cls = { "geprüft": "ok", Zuschlag: "ok", abgegeben: "", angefragt: "grey", "kein Angebot": "grey", Absage: "grey" }[st] ?? "";
  return `<span class="vg-st ${cls}">${esc(st)}</span>`;
}
function vgBadges(C, r) {
  const b = r.b, st = b.Status || "angefragt";
  if (st === "angefragt") return `<span class="muted">${b.Angefragt_am ? "angefragt " + esc(vgD(b.Angefragt_am)) : "noch kein Angebot"}</span>`;
  if (st === "kein Angebot") return `<span class="muted">${esc(b.Pruefvermerk || "kein Angebot abgegeben")}</span>`;
  if (r.late) return `<span class="muted">nach Submission eingegangen, nicht gewertet</span>`;
  if (st === "ausgeschlossen") return `<span class="muted">${esc(b.Ausschluss_Grund || "ausgeschlossen")}</span>`;
  const hasPrices = C.pos.some(x => vgdb.idx.has(b.id + ":" + x.p.id));
  if (!hasPrices) return `<span class="muted">noch keine Preise · <a href="#" data-vg="import" data-bid="${b.id}">einlesen</a> oder <a href="#" data-vg="hand" data-bid="${b.id}">von Hand</a></span>`;
  const out = [];
  if (r.missing.length) out.push(`<span class="vg-bd r">${r.missing.length === 1 ? "1 Preis fehlt" : r.missing.length + " Preise fehlen"}</span>`);
  r.calc.slice(0, 2).forEach(x => out.push(`<span class="vg-bd w">Rechenfehler ${esc(x.p.Positionsnummer)}</span>`));
  const fl = r.flags.filter(f => !isActive(f.c.rec?.Geprueft));
  fl.slice(0, 2).forEach(f => out.push(`<span class="vg-bd w">${f.c.flag === "low" ? "Spekulation" : "Ausreißer"} ${esc(f.x.p.Positionsnummer)}</span>`));
  const more = Math.max(0, r.calc.length - 2) + Math.max(0, fl.length - 2);
  if (more) out.push(`<span class="vg-bd w">+${more}</span>`);
  if (r.low) out.push(`<span class="vg-bd w">ungewöhnlich niedrig</span>`);
  if (!out.length) out.push(`<span class="vg-bd g">✓ vollständig</span>`);
  return out.join("");
}
function vgRenderBids(C) {
  if (!C.all.length) return `<div class="vg-empty"><b>Noch keine Bieter für dieses LV.</b><br>Mit „+ Bieter“ Firmen aus der Firmenliste übernehmen oder neu anlegen. Danach Angebote einlesen oder Preise von Hand eintragen.<br><br><button type="button" class="btn btn-primary" data-vg="addBidder">+ Bieter</button></div>`;
  const rowsHtml = C.all.map(b => {
    const r = C.res.get(b.id), st = b.Status || "angefragt";
    const off = ["angefragt", "kein Angebot", "ausgeschlossen"].includes(st) || r.late;
    const src = [b.Quelle ? `<span class="vg-file">${b.Quelle === "Hand" ? VG_ICON.file + "Papier, von Hand erfasst" : VG_ICON.grid + esc(b.Quelle)}</span>` : "", b.Datei ? `<span class="vg-file">${VG_ICON.file}${esc(b.Datei)}</span>` : ""].filter(Boolean).join(" · ");
    const nl = [r.nlPct ? `${String(r.nlPct).replace(".", ",")} %` : "", r.nlBet ? `${fmtMoney(r.nlBet)} €` : ""].filter(Boolean).join(" + ");
    const sk = num(b.Skonto_Prozent) ? `<div class="sub">+ ${String(b.Skonto_Prozent).replace(".", ",")} % Skonto${b.Skonto_Tage ? " " + b.Skonto_Tage + " T." : ""}</div>` : "";
    const hasP = vgCounts(b);
    return `<tr data-bid="${b.id}" class="${b.id === vgBid ? "on" : ""} ${off ? "off" : ""}">
      <td><div class="vg-firm"><span class="vg-bl">${esc(b.Kuerzel || "?")}</span><div><div class="ttl">${esc(vgFirmName(b))}</div><div class="sub">${src || (st === "angefragt" && b.Angefragt_am ? "angefragt " + esc(vgD(b.Angefragt_am)) : "")}</div></div></div></td>
      <td class="mono ${r.late ? "late" : ""}">${b.Eingang ? esc(vgDT(b.Eingang)) : "–"}</td>
      <td>${vgStatusChip(b, r)}</td>
      <td class="num mono">${r.bieter != null ? fmtMoney(r.bieter) : "–"}</td>
      <td class="num mono">${hasP && !r.late && C.pos.some(x => vgdb.idx.has(b.id + ":" + x.p.id)) ? fmtMoney(r.sum) + (r.missing.length ? `<div class="sub">ohne ${r.missing.length} fehlende</div>` : "") : "–"}</td>
      <td>${nl ? `${nl}<div class="sub">${r.nlCond ? (isActive(b.Nachlass_erfuellt) ? "Bedingung erfüllt" : "mit Bedingung") : "unbedingt"}</div>` : (hasP ? "–" : "")}${sk}</td>
      <td>${vgBadges(C, r)}</td></tr>`;
  }).join("");
  return `<table class="vg-lt"><thead><tr><th>Bieter</th><th style="width:110px">Eingang</th><th style="width:120px">Status</th><th class="num" style="width:130px">Angebot lt. Bieter</th><th class="num" style="width:130px">nach Prüfung</th><th style="width:120px">Nachlass</th><th>Prüfung</th></tr></thead><tbody>${rowsHtml}</tbody></table>
    <div class="vg-foot"><a href="#" data-vg="addBidder">+ angefragte Firma ergänzen</a> · Bieter kommen aus den <a href="#" data-vg="firmen">Firmen</a>${vgLv()?.Gewerk ? ` mit Gewerk „${esc(gwName(vgLv().Gewerk))}“` : ""}</div>`;
}

function vgSideBid(C) {
  const b = vgBid ? vgBidById(vgBid) : null;
  if (!b) {
    const n = st => C.all.filter(x => (x.Status || "angefragt") === st).length;
    return `<div class="vg-side-in"><div class="vg-kick">Angebote</div><h3>${esc("LV " + lvNr(C.l) + " " + (lvName(C.l) || ""))}</h3>
      <div class="vg-kv"><div>Bieter</div><div>${C.all.length}</div><div>abgegeben</div><div>${C.all.filter(vgCounts).length}</div><div>gewertet</div><div>${C.active.length}</div><div>angefragt</div><div>${n("angefragt")}</div><div>Kostenansatz netto</div><div>${fmtMoney(C.kaSum)} €</div></div>
      <p class="muted">Einen Bieter anklicken, um Eingang, Nachlass, Skonto und Prüfung zu bearbeiten.</p></div>`;
  }
  const r = C.res.get(b.id), pr = vgJson(b.Pruefung), st = b.Status || "angefragt";
  const firm = vgFirm(refId(b.Firma));
  const hasP = C.pos.some(x => vgdb.idx.has(b.id + ":" + x.p.id));
  const auto = (ok, label, muted = "automatisch") => `<div class="vg-ck"><span class="${ok === true ? "ok-i" : ok === false ? "no-i" : "na-i"}">${ok === true ? "✓" : ok === false ? "!" : "–"}</span><span>${label}</span><span class="muted">${muted}</span></div>`;
  const man = (k, label) => `<label class="vg-ck"><input type="checkbox" data-vgpr="${k}" ${pr[k] ? "checked" : ""}><span>${label}</span><span class="muted">${pr[k + "_am"] ? esc(pr[k + "_am"]) : ""}</span></label>`;
  const verlauf = vgJson(b.Verlauf, []);
  return `<div class="vg-side-in">
    <div class="vg-sh"><span class="vg-kick">Angebot · Bieter ${esc(b.Kuerzel || "")}</span><button type="button" class="x" data-vg="closeSide" title="Schließen">✕</button></div>
    <h3>${esc(vgFirmName(b))}</h3>
    <div class="muted">${esc("LV " + lvNr(C.l) + " " + (lvName(C.l) || ""))}${firm?.Ort ? " · " + esc(firm.Ort) : ""}${firm?.E_Mail ? " · " + esc(firm.E_Mail) : ""}</div>
    <div class="vg-sec">Angebot</div>
    <div class="vg-form">
      <label><span>Status</span><select data-vgf="Status">${VG_STATUS.map(s => `<option ${s === st ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      <label><span>Eingang</span><input type="datetime-local" data-vgf="Eingang" value="${vgLocalInput(b.Eingang)}"></label>
      ${r.late ? `<div class="vg-hint red">Nach der Submission eingegangen (${esc(vgDT(Math.round(vgDeadline(C.l).getTime() / 1000), true))}). Das Angebot bleibt sichtbar, wird aber nicht gewertet.</div>` : ""}
      <label><span>Summe lt. Bieter</span><input type="text" inputmode="decimal" class="num" data-vgf="Summe_lt_Bieter" value="${r.bieter != null ? fmtMoney(r.bieter) : ""}" placeholder="aus dem Angebotsschreiben"></label>
      <label><span>Nachlass %</span><input type="text" inputmode="decimal" class="num" data-vgf="Nachlass_Prozent" value="${r.nlPct ? String(r.nlPct).replace(".", ",") : ""}"></label>
      <label><span>Nachlass €</span><input type="text" inputmode="decimal" class="num" data-vgf="Nachlass_Betrag" value="${r.nlBet ? fmtMoney(r.nlBet) : ""}" placeholder="pauschal"></label>
      <label><span>Bedingung</span><input type="text" data-vgf="Nachlass_Bedingung" value="${esc(b.Nachlass_Bedingung || "")}" placeholder="leer = ohne Bedingung"></label>
      ${r.nlCond ? `<label class="vg-sw"><input type="checkbox" data-vgf="Nachlass_erfuellt" ${isActive(b.Nachlass_erfuellt) ? "checked" : ""}><span>Bedingung erfüllt (Nachlass wird gewertet)</span></label>` : ""}
      <label><span>Skonto %</span><div class="vg-two"><input type="text" inputmode="decimal" class="num" data-vgf="Skonto_Prozent" value="${num(b.Skonto_Prozent) ? String(b.Skonto_Prozent).replace(".", ",") : ""}"><input type="text" inputmode="numeric" class="num" data-vgf="Skonto_Tage" value="${num(b.Skonto_Tage) || ""}" placeholder="Tage"></div></label>
      <label><span>Bindefrist</span><input type="date" data-vgf="Bindefrist" value="${vgDateInput(b.Bindefrist)}"></label>
    </div>
    ${vgCounts(b) ? `<div class="vg-sec">Prüfung <a href="#" class="vg-sec-a" data-vg="vermerk">Vermerk</a></div>
    <div class="vg-cks">
      ${auto(b.Eingang ? !r.late : null, "rechtzeitig eingegangen", b.Eingang ? "automatisch" : "Eingang fehlt")}
      ${man("unterschrieben", "unterschrieben, Formblätter dabei")}
      ${r.nlPct || r.nlBet ? man("nachlass_stelle", "Nachlass an der vorgesehenen Stelle") : ""}
      ${auto(pr.texte === undefined ? null : !!pr.texte, "Texte und Mengen unverändert", pr.texte === undefined ? "beim Einlesen" : "automatisch")}
      ${auto(hasP ? !r.missingAll.length : null, r.missingAll.length && !r.missing.length ? "fehlende Preise hingenommen" : "alle Preise vorhanden")}
      ${auto(hasP ? !r.calc.length && !(r.korr && Math.abs(r.korr) > 0.01) : null, "rechnerisch richtig")}
    </div>
    <textarea class="vg-note" data-vgf="Pruefvermerk" rows="2" placeholder="Prüfvermerk (erscheint später im Vergabevorschlag)">${esc(b.Pruefvermerk || "")}</textarea>` : `<div class="vg-sec">Vermerk</div><textarea class="vg-note" data-vgf="Pruefvermerk" rows="2" placeholder="z. B. Absage per Mail 01.12. (Auslastung)">${esc(b.Pruefvermerk || "")}</textarea>`}
    ${st === "ausgeschlossen" ? `<div class="vg-sec">Ausschluss</div><textarea class="vg-note" data-vgf="Ausschluss_Grund" rows="2">${esc(b.Ausschluss_Grund || "")}</textarea>` : ""}
    <div class="vg-btns">
      ${hasP ? `<button type="button" class="btn btn-ghost" data-vg="toSpiegel">Preise ansehen</button>` : ""}
      <button type="button" class="btn btn-ghost" data-vg="import" data-bid="${b.id}">Angebot einlesen</button>
      <button type="button" class="btn btn-ghost" data-vg="hand" data-bid="${b.id}">Preise von Hand</button>
      ${st === "abgegeben" ? `<button type="button" class="btn btn-ghost" data-vg="geprueft">Als geprüft markieren</button>` : ""}
      ${!["ausgeschlossen", "kein Angebot"].includes(st) && vgCounts(b) ? `<button type="button" class="btn btn-danger" data-vg="exclude" data-bid="${b.id}">Ausschließen …</button>` : ""}
      ${!hasP ? `<button type="button" class="btn btn-danger" data-vg="delBid">Bieter entfernen</button>` : ""}
    </div>
    ${verlauf.length ? `<div class="vg-sec">Verlauf</div>${verlauf.slice().reverse().map(v => `<div class="vg-hist">${esc(v.d)} · ${esc(v.q || "")} · ${v.n} Preise · ${fmtMoney(v.s)} € <span class="muted">(ersetzt)</span></div>`).join("")}` : ""}
    <div class="vg-total"><span>Wertung netto</span><b>${vgCounts(b) && !r.late ? fmtMoney(r.netto) + " €" : "–"}</b></div>
  </div>`;
}

// ---------- Preisspiegel ----------
function vgRenderSpiegel(C) {
  const hand = vgHand ? C.all.find(b => b.id === vgHand) : null;
  const cols = C.ranked.map(r => r.b);
  if (hand && !cols.includes(hand)) cols.push(hand);
  if (!cols.length) return vgEmpty("Noch keine gewerteten Angebote. Erst unter „Angebote“ Preise einlesen oder mit „Preise von Hand …“ eintragen.");
  const gp = vgOpt.gp;
  const head = cols.map(b => { const r = C.res.get(b.id); return `<th class="num bc ${b === hand ? "hand" : ""}"><span class="rk ${r.rank === 1 ? "r1" : ""}">${r.rank || "–"}</span><b>${esc(b.Kuerzel || "")}</b><span class="bn">${esc(vgShort(b))}</span></th>`; }).join("");
  const anyFlag = x => { const m = C.cells.get(x.p.id); return cols.some(b => { const c = m.get(b.id); return c.flag || c.calc || (c.state === "fehlt" && x.k !== "alternativ"); }); };
  // Titelsummen
  const sums = new Map();
  const subtree = t => { const out = [t.id]; for (const c of childrenOf(t.id)) out.push(...subtree(c)); return out; };
  for (const t of C.nodes) {
    const ids = new Set(subtree(t));
    const xs = C.pos.filter(x => ids.has(x.t.id) && x.counted);
    sums.set(t.id, { ka: round2(xs.reduce((s, x) => s + round2(x.ka * x.menge), 0)), by: new Map(cols.map(b => [b.id, round2(xs.reduce((s, x) => s + (C.cells.get(x.p.id).get(b.id).gp || 0), 0))])) });
  }
  let body = "";
  for (const t of C.nodes) {
    const xs = C.pos.filter(x => x.t.id === t.id && (!vgOpt.flags || anyFlag(x)));
    const ids = new Set(subtree(t));
    if (vgOpt.flags && !C.pos.some(x => ids.has(x.t.id) && anyFlag(x))) continue;
    const s = sums.get(t.id);
    const red = redundantSum(t);   // einziger Untertitel: Summe steht schon beim Obertitel
    body += `<tr class="t lv${Math.min(level(t), 3)}"><td class="oz">${esc(nodeOz(t))}</td><td class="l kt">${esc(nodeName(t))}</td><td></td><td class="num ka">${red ? "" : fmtMoney(s.ka)}</td>${cols.map(b => `<td class="num sum">${red ? "" : fmtMoney(s.by.get(b.id))}</td>`).join("")}<td class="mw"></td><td></td></tr>`;
    for (const x of xs) {
      const m = C.cells.get(x.p.id), inf = C.info.get(x.p.id);
      const tag = x.k !== "normal" ? `<span class="ev">${TYPE_LABEL[x.k]}</span>` : "";
      const cellsHtml = cols.map(b => {
        const c = m.get(b.id);
        if (b === hand) {
          const v = c.state === "enthalten" ? "enthalten" : c.ep != null ? fmtMoney(c.ep) : "";
          return `<td class="num hand"><input type="text" inputmode="decimal" data-hand="${x.p.id}" value="${v}" placeholder="EP"></td>`;
        }
        const val = c.state === "fehlt" ? (x.k === "alternativ" ? "" : "Preis fehlt") : c.state === "enthalten" ? "enthalten" : fmtMoney(gp ? c.gp : c.ep);
        const cls = [c.state === "fehlt" && x.k !== "alternativ" ? (isActive(c.rec?.Hingenommen) ? "miss ok" : "miss") : "", c.min ? "min" : "", c.max ? "max" : "", c.flag && !isActive(c.rec?.Geprueft) ? "flag" : "", c.flag && isActive(c.rec?.Geprueft) ? "flag-ok" : "", c.calc ? "calc" : "", vgPos === x.p.id && vgCell === b.id ? "cur" : ""].filter(Boolean).join(" ");
        return `<td class="num ${cls}" data-cell="${b.id}" title="${c.flag ? (c.flag === "low" ? "auffällig niedrig" : "auffällig hoch") + (c.dev != null ? ` (${vgPct(c.dev)} zum Mittel der anderen)` : "") : c.calc ? `GB lt. Bieter ${fmtMoney(c.gbB)}, Menge × EP = ${fmtMoney(c.gp)}` : ""}">${val}</td>`;
      }).join("");
      body += `<tr data-pos="${x.p.id}" class="${vgPos === x.p.id ? "on" : ""}"><td class="oz">${esc(x.p.Positionsnummer || "")}</td><td class="l kt">${esc(x.p.Kurztext || "")}${tag}</td><td class="num">${fmtQty(x.menge).replace(/,?0+$/, "").replace(/,$/, "")} ${esc(x.p.Einheit || "")}</td><td class="num ka">${fmtMoney(gp ? round2(x.ka * x.menge) : x.ka)}</td>${cellsHtml}<td class="num mw">${inf.mean != null ? fmtMoney(gp ? inf.mean * x.menge : inf.mean) : ""}</td><td>${vgSpread(C, x, cols)}</td></tr>`;
    }
  }
  const foot = `<tr class="sumrow strong"><td></td><td class="l">Summe netto</td><td></td><td class="num">${fmtMoney(C.kaSum)}</td>${cols.map(b => { const r = C.res.get(b.id); return `<td class="num">${fmtMoney(r.sum)}${r.missing.length ? "*" : ""}</td>`; }).join("")}<td colspan="2" class="l muted">${cols.some(b => C.res.get(b.id).missing.length) ? "* ohne fehlende Preise" : ""}</td></tr>
    <tr class="sumrow"><td></td><td class="l">Abweichung zum Kostenansatz</td><td></td><td></td>${cols.map(b => { const r = C.res.get(b.id), d = C.kaSum ? (r.sum / C.kaSum - 1) * 100 : 0; return `<td class="num ${d < 0 ? "neg" : "pos"}">${C.kaSum ? vgPct(d) : ""}</td>`; }).join("")}<td colspan="2"></td></tr>`;
  return `<table class="vg-ps" style="min-width:${640 + 104 * cols.length}px"><colgroup><col style="width:104px"><col style="min-width:200px"><col style="width:96px"><col style="width:92px">${cols.map(() => `<col style="width:104px">`).join("")}<col style="width:88px"><col style="width:150px"></colgroup>
    <thead><tr><th class="l">OZ</th><th class="l">Kurztext</th><th class="num">Menge</th><th class="num">Kosten-<br>ansatz ${gp ? "GP" : "EP"}</th>${head}<th class="num">${C.rules.mittel === "median" ? "Median" : "Mittel"}</th><th class="l">Spanne</th></tr></thead>
    <tbody>${body}${foot}</tbody></table>
    ${hand ? `<div class="vg-foot">Preise von Hand für <b>${esc(hand.Kuerzel || "")} · ${esc(vgFirmName(hand))}</b>: EP eintippen, Tab springt zur nächsten Position. „enthalten“ und „0“ sind gültige Angaben, leer heißt „Preis fehlt“. <a href="#" data-vg="handEnd">Fertig</a></div>` : ""}`;
}

function vgSpread(C, x, cols) {
  const m = C.cells.get(x.p.id);
  const pts = cols.map(b => ({ b, c: m.get(b.id) })).filter(z => z.c.state === "ok" && C.res.get(z.b.id).active);
  if (!pts.length) return "";
  const vals = [...pts.map(z => z.c.ep), x.ka].filter(v => v > 0);
  const lo = Math.min(...vals), hi = Math.max(...vals), w = hi - lo || 1;
  const at = v => 4 + (v - lo) / w * 92;
  return `<div class="spread"><span class="ln" style="left:4%;right:4%"></span>${x.ka ? `<span class="ka" style="left:${at(x.ka)}%"></span>` : ""}${pts.map(z => `<span class="d ${z.c.min ? "mn" : ""} ${z.c.max ? "mx" : ""} ${z.c.flag ? "fl" : ""}" style="left:${at(z.c.ep)}%" title="${esc(z.b.Kuerzel || "")}: ${fmtMoney(z.c.ep)}"></span>`).join("")}</div>`;
}

function vgSidePos(C) {
  const x = vgPos ? C.pos.find(z => z.p.id === vgPos) : null;
  if (!x) {
    const list = [];
    for (const r of C.ranked) {
      r.flags.forEach(f => list.push({ x: f.x, b: r.b, t: `${f.c.flag === "low" ? "auffällig niedrig" : "auffällig hoch"} (${vgPct(f.c.dev)})`, ok: isActive(f.c.rec?.Geprueft) }));
      r.missing.forEach(z => list.push({ x: z, b: r.b, t: "Preis fehlt", red: true }));
      r.calc.forEach(z => list.push({ x: z, b: r.b, t: "Rechenfehler" }));
    }
    return `<div class="vg-side-in"><div class="vg-kick">Preisspiegel</div><h3>Auffälligkeiten</h3>
      ${list.length ? list.map(z => `<a href="#" class="vg-fl ${z.ok ? "ok" : z.red ? "red" : ""}" data-gopos="${z.x.p.id}" data-gobid="${z.b.id}"><span class="mono">${esc(z.x.p.Positionsnummer)}</span><span>${esc(z.b.Kuerzel || "")} · ${esc(z.t)}</span>${z.ok ? `<span class="muted">geprüft</span>` : ""}</a>`).join("") : `<p class="muted">Keine Auffälligkeiten. Alle Preise liegen zwischen ${C.rules.low} % und ${C.rules.high} % vom Mittel der anderen Bieter.</p>`}
      <p class="muted">Eine Zeile anklicken zeigt alle Preise der Position, die Erklärung und „Was wäre wenn“.</p></div>`;
  }
  const m = C.cells.get(x.p.id), inf = C.info.get(x.p.id);
  const ranked = C.ranked;
  const priceRows = ranked.map(r => {
    const c = m.get(r.b.id);
    const dm = c.state === "ok" && inf.mean ? (c.ep / inf.mean - 1) * 100 : null, dk = c.state === "ok" && x.ka ? (c.ep / x.ka - 1) * 100 : null;
    return `<tr data-cellpick="${r.b.id}" class="${vgCell === r.b.id ? "on" : ""}"><td class="l"><b>${esc(r.b.Kuerzel || "")}</b> ${esc(vgShort(r.b))}</td><td class="${c.flag ? "fl" : ""}">${c.state === "ok" ? fmtMoney(c.ep) : c.state === "enthalten" ? "enth." : "fehlt"}</td><td>${dm != null ? vgPct(dm) : ""}</td><td>${dk != null ? vgPct(dk) : ""}</td></tr>`;
  }).join("");
  // Erklärung der Auffälligkeit (gewählter Bieter, sonst die erste)
  const pickB = vgCell && m.get(vgCell) ? vgCell : (ranked.find(r => m.get(r.b.id).flag || m.get(r.b.id).calc || m.get(r.b.id).state === "fehlt")?.b.id ?? null);
  const pb = pickB ? vgBidById(pickB) : null, pc = pickB ? m.get(pickB) : null;
  let expl = "";
  if (pc && pc.flag) {
    const u = esc(x.p.Einheit || "");
    expl = pc.flag === "low"
      ? `<b>Spekulationsverdacht, Bieter ${esc(pb.Kuerzel)}:</b> ${fmtMoney(pc.ep)} €/${u} liegt ${Math.abs(Math.round(pc.dev))} % unter dem Mittel der anderen Bieter (${fmtMoney(pc.other)} €/${u}). Geht die Menge bei der Ausführung zurück, gewinnt ${esc(pb.Kuerzel)}, steigt sie, wird es für ${esc(pb.Kuerzel)} unwirtschaftlich (Nachtragsrisiko).`
      : `<b>Ausreißer nach oben, Bieter ${esc(pb.Kuerzel)}:</b> ${fmtMoney(pc.ep)} €/${u} liegt ${Math.round(pc.dev)} % über dem Mittel der anderen Bieter (${fmtMoney(pc.other)} €/${u}). Möglich sind Kalkulations- oder Tippfehler oder eine Mischkalkulation.`;
    expl = `<div class="vg-hint ${isActive(pc.rec?.Geprueft) ? "ok" : ""}">${expl}${isActive(pc.rec?.Geprueft) ? `<div class="act">geprüft ${esc(vgJson(pc.rec?.Bemerkung && pc.rec.Bemerkung.startsWith("{") ? pc.rec.Bemerkung : "").am || "")}</div>` : `<div class="act"><a href="#" data-vg="cellOk" data-bid="${pickB}">als geprüft markieren</a></div>`}</div>`;
  } else if (pc && pc.calc) {
    expl = `<div class="vg-hint"><b>Rechenfehler, Bieter ${esc(pb.Kuerzel)}:</b> GB lt. Bieter ${fmtMoney(pc.gbB)} €, Menge × EP = ${fmtMoney(pc.gp)} €. Gewertet wird mit dem EP, die Differenz steht in der Wertung unter „Rechnerische Prüfung“.</div>`;
  } else if (pc && pc.state === "fehlt" && x.k !== "alternativ") {
    expl = `<div class="vg-hint red"><b>Preis fehlt, Bieter ${esc(pb.Kuerzel)}.</b> ${inf.mean != null ? `Zur Einordnung: mit dem Mittel der anderen (${fmtMoney(inf.mean)} €) wären es ${fmtMoney(inf.mean * x.menge)} € mehr.` : ""}${isActive(pc.rec?.Hingenommen) ? `<div class="act">hingenommen</div>` : `<div class="act"><a href="#" data-vg="accept" data-bid="${pickB}" data-pos="${x.p.id}">als hingenommen markieren</a><a href="#" data-vg="exclude" data-bid="${pickB}">Angebot ausschließen</a></div>`}</div>`;
  }
  // Was wäre wenn
  let wi = "";
  if (x.counted && ranked.length >= 2) {
    const r1 = ranked[0].b;
    const line = (lbl, res) => { const w = res?.[0]?.r.b; return `<div>${lbl}</div><div class="${w && w !== r1 ? "warn" : ""}">${w ? (w === r1 ? `${esc(w.Kuerzel)} bleibt Rang 1` : `<b>${esc(w.Kuerzel)} rückt auf Rang 1</b>`) : ""}</div>`; };
    wi = line(`Menge +30 % (${fmtQty(x.menge * 1.3).replace(/,?0+$/, "")} ${esc(x.p.Einheit || "")})`, vgWhatIf(C, x.p.id, { factor: 1.3 }))
      + line("Menge −30 %", vgWhatIf(C, x.p.id, { factor: 0.7 }));
    if (pc && pc.flag === "low" && pc.other) {
      const res = vgWhatIf(C, x.p.id, { bidId: pickB, ep: pc.other });
      const i = res.findIndex(z => z.r.b.id === pickB);
      const d = res[i].netto - C.res.get(pickB).netto;
      wi += `<div>${esc(pb.Kuerzel)} mit Mittelpreis ${fmtMoney(pc.other)}</div><div>${esc(pb.Kuerzel)} ${vgMoneyS(d).replace(/^(?!−)/, "+")} € → Rang ${i + 1}</div>`;
    }
    const gap = ranked[1].netto - ranked[0].netto;
    wi = `<div class="vg-sec">Was wäre wenn</div><div class="vg-kv wide">${wi}</div><p class="muted">Der Abstand ${esc(ranked[0].b.Kuerzel)} zu ${esc(ranked[1].b.Kuerzel)} beträgt ${fmtMoney(gap)} € (${(ranked[0].netto ? gap / ranked[0].netto * 100 : 0).toLocaleString("de-DE", { maximumFractionDigits: 1 })} %).</p>`;
  }
  const vrec = pickB ? m.get(pickB)?.rec : null;
  const note = vrec && vrec.Bemerkung && !String(vrec.Bemerkung).startsWith("{") ? vrec.Bemerkung : "";
  return `<div class="vg-side-in">
    <div class="vg-sh"><span class="vg-kick">Position</span><button type="button" class="x" data-vg="closeSide" title="Schließen">✕</button></div>
    <div class="vg-oz">${esc(x.p.Positionsnummer || "")}</div><h3>${esc(x.p.Kurztext || "")}</h3>
    <div class="muted">${esc(nodeOz(x.t) + " " + nodeName(x.t))} · ${fmtQty(x.menge).replace(/,?0+$/, "")} ${esc(x.p.Einheit || "")}${x.k !== "normal" ? " · " + TYPE_LABEL[x.k] + "position" : ""}</div>
    <div class="vg-sec">Preise</div>
    <table class="vg-mini"><thead><tr><th class="l">Bieter</th><th>EP</th><th>zum Mittel</th><th>zum KA</th></tr></thead><tbody>${priceRows}
      <tr class="sub"><td class="l">Kostenansatz</td><td>${fmtMoney(x.ka)}</td><td></td><td></td></tr>
      <tr class="sub"><td class="l">${C.rules.mittel === "median" ? "Median" : "Mittel"}</td><td>${inf.mean != null ? fmtMoney(inf.mean) : "–"}</td><td></td><td></td></tr></tbody></table>
    ${expl ? `<div class="vg-sec">Auffälligkeit</div>${expl}` : ""}
    ${wi}
    ${pickB ? `<div class="vg-sec">Vermerk · Bieter ${esc(pb.Kuerzel || "")}</div><textarea class="vg-note" id="vgCellNote" data-bid="${pickB}" data-pos="${x.p.id}" rows="3" placeholder="Noch kein Vermerk. Der Text erscheint später im Vergabevorschlag unter „Prüfung der Angebote“.">${esc(note)}</textarea>` : ""}
  </div>`;
}

// ---------- Wertung ----------
function vgRenderWertung(C) {
  const R = C.ranked;
  if (!R.length) return vgEmpty("Noch keine gewerteten Angebote.");
  const bv = r => vgOpt.brutto ? r.brutto : r.netto;
  const th = R.map(r => `<th class="num"><span class="rk ${r.rank === 1 ? "r1" : ""}">${r.rank}</span><b>${esc(r.b.Kuerzel || "")}</b><span class="bn">${esc(vgFirmName(r.b))}</span></th>`).join("");
  const row = (lbl, fn, cls = "", ka = "") => `<tr class="${cls}"><td class="l">${lbl}</td>${R.map(r => `<td class="num">${fn(r)}</td>`).join("")}<td class="num ka">${ka}</td></tr>`;
  const dash = "–";
  const anyCond = R.some(r => r.nlCond);
  const evs = C.pos.filter(x => !x.counted && (x.k === "eventual" || x.k === "bedarf"));
  let h = row("Summe lt. Angebot", r => r.bieter != null ? fmtMoney(r.bieter) : (r.b.Quelle === "Hand" ? `<span class="muted">von Hand erfasst</span>` : dash), "", fmtMoney(C.kaSum))
    + row("Rechnerische Prüfung", r => r.korr && Math.abs(r.korr) > 0.009 ? `<span class="${r.korr < 0 ? "neg" : "pos"}">${vgMoneyS(r.korr)}</span>` : dash)
    + row("Summe nach Prüfung", r => fmtMoney(r.sum) + (r.missing.length ? "*" : ""), "", fmtMoney(C.kaSum))
    + row("Nachlass ohne Bedingung", r => r.nlOn && !r.nlCond ? `${vgMoneyS(-r.nlOn)}<small>${r.nlPct ? String(r.nlPct).replace(".", ",") + " %" : "pauschal"}</small>` : dash);
  if (anyCond) h += row("Nachlass mit Bedingung", r => r.nlCond ? (r.nlOn ? `${vgMoneyS(-r.nlOn)}<small>Bedingung erfüllt</small>` : `<span class="muted">${fmtMoney(r.nlOff)}</span><small title="${esc(r.b.Nachlass_Bedingung)}">nicht gewertet</small>`) : dash);
  if (C.rules.skonto) h += row("Skonto", r => r.skonto ? `${vgMoneyS(-r.skonto)}<small>${String(r.b.Skonto_Prozent).replace(".", ",")} %</small>` : dash);
  h += row("Wertungssumme netto", r => fmtMoney(r.netto) + (C.rules.skonto && r.skonto ? `<small>ohne Skonto ${fmtMoney(r.nettoOhneSkonto)}</small>` : ""), "b", fmtMoney(C.kaSum))
    + row(`zzgl. ${String(settings.mwst).replace(".", ",")} % MwSt.`, r => fmtMoney(r.mwst), "", fmtMoney(C.kaMwst))
    + row("Wertungssumme brutto", r => fmtMoney(r.brutto), "strong", fmtMoney(C.kaSum + C.kaMwst))
    + row("Abweichung zum Kostenansatz", r => r.kaDev != null ? `<span class="${r.kaDev < 0 ? "neg" : "pos"}">${vgPct(r.kaDev)}</span>` : "");
  if (!C.rules.skonto) h += row("Skonto (Schalter aus)", r => num(r.b.Skonto_Prozent) ? `${String(r.b.Skonto_Prozent).replace(".", ",")} %${r.b.Skonto_Tage ? " / " + r.b.Skonto_Tage + " Tage" : ""}` : dash);
  if (C.rules.vob) h += row("Rang streng (fehlende Preise = Ausschluss)", r => r.strict ? r.strict : `<span class="muted">ausgeschlossen</span>`);
  for (const x of evs) h += row(`${TYPE_LABEL[x.k]}position ${esc(x.p.Positionsnummer)}`, r => { const c = C.cells.get(x.p.id).get(r.b.id); return c.state === "ok" ? fmtMoney(c.ep) : c.state === "enthalten" ? "enthalten" : `<span class="miss-t">fehlt</span>`; }, "", fmtMoney(x.ka));
  // Hinweise
  const hints = [];
  for (const r of R) {
    if (r.missing.length) {
      const mean = r.missing.reduce((s, x) => s + (C.info.get(x.p.id).mean || 0) * x.menge, 0);
      const alt = vgWhatIfMissing(C, r, mean);
      hints.push(`<div class="vg-hint red"><b>Bieter ${esc(r.b.Kuerzel)}, ${r.missing.length === 1 ? "Preis fehlt bei " + esc(r.missing[0].p.Positionsnummer) : r.missing.length + " Preise fehlen (" + r.missing.slice(0, 4).map(x => esc(x.p.Positionsnummer)).join(", ") + (r.missing.length > 4 ? " …" : "") + ")"}.</b> Einzelne fehlende Preise in unwesentlichen Positionen können hingenommen werden.${mean ? ` Zur Einordnung mit dem Mittel der anderen (${fmtMoney(mean)} €) wäre ${esc(r.b.Kuerzel)} bei ${fmtMoney(r.netto + mean)} €, Rang ${alt}.` : ""} Gewertet wird das nie, die App entscheidet das nicht selbst.
        <div class="act"><a href="#" data-vg="acceptAll" data-bid="${r.b.id}">als hingenommen markieren</a><a href="#" data-vg="exclude" data-bid="${r.b.id}">Angebot ausschließen</a></div></div>`);
    }
    if (r.low) hints.push(`<div class="vg-hint"><b>Bieter ${esc(r.b.Kuerzel)}: Angebot ungewöhnlich niedrig.</b> Die Wertungssumme liegt mehr als 20 % unter dem Mittel der anderen Angebote oder dem Kostenansatz. Auskömmlichkeit prüfen.</div>`);
    if (r.nlCond && !isActive(r.b.Nachlass_erfuellt)) hints.push(`<div class="vg-hint"><b>Bieter ${esc(r.b.Kuerzel)}: Nachlass mit Bedingung</b> „${esc(r.b.Nachlass_Bedingung)}“ (${fmtMoney(r.nlOff)} €). ${C.rules.bedingung === "erfuellt" ? "Wird gewertet, sobald die Bedingung im Angebot als erfüllt markiert ist." : "Wird nach den Wertungsregeln dieses LV nicht gewertet."}</div>`);
  }
  const out = C.all.filter(b => !C.res.get(b.id).active && vgCounts(b) || b.Status === "ausgeschlossen");
  return `<table class="vg-wt"><thead><tr><th></th>${th}<th class="num ka">Kostenansatz</th></tr></thead><tbody>${h}</tbody></table>
    ${R.some(r => r.missing.length) ? `<p class="muted vg-pad">* ohne fehlende Preise</p>` : ""}
    ${out.length ? `<p class="muted vg-pad">Nicht gewertet: ${out.map(b => `${esc(b.Kuerzel)} ${esc(vgFirmName(b))} (${C.res.get(b.id).late ? "verspätet" : esc(b.Status)})`).join(", ")}</p>` : ""}
    <div class="vg-hints">${hints.join("")}</div>`;
}
function vgWhatIfMissing(C, r, add) {
  const list = C.ranked.map(o => o === r ? o.netto + add : o.netto).sort((a, b) => a - b);
  return list.indexOf(r.netto + add) + 1;
}

function vgSideWertung(C) {
  const R = C.ranked, rules = C.rules;
  const v = r => vgOpt.brutto ? r.brutto : r.netto, ka = vgOpt.brutto ? C.kaSum + C.kaMwst : C.kaSum;
  const max = Math.max(ka, ...R.map(v)) || 1;
  const bar = (lbl, val, cls) => `<div class="vg-rk"><span>${lbl}</span><i><b class="${cls}" style="width:${Math.max(2, val / max * 100)}%"></b></i><span class="mono">${Math.round(val).toLocaleString("de-DE")} €</span></div>`;
  const r1 = R[0], r2 = R[1];
  const txt = r1 ? `Bieter ${esc(r1.b.Kuerzel)} liegt ${C.kaSum ? `${Math.abs(r1.kaDev).toLocaleString("de-DE", { maximumFractionDigits: 1 })} % ${r1.kaDev < 0 ? "unter" : "über"} dem Kostenansatz` : ""}${r2 ? `, ${((r2.netto - r1.netto) / r1.netto * 100).toLocaleString("de-DE", { maximumFractionDigits: 1 })} % vor Rang 2` : ""}.` : "";
  const lbl = { erfuellt: "werten, wenn erfüllt", nie: "nicht werten" };
  return `<div class="vg-side-in">
    <div class="vg-kick">Bieterrangfolge</div><h3>Wertung nach Prüfung</h3><div class="muted">${vgOpt.brutto ? "brutto" : "netto"}, nach Nachlass, rechnerisch geprüft</div>
    <div class="vg-rks">${C.kaSum ? bar("Kostenansatz", ka, "ka") : ""}${R.map(r => bar(`${esc(r.b.Kuerzel)} ${esc(vgShort(r.b).split(" ")[0])}`, v(r), r.rank === 1 ? "r1" : "")).join("")}</div>
    <p class="muted">${txt}</p>
    <div class="vg-sec">Wertungsregeln <a href="#" class="vg-sec-a" data-vg="rules">ändern</a></div>
    <div class="vg-kv">
      <div>Nachlass mit Bedingung</div><div>${lbl[rules.bedingung] || rules.bedingung}</div>
      <div>Skonto werten</div><div>${rules.skonto ? "ja" : "aus"}</div>
      <div>Eventualpositionen</div><div>${rules.eventual === "menge" ? "mit Menge werten" : "nicht in der Summe"}</div>
      <div>auffällig ab</div><div>&lt; ${rules.low} % · &gt; ${rules.high} % vom Mittel</div>
      <div>Mittel aus</div><div>${rules.mittel === "median" ? "Median" : "gewerteten Bietern"}</div>
      <div>Rang streng nach VOB/A</div><div>${rules.vob ? "eingeblendet" : "aus"}</div>
    </div>
    <div class="vg-sec">Vergabe</div>
    <div class="vg-kv"><div>Vorschlag</div><div><b>${r1 ? esc(r1.b.Kuerzel) + " · " + esc(vgFirmName(r1.b)) : "–"}</b></div>
      <div>Status</div><div>${!r1 ? "keine Angebote" : r1.missing.length ? "fehlende Preise klären" : R.some(r => r.b.Status === "abgegeben") ? "Prüfung offen" : "bereit für Zuschlag"}</div></div>
    <div class="vg-btns"><button type="button" class="btn btn-primary" disabled title="Folgt in der nächsten Ausbaustufe">Zuschlag erteilen …</button></div>
    <p class="muted">Zuschlag mit Auftrag, Auftrags-LV und Absagen folgt in der nächsten Ausbaustufe.</p>
  </div>`;
}

// ------------------------------------------------------
// Speichern
// ------------------------------------------------------
async function vgUpdBid(id, fields) {
  await apply([["UpdateRecord", VG.angebote, id, fields]]);
  vgRender();
}
// Preis setzen/ändern (legt den Datensatz an, falls nötig)
function vgPriceAction(bidId, posId, fields) {
  const r = vgdb.idx.get(bidId + ":" + posId);
  return r ? ["UpdateRecord", VG.preise, r.id, fields] : ["AddRecord", VG.preise, null, { Angebot: bidId, Position: posId, ...fields }];
}
function vgNextLetter(lvId) {
  const used = new Set(vgdb.bids.filter(b => refId(b.LV) === lvId).map(b => b.Kuerzel));
  for (let i = 0; i < 702; i++) {
    const s = i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + i % 26);
    if (!used.has(s)) { used.add(s); return s; }
  }
  return "?";
}

async function vgSaveField(el) {
  const b = vgBidById(vgBid); if (!b) return;
  const k = el.dataset.vgf;
  let v = el.type === "checkbox" ? el.checked : el.value;
  if (k === "Eingang") v = vgFromLocal(v);
  else if (k === "Bindefrist") v = vgFromDate(v);
  else if (["Summe_lt_Bieter", "Nachlass_Prozent", "Nachlass_Betrag", "Skonto_Prozent", "Skonto_Tage"].includes(k)) v = String(v).trim() === "" ? null : parseDe(v);
  const fields = { [k]: v };
  if (k === "Status" && v === "geprüft") { const pr = vgJson(b.Pruefung); pr.geprueft_am = vgNowStr(); fields.Pruefung = JSON.stringify(pr); }
  if (k === "Status" && v === "ausgeschlossen" && !b.Ausschluss_Grund) { const g = prompt("Grund für den Ausschluss (wird mit Datum vermerkt):", ""); if (g === null) { el.value = b.Status || "angefragt"; return; } fields.Ausschluss_Grund = `${g} (${vgNowStr()})`; }
  if (k === "Status" && v !== "angefragt" && v !== "kein Angebot" && !b.Eingang) fields.Eingang = Math.round(Date.now() / 1000);
  await vgUpdBid(b.id, fields);
}

async function vgHandSave(el) {
  const bidId = vgHand, posId = Number(el.dataset.hand);
  const b = vgBidById(bidId); if (!b) return;
  const p = vgCellPrice(el.value);
  if (p.raw) { toast(`„${p.raw}“ ist kein Preis. Erlaubt: Zahl, „enthalten“ oder leer.`); return; }
  const cur = vgPrice(bidId, posId);
  if ((cur.state === "enthalten") === !!p.enthalten && (p.ep == null ? cur.state === "fehlt" : cur.state !== "fehlt" && round2(cur.ep) === round2(p.ep))) return;
  const acts = [vgPriceAction(bidId, posId, { EP: p.ep, Enthalten: !!p.enthalten })];
  const upd = {};
  if (!b.Quelle) upd.Quelle = "Hand";
  if ((b.Status || "angefragt") === "angefragt") { upd.Status = "abgegeben"; if (!b.Eingang) upd.Eingang = Math.round(Date.now() / 1000); }
  if (Object.keys(upd).length) acts.push(["UpdateRecord", VG.angebote, bidId, upd]);
  await apply(acts);
  vgRender({ keepFocus: true });
}

async function vgCellFlag(bidId, posId, fields, note) {
  const rec = vgdb.idx.get(bidId + ":" + posId);
  const add = note ? { Bemerkung: [rec?.Bemerkung, note].filter(Boolean).join("\n") } : {};
  await apply([vgPriceAction(bidId, posId, { ...fields, ...add })]);
  vgRender();
}

async function vgExclude(bidId) {
  const b = vgBidById(bidId); if (!b) return;
  const g = prompt(`Angebot ${b.Kuerzel} · ${vgFirmName(b)} ausschließen. Grund (wird mit Datum vermerkt):`, "");
  if (g === null) return;
  await vgUpdBid(bidId, { Status: "ausgeschlossen", Ausschluss_Grund: `${g || "ohne Angabe"} (${vgNowStr()})` });
  toast("Angebot ausgeschlossen. Es bleibt sichtbar, wird aber nicht gewertet.");
}

// ------------------------------------------------------
// Ereignisse
// ------------------------------------------------------
(function vgBind() {
  const root = $("vergabeView"), side = $("vgSide");
  if (!root || !side) return;
  const act = async (a, el, e) => {
    const bid = Number(el.dataset.bid) || null;
    if (a === "setup") return vgSetup();
    if (a === "addBidder") return vgBidderOpen();
    if (a === "firmen") return vgFirmenOpen();
    if (a === "import") return vgImportOpen(bid || vgBid);
    if (a === "hand") { vgHand = bid || vgBid; vgMode = "spiegel"; vgPos = null; vgRender(); root.querySelector("[data-hand]")?.focus(); return; }
    if (a === "handEnd") { vgHand = null; return vgRender(); }
    if (a === "toSpiegel") { vgMode = "spiegel"; return vgRender(); }
    if (a === "closeSide") { vgBid = vgPos = vgCell = null; return vgRender(); }
    if (a === "geprueft") { const b = vgBidById(vgBid); const pr = vgJson(b.Pruefung); pr.geprueft_am = vgNowStr(); return vgUpdBid(vgBid, { Status: "geprüft", Pruefung: JSON.stringify(pr) }); }
    if (a === "exclude") return vgExclude(bid);
    if (a === "delBid") { const b = vgBidById(vgBid); if (b && confirm(`Bieter ${b.Kuerzel} · ${vgFirmName(b)} aus diesem LV entfernen? (Es sind noch keine Preise erfasst.)`)) { await apply([["RemoveRecord", VG.angebote, b.id]]); vgBid = null; vgRender(); } return; }
    if (a === "vermerk") { side.querySelector('[data-vgf="Pruefvermerk"]')?.focus(); return; }
    if (a === "cellOk") return vgCellFlag(bid, vgPos, { Geprueft: true }, `geprüft am ${vgNowStr()}`);
    if (a === "accept") return vgCellFlag(bid, Number(el.dataset.pos), { Hingenommen: true }, `fehlender Preis hingenommen am ${vgNowStr()}`);
    if (a === "acceptAll") {
      const C = vgCompute(); const r = C.res.get(bid); if (!r) return;
      if (!confirm(`${r.missing.length} fehlende ${r.missing.length === 1 ? "Preis" : "Preise"} bei Bieter ${r.b.Kuerzel} als hingenommen markieren? Das wird mit Datum vermerkt.`)) return;
      await apply(r.missing.map(x => { const rec = vgdb.idx.get(bid + ":" + x.p.id); return vgPriceAction(bid, x.p.id, { Hingenommen: true, Bemerkung: [rec?.Bemerkung, `fehlender Preis hingenommen am ${vgNowStr()}`].filter(Boolean).join("\n") }); }));
      return vgRender();
    }
    if (a === "rules") return vgRulesOpen();
    if (a === "print") return vgPrintOpen();
  };
  const onClick = e => {
    const a = e.target.closest("[data-vg]");
    if (a && !a.disabled) { e.preventDefault(); act(a.dataset.vg, a, e); return; }
    const m = e.target.closest("[data-vgmode]");
    if (m) { vgMode = m.dataset.vgmode; localStorage.setItem("lv-vg-mode", vgMode); vgRender(); return; }
    const o = e.target.closest("button[data-vgopt]");
    if (o) { const k = o.dataset.vgopt; if (k === "ep" || k === "gp") vgOpt.gp = k === "gp"; if (k === "netto" || k === "brutto") vgOpt.brutto = k === "brutto"; vgRender(); return; }
    const go = e.target.closest("[data-gopos]");
    if (go) { e.preventDefault(); vgPos = Number(go.dataset.gopos); vgCell = Number(go.dataset.gobid); vgRender(); root.querySelector(`tr[data-pos="${vgPos}"]`)?.scrollIntoView({ block: "center" }); return; }
    const cp = e.target.closest("[data-cellpick]");
    if (cp) { vgCell = Number(cp.dataset.cellpick); vgRender(); return; }
    const tr = e.target.closest("tr[data-bid]");
    if (tr && root.contains(tr)) { vgBid = Number(tr.dataset.bid); vgRender(); return; }
    const pr = e.target.closest("tr[data-pos]");
    if (pr && !e.target.closest("input")) { vgPos = Number(pr.dataset.pos); const c = e.target.closest("[data-cell]"); vgCell = c ? Number(c.dataset.cell) : (vgCell || null); vgRender(); }
  };
  root.addEventListener("click", onClick);
  side.addEventListener("click", onClick);
  root.addEventListener("change", async e => {
    if (e.target.id === "vgLvSel") {
      if (typeof flushSave === "function") await flushSave();
      sel.lvId = refId(e.target.value); localStorage.setItem("lv.lv", sel.lvId); sel.nodeId = sel.posId = null;
      vgBid = vgPos = vgCell = vgHand = null;
      validateSelection(); renderAll(); return;
    }
    if (e.target.id === "vgHandSel") { vgHand = Number(e.target.value) || null; vgRender(); root.querySelector("[data-hand]")?.focus(); return; }
    if (e.target.matches('input[data-vgopt="flags"]')) { vgOpt.flags = e.target.checked; vgRender(); return; }
    if (e.target.dataset.hand) vgHandSave(e.target);
  });
  root.addEventListener("keydown", e => {
    if (e.target.dataset?.hand && e.key === "Enter") {
      e.preventDefault();
      const all = [...root.querySelectorAll("[data-hand]")], i = all.indexOf(e.target);
      (all[i + (e.shiftKey ? -1 : 1)] || e.target).focus();
    }
  });
  root.addEventListener("focusin", e => { if (e.target.dataset?.hand) e.target.select(); });
  side.addEventListener("change", e => {
    if (e.target.dataset.vgf) return vgSaveField(e.target);
    if (e.target.dataset.vgpr) {
      const b = vgBidById(vgBid); if (!b) return;
      const pr = vgJson(b.Pruefung); pr[e.target.dataset.vgpr] = e.target.checked; pr[e.target.dataset.vgpr + "_am"] = e.target.checked ? vgNowStr() : "";
      return vgUpdBid(b.id, { Pruefung: JSON.stringify(pr) });
    }
    if (e.target.id === "vgCellNote") {
      const bid = Number(e.target.dataset.bid), pos = Number(e.target.dataset.pos);
      apply([vgPriceAction(bid, pos, { Bemerkung: e.target.value })]).then(() => vgRender());
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && typeof view !== "undefined" && view === "vergabe" && !document.querySelector("dialog[open]") && (vgBid || vgPos) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) { vgBid = vgPos = vgCell = null; vgRender(); }
  });
  // Einstellungen: Knopf „Firmen bearbeiten …“
  $("sFirmen")?.addEventListener("click", () => vgFirmenOpen());
  $("settingsButton")?.addEventListener("click", () => { const el = $("sFirmenInfo"); if (el) el.textContent = vgdb.have[VG.firmen] ? `${vgdb.firmen.filter(f => f.Aktiv !== false).length} Firmen` : "noch nicht eingerichtet"; });
})();

// ------------------------------------------------------
// Dialog: Firmen (Einstellungen › Firmen)
// ------------------------------------------------------
let vgFirmSel = null, vgFirmDone = null;
function vgDialog(id, html, cls = "") {
  let d = $(id);
  if (!d) { document.body.insertAdjacentHTML("beforeend", `<dialog id="${id}" class="dialog dialog-wide vg-dialog ${cls}"></dialog>`); d = $(id); }
  if (d.contains(document.activeElement)) document.activeElement.blur();   // sonst löst „change“ beim Entfernen ein zweites Zeichnen aus
  d.innerHTML = html;
  return d;
}
function vgFirmGewerke(f) { return vgList(f?.Gewerke).map(v => typeof v === "number" ? gwById(v)?.name : v).filter(Boolean); }

function vgFirmenOpen({ select = null, onDone = null, isNew = false } = {}) {
  if (!vgdb.have[VG.firmen]) { if (confirm("Die Firmenliste ist noch nicht eingerichtet. Jetzt die Vergabe einrichten?")) vgSetup(); return; }
  vgFirmDone = onDone;
  vgFirmSel = isNew ? "new" : (select ?? vgFirmSel ?? (vgdb.firmen[0]?.id || "new"));
  vgFirmDraw();
  const d = $("vgFirmDialog");
  if (!d.open) d.showModal();
  if (isNew) d.querySelector('[data-ff="Name"]')?.focus();
}
function vgFirmDraw() {
  const list = [...vgdb.firmen].sort((a, b) => String(a.Name || "").localeCompare(String(b.Name || ""), "de"));
  const f = vgFirmSel === "new" ? { Aktiv: true } : vgFirm(vgFirmSel) || { Aktiv: true };
  const gws = vgFirmGewerke(f);
  const used = f.id ? vgdb.bids.filter(b => refId(b.Firma) === f.id).length : 0;
  const gwHtml = gwdb.table
    ? gwSorted().filter(g => !g.hidden || gws.includes(g.name)).map(g => `<label class="vg-chipck"><input type="checkbox" data-gw="${g.id}" ${gws.includes(g.name) ? "checked" : ""}><span>${esc(g.name)}</span></label>`).join("")
    : `<input type="text" data-ff="Gewerke" value="${esc(gws.join(", "))}" placeholder="z. B. Rohbau, Erdarbeiten">`;
  vgDialog("vgFirmDialog", `<form method="dialog" id="vgFirmForm">
    <h2>Firmen</h2>
    <p class="muted">Bieter und Auftragnehmer als Stammdaten. Die Gewerke bestimmen, welche Firmen beim LV als passende Bieter vorgeschlagen werden.</p>
    <div class="vg-md">
      <div class="vg-md-list"><input type="search" id="vgFirmQ" placeholder="Suchen …">
        <div id="vgFirmList">${list.map(x => `<button type="button" data-fid="${x.id}" class="${x.id === f.id ? "on" : ""} ${x.Aktiv === false ? "off" : ""}"><b>${esc(x.Name || "Ohne Name")}</b><small>${esc([x.Ort, vgFirmGewerke(x).join(", ")].filter(Boolean).join(" · "))}</small></button>`).join("") || `<div class="muted">Noch keine Firmen.</div>`}</div>
        <button type="button" class="link" data-fnew>+ Firma</button></div>
      <div class="vg-md-form">
        <label class="field"><span>Name</span><input type="text" data-ff="Name" value="${esc(f.Name || "")}" required></label>
        <label class="field"><span>Straße</span><input type="text" data-ff="Strasse" value="${esc(f.Strasse || "")}"></label>
        <div class="grid-2"><label class="field"><span>PLZ</span><input type="text" data-ff="PLZ" value="${esc(f.PLZ || "")}"></label><label class="field"><span>Ort</span><input type="text" data-ff="Ort" value="${esc(f.Ort || "")}"></label></div>
        <label class="field"><span>Ansprechpartner</span><input type="text" data-ff="Ansprechpartner" value="${esc(f.Ansprechpartner || "")}"></label>
        <div class="grid-2"><label class="field"><span>E-Mail</span><input type="email" data-ff="E_Mail" value="${esc(f.E_Mail || "")}"></label><label class="field"><span>Telefon</span><input type="text" data-ff="Telefon" value="${esc(f.Telefon || "")}"></label></div>
        <div class="field"><span>Gewerke</span><div class="vg-gws">${gwHtml}</div></div>
        <label class="switch"><input type="checkbox" data-ff="Aktiv" ${f.Aktiv !== false ? "checked" : ""}><span>Aktiv (inaktive Firmen werden nicht mehr vorgeschlagen)</span></label>
        ${used ? `<p class="muted">Bieter in ${used} ${used === 1 ? "Vergabe" : "Vergaben"}.</p>` : ""}
      </div>
    </div>
    <div class="dialog-foot">
      ${f.id && !used ? `<button type="button" class="btn btn-danger" data-fdel>Löschen</button>` : ""}
      <span class="spacer"></span>
      <button type="button" class="btn btn-ghost" data-fclose>Schließen</button>
      <button type="submit" class="btn btn-primary">${f.id ? "Speichern" : "Anlegen"}</button>
    </div></form>`);
  const d = $("vgFirmDialog");
  if (!d.dataset.bound) {
    d.dataset.bound = "1";
    d.addEventListener("click", async e => {
      const b = e.target.closest("[data-fid]");
      if (b) { vgFirmSel = Number(b.dataset.fid); vgFirmDraw(); return; }
      if (e.target.closest("[data-fnew]")) { vgFirmSel = "new"; vgFirmDraw(); d.querySelector('[data-ff="Name"]').focus(); return; }
      if (e.target.closest("[data-fclose]")) { vgFirmDone = null; d.close(); return; }
      if (e.target.closest("[data-fdel]")) { const f = vgFirm(vgFirmSel); if (f && confirm(`Firma „${f.Name}“ löschen?`)) { await apply([["RemoveRecord", VG.firmen, f.id]]); vgFirmSel = vgdb.firmen[0]?.id || "new"; vgFirmDraw(); } }
    });
    d.addEventListener("input", e => {
      if (e.target.id !== "vgFirmQ") return;
      const q = e.target.value.toLowerCase();
      d.querySelectorAll("#vgFirmList [data-fid]").forEach(b => { b.hidden = !!q && !b.textContent.toLowerCase().includes(q); });
    });
    d.addEventListener("submit", async e => {
      e.preventDefault();
      const val = k => d.querySelector(`[data-ff="${k}"]`);
      const name = val("Name").value.trim();
      if (!name) return toast("Die Firma braucht einen Namen.");
      const fields = {};
      for (const k of ["Name", "Strasse", "PLZ", "Ort", "Ansprechpartner", "E_Mail", "Telefon"]) fields[k] = val(k).value.trim();
      fields.Aktiv = val("Aktiv").checked;
      if (gwdb.table) { const ids = [...d.querySelectorAll("[data-gw]:checked")].map(x => Number(x.dataset.gw)); fields.Gewerke = ids.length ? ["L", ...ids] : null; }
      else fields.Gewerke = val("Gewerke").value.trim();
      let id = vgFirmSel;
      if (id === "new") { const res = await apply([["AddRecord", VG.firmen, null, fields]]); id = newRowId(res); toast(`Firma „${name}“ angelegt.`); }
      else { await apply([["UpdateRecord", VG.firmen, id, fields]]); toast("Gespeichert."); }
      vgFirmSel = id;
      const cb = vgFirmDone; vgFirmDone = null;
      if (cb) { d.close(); cb(id); return; }
      vgFirmDraw();
    });
  }
}

// ------------------------------------------------------
// Dialog: Bieter hinzufügen
// ------------------------------------------------------
function vgBidderOpen(preselect = []) {
  const l = vgLv(); if (!l) return;
  if (!vgReady()) return vgSetup();
  const lvGw = gwName(l.Gewerk);
  const already = new Set(vgBidsOf(l.id).map(b => refId(b.Firma)));
  const fits = f => lvGw && vgFirmGewerke(f).some(g => g.toLowerCase() === lvGw.toLowerCase());
  const list = vgdb.firmen.filter(f => f.Aktiv !== false).sort((a, b) => (fits(b) - fits(a)) || String(a.Name || "").localeCompare(String(b.Name || ""), "de"));
  const today = new Date().toISOString().slice(0, 10);
  const d = vgDialog("vgBidDialog", `<form method="dialog">
    <h2>Bieter hinzufügen</h2>
    <p class="muted">LV ${esc(lvNr(l))} ${esc(lvName(l) || "")}${lvGw ? ` · Firmen mit Gewerk „${esc(lvGw)}“ stehen oben.` : ""}</p>
    <div class="vg-pick">${list.map(f => `<label class="${already.has(f.id) ? "off" : ""}"><input type="checkbox" value="${f.id}" ${already.has(f.id) ? "disabled checked" : preselect.includes(f.id) ? "checked" : ""}><span><b>${esc(f.Name)}</b><small>${esc([f.Ort, vgFirmGewerke(f).join(", ")].filter(Boolean).join(" · "))}</small></span>${already.has(f.id) ? `<em>schon Bieter</em>` : fits(f) ? `<em class="fit">passt</em>` : ""}</label>`).join("") || `<div class="muted">Noch keine Firmen angelegt.</div>`}</div>
    <button type="button" class="link" data-newfirm>+ Neue Firma anlegen …</button>
    <div class="grid-2" style="margin-top:12px"><label class="field"><span>Angefragt am</span><input type="date" id="vgBidDate" value="${today}"></label></div>
    <div class="dialog-foot"><span class="spacer"></span>
      <button type="button" class="btn btn-ghost" data-close>Abbrechen</button>
      <button type="submit" class="btn btn-primary">Hinzufügen</button></div></form>`);
  d.onclick = e => {
    if (e.target.closest("[data-close]")) d.close();
    if (e.target.closest("[data-newfirm]")) {
      const keep = [...d.querySelectorAll("input[type=checkbox]:checked:not(:disabled)")].map(x => Number(x.value));
      d.close();
      vgFirmenOpen({ isNew: true, onDone: id => {
        // neue Firma bekommt das Gewerk des LV, falls noch keins gesetzt ist
        const f = vgFirm(id);
        if (f && gwdb.table && typeof l.Gewerk === "number" && !vgList(f.Gewerke).length) apply([["UpdateRecord", VG.firmen, id, { Gewerke: ["L", l.Gewerk] }]]).then(() => vgBidderOpen([...keep, id]));
        else vgBidderOpen([...keep, id]);
      } });
    }
  };
  d.onsubmit = async e => {
    e.preventDefault();
    const ids = [...d.querySelectorAll("input[type=checkbox]:checked:not(:disabled)")].map(x => Number(x.value));
    if (!ids.length) return d.close();
    const date = vgFromDate($("vgBidDate").value);
    const acts = ids.map(fid => ["AddRecord", VG.angebote, null, { LV: l.id, Firma: fid, Kuerzel: vgNextLetter(l.id), Art: "Haupt", Status: "angefragt", Angefragt_am: date }]);
    // Buchstaben fortlaufend vergeben
    const used = new Set(vgdb.bids.filter(b => refId(b.LV) === l.id).map(b => b.Kuerzel));
    acts.forEach(a => { let s = a[3].Kuerzel; while (used.has(s)) s = vgNextLetter(l.id); used.add(s); a[3].Kuerzel = s; vgdb.bids.push({ LV: l.id, Kuerzel: s }); });
    d.close();
    await apply(acts);
    vgMode = "angebote";
    vgRender();
    toast(ids.length === 1 ? "Bieter hinzugefügt." : `${ids.length} Bieter hinzugefügt.`);
  };
  d.showModal();
}

// ------------------------------------------------------
// Wertungsregeln
// ------------------------------------------------------
function vgRulesOpen() {
  const l = vgLv(), r = vgRules(l);
  const d = vgDialog("vgRulesDialog", `<form method="dialog">
    <h2>Wertungsregeln</h2>
    <p class="muted">Gelten für LV ${esc(lvNr(l))} ${esc(lvName(l) || "")}. Freie Wertung, nicht streng nach VOB/A. Die App zeigt an und dokumentiert, entscheiden tut das Büro.</p>
    <div class="grid-2">
      <label class="field"><span>Nachlass mit Bedingung</span><select id="vrB"><option value="erfuellt">werten, wenn als erfüllt markiert</option><option value="nie">nicht werten</option></select></label>
      <label class="field"><span>Eventual- und Bedarfspositionen</span><select id="vrE"><option value="nein">nicht in der Summe</option><option value="menge">mit Menge werten</option></select></label>
      <label class="field"><span>auffällig unter (% vom Mittel der anderen)</span><input type="text" id="vrL" class="num" value="${r.low}"></label>
      <label class="field"><span>auffällig über (% vom Mittel der anderen)</span><input type="text" id="vrH" class="num" value="${r.high}"></label>
      <label class="field"><span>Mittel aus</span><select id="vrM"><option value="mittel">Durchschnitt der gewerteten Bieter</option><option value="median">Median (unempfindlich gegen Ausreißer)</option></select></label>
    </div>
    <label class="switch"><input type="checkbox" id="vrS" ${r.skonto ? "checked" : ""}><span>Skonto werten (Wertungssumme nach Skonto)</span></label>
    <label class="switch"><input type="checkbox" id="vrV" ${r.vob ? "checked" : ""}><span>Zeile „Rang streng nach VOB/A“ einblenden (fehlende Preise = Ausschluss)</span></label>
    <label class="switch"><input type="checkbox" id="vrD"><span>Auch als Vorgabe für neue LVs speichern</span></label>
    <div class="dialog-foot"><span class="spacer"></span><button type="button" class="btn btn-ghost" data-close>Abbrechen</button><button type="submit" class="btn btn-primary">Speichern</button></div></form>`);
  $("vrB").value = r.bedingung; $("vrE").value = r.eventual; $("vrM").value = r.mittel;
  d.onclick = e => { if (e.target.closest("[data-close]")) d.close(); };
  d.onsubmit = async e => {
    e.preventDefault();
    const nr = { bedingung: $("vrB").value, eventual: $("vrE").value, low: parseDe($("vrL").value) || 60, high: parseDe($("vrH").value) || 140, mittel: $("vrM").value, skonto: $("vrS").checked, vob: $("vrV").checked };
    d.close();
    if ($("vrD").checked) { settings.vgRules = nr; grist.widgetApi.setOptions(settings).catch(() => {}); }
    await apply([["UpdateRecord", T.lvs, l.id, { Wertungsregeln: JSON.stringify(nr) }]]);
    vgRender();
  };
  d.showModal();
}

// ------------------------------------------------------
// Angebot einlesen: Bieter-Excel, fremde Excel / CSV
// ------------------------------------------------------
// .xlsx lesen (ZIP + XML), ohne Fremdbibliothek. Entpacken mit DecompressionStream.
async function vgUnzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf);
  let eocd = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("Keine gültige .xlsx-Datei.");
  const n = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const files = {}, dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true);
    const nlen = v.getUint16(p + 28, true), xlen = v.getUint16(p + 30, true), clen = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    files[name] = { method, csize, off };
    p += 46 + nlen + xlen + clen;
  }
  const read = async name => {
    const f = files[name]; if (!f) return null;
    const start = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true);
    const data = u8.subarray(start, start + f.csize);
    if (f.method === 0) return dec.decode(data);
    if (typeof DecompressionStream === "undefined") throw new Error("Dieser Browser kann .xlsx nicht entpacken. Bitte als CSV speichern.");
    const s = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return await new Response(s).text();
  };
  return { files, read };
}
async function vgReadXlsx(buf) {
  const z = await vgUnzip(buf);
  const xml = t => new DOMParser().parseFromString(t || "<x/>", "application/xml");
  const byTag = (d, tag) => [...d.getElementsByTagName(tag)];
  const wb = xml(await z.read("xl/workbook.xml"));
  const rels = xml(await z.read("xl/_rels/workbook.xml.rels"));
  const relMap = {};
  byTag(rels, "Relationship").forEach(r => { relMap[r.getAttribute("Id")] = r.getAttribute("Target"); });
  const ssDoc = xml(await z.read("xl/sharedStrings.xml"));
  const ss = byTag(ssDoc, "si").map(si => byTag(si, "t").map(t => t.textContent).join(""));
  const sheets = [];
  for (const s of byTag(wb, "sheet")) {
    const rid = s.getAttribute("r:id") || s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
    let target = relMap[rid] || ""; target = target.startsWith("/") ? target.slice(1) : "xl/" + target.replace(/^\.\//, "");
    const d = xml(await z.read(target));
    const grid = [];
    for (const row of byTag(d, "row")) {
      const r = Number(row.getAttribute("r")) - 1;
      const cells = grid[r] = [];
      let ci = 0;
      for (const c of byTag(row, "c")) {
        const ref = c.getAttribute("r");
        if (ref) { const L = ref.match(/^[A-Z]+/)[0]; ci = [...L].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1; }
        const t = c.getAttribute("t"), vEl = byTag(c, "v")[0];
        let val = vEl ? vEl.textContent : null;
        if (t === "s") val = ss[Number(val)] ?? "";
        else if (t === "inlineStr") val = byTag(c, "t").map(x => x.textContent).join("");
        else if (t === "str" || t === "e") val = val ?? "";
        else if (t === "b") val = val === "1";
        else if (val != null && val !== "") val = Number(val);
        cells[ci++] = val;
      }
    }
    for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = [];
    sheets.push({ name: s.getAttribute("name"), hidden: !!s.getAttribute("state") && s.getAttribute("state") !== "visible", rows: grid });
  }
  return sheets;
}
function vgReadCsv(text) {
  text = text.replace(/^﻿/, "");
  const first = text.split(/\r?\n/, 1)[0] || "";
  const delim = [";", "\t", ","].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const out = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); out.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); out.push(row); }
  return [{ name: "CSV", hidden: false, rows: out }];
}
const vgColL = i => i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + i % 26);

// Kopfzeile und Spalten erraten
function vgGuess(rows) {
  const test = { oz: /^(oz|pos(\.|ition)?(\s*nr\.?)?|ordnungszahl|nr\.?)$/i, ep: /^(ep|e\.?p\.?|einheitspreis|preis\s*\/?\s*einheit)/i, gb: /^(gb|gp|g\.?p\.?|gesamt|gesamtbetrag|gesamtpreis)/i, kt: /^(kurztext|text|bezeichnung|leistung|beschreibung)/i, menge: /^(menge|mng)/i, me: /^(me|einheit|eh)$/i };
  for (let r = 0; r < Math.min(rows.length, 40); r++) {
    const cells = (rows[r] || []).map(v => String(v ?? "").trim().replace(/\s*(in\s*)?€\s*$/i, "").trim());
    const map = {};
    for (const [k, re] of Object.entries(test)) { const i = cells.findIndex(c => re.test(c)); if (i >= 0) map[k] = i; }
    if (map.oz != null && map.ep != null) return { head: r, ...map };
  }
  return { head: 0, oz: 0, ep: null };
}

let vgImp = null;
function vgImportOpen(bidId = null) {
  const l = vgLv(); if (!l) return;
  if (!vgReady()) return vgSetup();
  const bids = vgBidsOf(l.id).filter(b => b.Status !== "kein Angebot");
  if (!bids.length) { toast("Erst einen Bieter hinzufügen."); return vgBidderOpen(); }
  const b = bids.find(x => x.id === bidId) || bids[0];
  vgImp = { step: 1, src: "bieter", bidId: b.id, eingang: b.Eingang || Math.round(Date.now() / 1000), summe: b.Summe_lt_Bieter ?? null, file: null, sheets: null, kind: null, sheet: 0, map: null, res: null };
  vgImportDraw();
  $("vgImpDialog").showModal();
}
function vgImportDraw() {
  const l = vgLv(), I = vgImp;
  const bids = vgBidsOf(l.id).filter(b => b.Status !== "kein Angebot");
  const b = vgBidById(I.bidId);
  const card = (k, t, s, dis) => `<button type="button" class="vg-src ${I.src === k ? "on" : ""}" data-src="${k}" ${dis ? "disabled" : ""}><b>${t}</b><span>${s}</span></button>`;
  const steps = ["Datei und Bieter", "Zuordnung und Prüfung", "Übernehmen"].map((s, i) => `<span class="${I.step === i + 1 ? "on" : I.step > i + 1 ? "done" : ""}">${i + 1} · ${s}</span>`).join("");
  let body = `<div class="vg-srcs">
      ${card("bieter", "Bieter-Excel dieser App", "erkannt an der Kennung im versteckten Blatt, Zuordnung sicher")}
      ${card("fremd", "Fremde Excel / CSV", "Spalten einmal zuordnen (OZ, EP, ggf. GB), wird je Firma gemerkt")}
      ${card("gaeb", "GAEB X84 / D84", "folgt in der nächsten Ausbaustufe", true)}
      ${card("hand", "Von Hand", "Papierangebot: EP direkt in der Bieterspalte eintippen")}
      ${card("pdf", "PDF", "später: Preise aus dem Angebots-PDF vorschlagen lassen", true)}
    </div>`;
  if (I.src !== "hand") body += `<div class="vg-frm">
      <span class="k">Datei</span><label class="vg-filebox">${VG_ICON.grid}<span>${I.file ? esc(I.file.name) : "Datei wählen (.xlsx oder .csv) …"}</span><input type="file" id="vgImpFile" accept=".xlsx,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden></label>
      <span class="k">Bieter</span><select id="vgImpBid">${bids.map(x => `<option value="${x.id}" ${x.id === I.bidId ? "selected" : ""}>${esc(x.Kuerzel || "")} · ${esc(vgFirmName(x))}</option>`).join("")}</select>
      <span class="k">Eingang</span><input type="datetime-local" id="vgImpEin" value="${vgLocalInput(I.eingang)}">
      <span class="k">Summe lt. Angebotsschreiben</span><input type="text" id="vgImpSum" class="num" inputmode="decimal" value="${I.summe != null ? fmtMoney(I.summe) : ""}" placeholder="netto, für die Prüfung">
    </div>`;
  else body += `<p class="muted">Der Preisspiegel öffnet sich mit einer Eingabespalte für den gewählten Bieter. Tab springt zur nächsten Position, „enthalten“ und „0“ sind gültige Angaben.</p>
    <div class="vg-frm"><span class="k">Bieter</span><select id="vgImpBid">${bids.map(x => `<option value="${x.id}" ${x.id === I.bidId ? "selected" : ""}>${esc(x.Kuerzel || "")} · ${esc(vgFirmName(x))}</option>`).join("")}</select></div>`;
  if (I.sheets && I.src !== "hand") body += vgImportMapHtml() + vgImportCheckHtml();
  const nOk = I.res ? I.res.rows.filter(r => r.pos).length : 0;
  const foot = I.step === 3
    ? `<span class="muted">${esc(I.doneText || "")}</span><span class="spacer"></span><button type="button" class="btn btn-ghost" data-imp="close">Schließen</button><button type="button" class="btn btn-primary" data-imp="toSpiegel">Zum Preisspiegel</button>`
    : I.src === "hand" ? `<span class="spacer"></span><button type="button" class="btn btn-ghost" data-imp="close">Abbrechen</button><button type="button" class="btn btn-primary" data-imp="hand">Preise eintippen</button>`
    : `<span class="muted">${b && C_hasPrices(b) ? `Vorhandene Preise von Bieter ${esc(b.Kuerzel)} werden ersetzt (der alte Stand bleibt im Verlauf).` : ""}</span><span class="spacer"></span><button type="button" class="btn btn-ghost" data-imp="close">Abbrechen</button><button type="button" class="btn btn-primary" data-imp="take" ${nOk ? "" : "disabled"}>${nOk ? nOk + " Preise übernehmen" : "Preise übernehmen"}</button>`;
  const d = vgDialog("vgImpDialog", `<div class="vg-imp">
    <div class="vg-imp-h"><h2>Angebot einlesen</h2><div class="muted">LV ${esc(lvNr(l))} ${esc(lvName(l) || "")} · Positionen werden über die OZ zugeordnet</div><div class="vg-steps">${steps}</div></div>
    <div class="vg-imp-b">${I.step === 3 ? `<div class="vg-done">${I.doneHtml || ""}</div>` : body}</div>
    <div class="dialog-foot vg-imp-f">${foot}</div></div>`, "vg-imp-dialog");
  if (!d.dataset.bound) {
    d.dataset.bound = "1";
    d.addEventListener("click", e => {
      const s = e.target.closest("[data-src]");
      if (s && !s.disabled) { vgImp.src = s.dataset.src; if (vgImp.file && vgImp.sheets) vgImportAnalyse(); vgImportDraw(); return; }
      const a = e.target.closest("[data-imp]"); if (!a) return;
      if (a.dataset.imp === "close") d.close();
      if (a.dataset.imp === "take") vgImportTake();
      if (a.dataset.imp === "hand") { d.close(); vgHand = vgImp.bidId; vgMode = "spiegel"; vgRender(); $("vergabeView").querySelector("[data-hand]")?.focus(); }
      if (a.dataset.imp === "toSpiegel") { d.close(); vgMode = "spiegel"; vgRender(); }
      if (a.dataset.imp === "jump") { d.close(); vgMode = "spiegel"; vgPos = Number(a.dataset.pos); vgCell = vgImp.bidId; vgRender(); }
    });
    d.addEventListener("change", async e => {
      const t = e.target;
      if (t.id === "vgImpFile" && t.files[0]) return vgImportFile(t.files[0]);
      if (t.id === "vgImpBid") { vgImp.bidId = Number(t.value); const b = vgBidById(vgImp.bidId); if (b?.Eingang) vgImp.eingang = b.Eingang; if (b?.Summe_lt_Bieter != null) vgImp.summe = b.Summe_lt_Bieter; if (vgImp.sheets) { vgImportPreset(); vgImportAnalyse(); } return vgImportDraw(); }
      if (t.id === "vgImpEin") { vgImp.eingang = vgFromLocal(t.value); return; }
      if (t.id === "vgImpSum") { vgImp.summe = t.value.trim() ? parseDe(t.value) : null; if (vgImp.sheets) vgImportAnalyse(); return vgImportDraw(); }
      if (t.dataset.map) { const k = t.dataset.map; vgImp.map[k] = k === "head" ? Math.max(0, Number(t.value) - 1) : (t.value === "" ? null : Number(t.value)); vgImportAnalyse(); return vgImportDraw(); }
      if (t.id === "vgImpSheet") { vgImp.sheet = Number(t.value); vgImp.map = vgGuess(vgImp.sheets[vgImp.sheet].rows); vgImportAnalyse(); return vgImportDraw(); }
    });
  }
}
const C_hasPrices = b => vgdb.prices.some(p => refId(p.Angebot) === b.id && (p.EP != null || isActive(p.Enthalten)));

async function vgImportFile(file) {
  const I = vgImp;
  try {
    const buf = await file.arrayBuffer();
    const isZip = new Uint8Array(buf.slice(0, 2)).join() === "80,75";
    if (!isZip && /\.xls$/i.test(file.name)) throw new Error("Alte .xls-Dateien bitte in Excel oder Calc als .xlsx speichern.");
    I.sheets = isZip ? await vgReadXlsx(buf) : vgReadCsv(new TextDecoder(/�/.test(new TextDecoder().decode(buf.slice(0, 4000))) ? "windows-1252" : "utf-8").decode(buf));
    I.file = file;
    I.csv = !isZip;
  } catch (e) { console.error(e); toast("Datei nicht lesbar: " + (e.message || e)); return; }
  const kenn = I.sheets.find(s => s.name === "_lv" && String(s.rows[0]?.[0]) === "grist-ava");
  I.kenn = kenn || null;
  I.src = kenn ? "bieter" : (I.src === "bieter" && !kenn ? "fremd" : I.src);
  I.sheet = Math.max(0, I.sheets.findIndex(s => !s.hidden));
  vgImportPreset();
  I.step = 2;
  vgImportAnalyse();
  vgImportDraw();
}
// Zuordnung: Bieter-Excel fest, sonst gemerkte Zuordnung der Firma oder geraten
function vgImportPreset() {
  const I = vgImp, rowsS = I.sheets[I.sheet]?.rows || [];
  if (I.kenn) { const g = vgGuess(rowsS); I.map = { head: g.head, oz: 0, kt: 1, menge: 3, me: 4, ep: 5, gb: 6 }; return; }
  const firm = vgFirm(refId(vgBidById(I.bidId)?.Firma));
  const saved = vgJson(firm?.Excel_Zuordnung, null);
  I.map = saved && saved.ep != null ? { ...saved } : vgGuess(rowsS);
  if (saved?.sheet && I.sheets.findIndex(s => s.name === saved.sheet) >= 0) I.sheet = I.sheets.findIndex(s => s.name === saved.sheet);
  I.saved = !!saved;
}

function vgImportAnalyse() {
  const I = vgImp, l = vgLv(), sh = I.sheets[I.sheet], M = I.map;
  const C = vgCompute(l);
  const byOz = new Map(C.pos.map(x => [vgOzKey(x.p.Positionsnummer), x]));
  const res = { rows: [], extra: [], changed: [], calc: [], fehlt: [], enth: 0, ev: [], dup: [], flags: [], kenn: null };
  if (M.ep == null || M.oz == null) { I.res = res; return; }
  const seen = new Set();
  const idByRow = new Map();
  if (I.kenn) {
    const k = I.kenn.rows;
    res.kenn = { lv: Number(k[0][2]), nr: k[0][3], stand: k[0][5] };
    for (const r of k.slice(2)) if (r && r[0] != null) idByRow.set(Number(r[0]) - 1, { oz: r[1], id: Number(r[2]) });
  }
  sh.rows.forEach((row, ri) => {
    if (ri <= M.head || !row) return;
    const ozRaw = row[M.oz];
    const oz = String(ozRaw ?? "").trim();
    if (!oz || !/\d/.test(oz) || !/^[\d\s.,A-Za-z]+$/.test(oz) || oz.length > 24) return;
    let x = byOz.get(vgOzKey(oz));
    const kid = idByRow.get(ri);
    if (kid && kid.id && C.pos.some(z => z.p.id === kid.id)) x = C.pos.find(z => z.p.id === kid.id);
    const pr = vgCellPrice(row[M.ep]);
    const gb = M.gb != null ? vgCellPrice(row[M.gb]).ep : null;
    const rec = { oz, x, pos: x?.p.id ?? null, ep: pr.ep, enthalten: !!pr.enthalten, raw: pr.raw, gb, kt: M.kt != null ? row[M.kt] : null, menge: M.menge != null ? row[M.menge] : null, me: M.me != null ? row[M.me] : null };
    if (!x) {
      // Nur echte Positionszeilen melden (Titel haben meist keinen Preis und keine Menge)
      if (rec.ep != null || (M.menge != null && rec.menge != null && rec.menge !== "")) res.extra.push(oz);
      return;
    }
    if (seen.has(x.p.id)) { res.dup.push(oz); return; }
    seen.add(x.p.id);
    res.rows.push(rec);
    const diffs = [];
    if (rec.kt != null && String(rec.kt).trim() && String(rec.kt).trim() !== String(x.p.Kurztext || "").trim()) diffs.push("Kurztext");
    if (rec.menge != null && rec.menge !== "" && Math.abs((typeof rec.menge === "number" ? rec.menge : parseDe(rec.menge)) - x.menge) > 0.0005) diffs.push("Menge");
    if (rec.me != null && String(rec.me).trim() && String(rec.me).trim().toLowerCase() !== String(x.p.Einheit || "").trim().toLowerCase()) diffs.push("Einheit");
    if (diffs.length) res.changed.push({ oz, diffs });
    if (rec.ep == null && x.k !== "alternativ") res.fehlt.push(oz);
    if (rec.enthalten) res.enth++;
    if (rec.ep != null && !rec.enthalten && rec.gb != null && x.k === "normal" && Math.abs(rec.gb - round2(rec.ep * x.menge)) > 0.011) res.calc.push({ oz, gb: rec.gb, calc: round2(rec.ep * x.menge) });
    if (x.k !== "normal" && rec.ep != null) res.ev.push(oz);
    // auffällig gegenüber den anderen gewerteten Bietern
    if (rec.ep != null && !rec.enthalten) {
      const others = C.active.filter(b => b.id !== I.bidId).map(b => C.cells.get(x.p.id).get(b.id)).filter(c => c.state === "ok").map(c => c.ep);
      const om = vgMid(others, C.rules.mittel);
      if (om > 0) { const ratio = rec.ep / om; if (ratio < C.rules.low / 100 || ratio > C.rules.high / 100) res.flags.push({ oz, pos: x.p.id, ep: rec.ep, om, dev: (ratio - 1) * 100, unit: x.p.Einheit || "" }); }
    }
  });
  res.missingPos = C.pos.filter(x => !seen.has(x.p.id) && x.k !== "alternativ").map(x => x.p.Positionsnummer);
  res.sum = round2(res.rows.filter(r => r.x.counted && r.ep != null).reduce((s, r) => s + round2(r.ep * r.x.menge), 0));
  res.total = C.pos.length;
  I.res = res;
}

function vgImportMapHtml() {
  const I = vgImp, sh = I.sheets[I.sheet], M = I.map;
  if (I.kenn) return "";
  const width = Math.min(30, Math.max(...sh.rows.slice(0, 60).map(r => r?.length || 0), 1));
  const head = sh.rows[M.head] || [];
  const opt = (k, req) => `<select data-map="${k}">${req ? "" : `<option value="">–</option>`}${Array.from({ length: width }, (_, i) => `<option value="${i}" ${M[k] === i ? "selected" : ""}>${vgColL(i)}${head[i] != null && head[i] !== "" ? " · " + esc(String(head[i]).slice(0, 18)) : ""}</option>`).join("")}</select>`;
  return `<div class="vg-map">
    <div class="vg-map-h"><b>Spalten zuordnen</b> <span class="muted">${I.saved ? "gemerkte Zuordnung dieser Firma" : "aus der Kopfzeile erraten, bitte prüfen"}</span></div>
    <div class="vg-map-g">
      ${I.sheets.length > 1 ? `<label><span>Blatt</span><select id="vgImpSheet">${I.sheets.map((s, i) => `<option value="${i}" ${i === I.sheet ? "selected" : ""}>${esc(s.name)}${s.hidden ? " (versteckt)" : ""}</option>`).join("")}</select></label>` : ""}
      <label><span>Kopfzeile</span><input type="number" min="1" data-map="head" value="${M.head + 1}"></label>
      <label><span>OZ *</span>${opt("oz", true)}</label>
      <label><span>EP *</span>${opt("ep", false)}</label>
      <label><span>GB</span>${opt("gb")}</label>
      <label><span>Kurztext</span>${opt("kt")}</label>
      <label><span>Menge</span>${opt("menge")}</label>
      <label><span>Einheit</span>${opt("me")}</label>
    </div></div>`;
}

function vgImportCheckHtml() {
  const I = vgImp, R = I.res, l = vgLv();
  if (!R) return "";
  const ck = (ok, t, s, extra = "") => `<div class="vg-prow"><span class="${ok === true ? "ok-i" : ok === false ? "wa-i" : "na-i"}">${ok === true ? "✓" : ok === false ? "!" : "–"}</span><div>${t}${s ? `<div class="s">${s}</div>` : ""}</div>${extra}</div>`;
  const list = a => a.slice(0, 6).map(esc).join(", ") + (a.length > 6 ? ` … (+${a.length - 6})` : "");
  let h = "";
  if (I.kenn) {
    const okLv = R.kenn.lv === l.id;
    h += ck(okLv && !R.missingPos.length && !R.extra.length, okLv ? "LV-Kennung passt" : "Datei gehört zu einem anderen LV", `LV ${esc(R.kenn.nr || "")} · Stand ${esc(R.kenn.stand ? new Date(R.kenn.stand).toLocaleDateString("de-DE") : "?")}${R.missingPos.length ? ` · fehlen in der Datei: ${list(R.missingPos)}` : ""}${R.extra.length ? ` · neu in der Datei: ${list(R.extra)}` : ""}${!R.missingPos.length && !R.extra.length ? " · keine Positionen fehlen oder sind neu" : ""}`);
  } else {
    h += ck(!R.missingPos.length && !R.extra.length ? true : false, `${R.rows.length} von ${R.total} Positionen über die OZ zugeordnet`, `${R.missingPos.length ? `nicht in der Datei: ${list(R.missingPos)}` : ""}${R.extra.length ? `${R.missingPos.length ? " · " : ""}unbekannte OZ: ${list(R.extra)}` : ""}` || "alle Positionen gefunden");
  }
  if (R.dup.length) h += ck(false, "OZ doppelt in der Datei", list(R.dup) + " (erste Zeile zählt)");
  h += ck(R.changed.length ? false : (I.map.kt != null || I.map.menge != null ? true : null), R.changed.length ? "Texte, Mengen oder Einheiten geändert" : "Kurztexte, Mengen und Einheiten unverändert",
    R.changed.length ? R.changed.slice(0, 5).map(c => `${esc(c.oz)}: ${c.diffs.join(", ")}`).join(" · ") + (R.changed.length > 5 ? " …" : "") : (I.map.kt != null || I.map.menge != null ? "verglichen mit dem LV" : "Datei ohne Text- und Mengenspalten"));
  h += ck(R.calc.length ? false : (I.map.gb != null ? true : null), R.calc.length ? `${R.calc.length} Rechenfehler: GB lt. Bieter ≠ Menge × EP` : "Rechnerisch richtig", R.calc.length ? R.calc.slice(0, 3).map(c => `${esc(c.oz)}: ${fmtMoney(c.gb)} statt ${fmtMoney(c.calc)}`).join(" · ") + " · gewertet wird mit dem EP" : (I.map.gb != null ? "GB = Menge × EP" : "keine GB-Spalte"), R.calc.length ? `<span class="opt">EP gilt</span>` : "");
  h += ck(!R.fehlt.length, R.fehlt.length ? `${R.fehlt.length === 1 ? "1 Preis fehlt" : R.fehlt.length + " Preise fehlen"}` : "Alle Preise vorhanden", (R.fehlt.length ? list(R.fehlt) : "") + (R.enth ? `${R.fehlt.length ? " · " : ""}${R.enth} × „enthalten“` : ""));
  const raw = R.rows.filter(r => r.raw).map(r => r.oz);
  if (raw.length) h += ck(false, "Kein lesbarer Preis", list(raw) + " (wird als „Preis fehlt“ übernommen)");
  if (I.summe != null) { const d = round2(R.sum - I.summe); h += ck(Math.abs(d) < 0.011, Math.abs(d) < 0.011 ? "Summe stimmt mit Angebotsschreiben überein" : "Summe weicht vom Angebotsschreiben ab", `${fmtMoney(R.sum)} € aus EP × Menge${Math.abs(d) >= 0.011 ? ` · Angebotsschreiben ${fmtMoney(I.summe)} € · Differenz ${vgMoneyS(d)} €` : ""}`); }
  else h += ck(null, `Summe aus EP × Menge: ${fmtMoney(R.sum)} €`, "Summe lt. Angebotsschreiben oben eintragen, dann wird verglichen");
  R.flags.slice(0, 4).forEach(f => { h += ck(false, `Auffällig ${f.dev < 0 ? "niedriger" : "hoher"} EP: ${esc(f.oz)}`, `${fmtMoney(f.ep)} €/${esc(f.unit)}, Mittel der anderen ${fmtMoney(f.om)} €/${esc(f.unit)} (${vgPct(f.dev)})`, `<a href="#" class="opt" data-imp="jump" data-pos="${f.pos}">im Preisspiegel prüfen</a>`); });
  if (R.ev.length) h += ck(true, `Eventual-/Bedarfsposition${R.ev.length > 1 ? "en" : ""} ${list(R.ev)} mit EP`, "nur EP, geht nicht in die Summe");
  const prev = R.rows.slice(0, 10).map(r => `<tr class="${R.flags.some(f => f.oz === r.oz) ? "fl" : ""}"><td class="oz">${esc(r.x.p.Positionsnummer)}</td><td class="l">${esc(String(r.x.p.Kurztext || "").slice(0, 34))}${r.x.k !== "normal" ? ` <span class="ev">${TYPE_LABEL[r.x.k]}</span>` : ""}</td><td>${fmtQty(r.x.menge).replace(/,?0+$/, "")} ${esc(r.x.p.Einheit || "")}</td><td class="ep">${r.enthalten ? "enthalten" : r.ep != null ? fmtMoney(r.ep) : `<span class="miss-t">fehlt</span>`}</td><td>${r.x.k !== "normal" ? `<span class="muted">nur EP</span>` : r.ep != null ? fmtMoney(round2(r.ep * r.x.menge)) : ""}</td></tr>`).join("");
  return `<div class="vg-two-col">
    <div class="vg-box"><div class="bh">Prüfung beim Einlesen<span class="x">${R.rows.length} von ${R.total} Positionen zugeordnet</span></div><div class="bb">${h}</div></div>
    <div class="vg-box"><div class="bh">Vorschau<span class="x">erste Positionen</span></div><div class="bb"><table class="vg-mini"><thead><tr><th class="l">OZ</th><th class="l">Kurztext</th><th>Menge</th><th>EP</th><th>GB</th></tr></thead><tbody>${prev}</tbody></table>${R.rows.length > 10 ? `<div class="muted mono">… ${R.rows.length - 10} weitere</div>` : ""}</div></div>
  </div>`;
}

async function vgImportTake() {
  const I = vgImp, R = I.res, b = vgBidById(I.bidId);
  if (!R || !b) return;
  const acts = [];
  const take = new Map(R.rows.filter(r => r.pos).map(r => [r.pos, r]));
  const C = vgCompute();
  // alter Stand in den Verlauf
  const old = vgdb.prices.filter(p => refId(p.Angebot) === b.id && (p.EP != null || isActive(p.Enthalten)));
  const verlauf = vgJson(b.Verlauf, []);
  if (old.length) {
    const r = C.res.get(b.id);
    verlauf.push({ d: new Date().toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" }), q: b.Quelle || "", n: old.length, s: r ? r.sum : 0, p: Object.fromEntries(old.map(p => [refId(p.Position), isActive(p.Enthalten) ? "enthalten" : p.EP])) });
    while (verlauf.length > 5) verlauf.shift();
  }
  const addRows = [], upd = { ids: [], EP: [], GB_lt_Bieter: [], Enthalten: [] };
  for (const x of C.pos) {
    const r = take.get(x.p.id), rec = vgdb.idx.get(b.id + ":" + x.p.id);
    const vals = r ? { EP: r.ep, GB_lt_Bieter: r.gb, Enthalten: r.enthalten } : { EP: null, GB_lt_Bieter: null, Enthalten: false };
    if (rec) { upd.ids.push(rec.id); upd.EP.push(vals.EP); upd.GB_lt_Bieter.push(vals.GB_lt_Bieter); upd.Enthalten.push(vals.Enthalten); }
    else if (r) addRows.push({ Angebot: b.id, Position: x.p.id, ...vals });
  }
  if (upd.ids.length) acts.push(["BulkUpdateRecord", VG.preise, upd.ids, { EP: upd.EP, GB_lt_Bieter: upd.GB_lt_Bieter, Enthalten: upd.Enthalten }]);
  if (addRows.length) acts.push(["BulkAddRecord", VG.preise, addRows.map(() => null), Object.fromEntries(Object.keys(addRows[0]).map(k => [k, addRows.map(r => r[k])]))]);
  const pr = vgJson(b.Pruefung);
  pr.texte = !R.changed.length && (I.map.kt != null || I.map.menge != null) ? true : R.changed.length ? false : undefined;
  if (pr.texte === undefined) delete pr.texte;
  pr.eingelesen = new Date().toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });
  if (I.kenn) pr.kennung = R.kenn.lv === vgLv().id;
  const fields = { Quelle: I.kenn ? "Bieter-Excel" : I.csv ? "CSV" : "Excel", Datei: I.file?.name || "", Eingang: I.eingang || b.Eingang || Math.round(Date.now() / 1000), Pruefung: JSON.stringify(pr), Verlauf: verlauf.length ? JSON.stringify(verlauf) : (b.Verlauf || "") };
  if (I.summe != null) fields.Summe_lt_Bieter = I.summe;
  if ((b.Status || "angefragt") === "angefragt") fields.Status = "abgegeben";
  acts.push(["UpdateRecord", VG.angebote, b.id, fields]);
  // Zuordnung je Firma merken (fremde Excel / CSV)
  if (!I.kenn && refId(b.Firma)) acts.push(["UpdateRecord", VG.firmen, refId(b.Firma), { Excel_Zuordnung: JSON.stringify({ ...I.map, sheet: I.sheets[I.sheet]?.name || "" }) }]);
  try { await apply(acts); } catch (e) { return; }
  const n = R.rows.filter(r => r.pos).length;
  I.step = 3;
  I.doneText = "";
  I.doneHtml = `<div class="ok-big">✓</div><h3>${n} Preise von Bieter ${esc(b.Kuerzel)} · ${esc(vgFirmName(b))} übernommen</h3>
    <p class="muted">Summe aus EP × Menge ${fmtMoney(R.sum)} € netto${R.fehlt.length ? ` · ${R.fehlt.length} ${R.fehlt.length === 1 ? "Preis fehlt" : "Preise fehlen"}` : ""}${R.calc.length ? ` · ${R.calc.length} Rechenfehler` : ""}${R.flags.length ? ` · ${R.flags.length} auffällige Preise` : ""}. Die Hinweise stehen jetzt am Angebot und im Preisspiegel.${old.length ? " Der vorherige Stand liegt im Verlauf." : ""}${!I.kenn ? " Die Spaltenzuordnung ist für diese Firma gemerkt." : ""}</p>`;
  vgBid = b.id;
  vgRender();
  vgImportDraw();
}

// ------------------------------------------------------
// Druck: Preisspiegel (A4 quer)
// ------------------------------------------------------
function vgPrintOpen() {
  const d = vgDialog("vgPrintDialog", `<form method="dialog"><h2>Preisspiegel drucken</h2>
    <div class="vg-prt">
      <label class="switch"><input type="radio" name="vpP" value="ep" checked><span>EP</span></label>
      <label class="switch"><input type="radio" name="vpP" value="epgp"><span>EP und GP</span></label>
      <label class="switch"><input type="radio" name="vpP" value="titel"><span>nur Titelsummen</span></label>
      <label class="switch"><input type="checkbox" id="vpKa" checked><span>Kostenansatz zeigen</span></label>
      <label class="switch"><input type="checkbox" id="vpAn"><span>Bieter anonymisiert (A, B, C) für die Weitergabe</span></label>
      <label class="switch"><input type="checkbox" id="vpWt" checked><span>Wertung anhängen</span></label>
    </div>
    <div class="dialog-foot"><span class="spacer"></span><button type="button" class="btn btn-ghost" data-close>Abbrechen</button><button type="submit" class="btn btn-primary">Drucken</button></div></form>`);
  d.onclick = e => { if (e.target.closest("[data-close]")) d.close(); };
  d.onsubmit = e => {
    e.preventDefault();
    const o = { mode: d.querySelector("input[name=vpP]:checked").value, ka: $("vpKa").checked, anon: $("vpAn").checked, wt: $("vpWt").checked };
    d.close();
    const w = window.open("", "_blank");
    if (!w) return toast("Bitte Pop-ups für dieses Widget erlauben.");
    w.document.open(); w.document.write(vgPrintHtml(o)); w.document.close();
  };
  d.showModal();
}
function vgPrintHtml(o) {
  const C = vgCompute(), l = C.l, pr = project();
  const cols = C.ranked;
  const name = r => o.anon ? `Bieter ${r.b.Kuerzel}` : vgFirmName(r.b);
  const ka = o.ka;
  const sub = t => { const out = [t.id]; for (const c of childrenOf(t.id)) out.push(...sub(c)); return out; };
  let rowsHtml = "";
  for (const t of C.nodes) {
    const ids = new Set(sub(t));
    const xs = C.pos.filter(x => ids.has(x.t.id) && x.counted);
    if (o.mode === "titel" && level(t) > 1) continue;
    const s = b => round2(xs.reduce((a, x) => a + (C.cells.get(x.p.id).get(b.id).gp || 0), 0));
    rowsHtml += `<tr class="t"><td>${esc(nodeOz(t))}</td><td colspan="2">${esc(nodeName(t))}</td>${ka ? `<td class="n">${fmtMoney(xs.reduce((a, x) => a + round2(x.ka * x.menge), 0))}</td>` : ""}${cols.map(r => `<td class="n">${fmtMoney(s(r.b))}</td>`).join("")}</tr>`;
    if (o.mode === "titel") continue;
    for (const x of C.pos.filter(z => z.t.id === t.id)) {
      const m = C.cells.get(x.p.id);
      const cell = r => { const c = m.get(r.b.id); const v = c.state === "fehlt" ? "fehlt" : c.state === "enthalten" ? "enth." : fmtMoney(c.ep) + (o.mode === "epgp" ? `<br><small>${fmtMoney(c.gp)}</small>` : ""); return `<td class="n ${c.min ? "min" : ""}">${c.flag ? "! " : ""}${v}</td>`; };
      rowsHtml += `<tr><td class="oz">${esc(x.p.Positionsnummer)}</td><td>${esc(x.p.Kurztext || "")}${x.k !== "normal" ? ` <i>(${TYPE_LABEL[x.k]})</i>` : ""}</td><td class="n">${fmtQty(x.menge).replace(/,?0+$/, "")} ${esc(x.p.Einheit || "")}</td>${ka ? `<td class="n ka">${fmtMoney(x.ka)}${o.mode === "epgp" ? `<br><small>${fmtMoney(round2(x.ka * x.menge))}</small>` : ""}</td>` : ""}${cols.map(cell).join("")}</tr>`;
    }
  }
  rowsHtml += `<tr class="s"><td></td><td colspan="2">Summe netto (nach Prüfung)</td>${ka ? `<td class="n">${fmtMoney(C.kaSum)}</td>` : ""}${cols.map(r => `<td class="n">${fmtMoney(r.sum)}${r.missing.length ? "*" : ""}</td>`).join("")}</tr>`;
  let wt = "";
  if (o.wt) {
    const wr = (lbl, fn, cls = "") => `<tr class="${cls}"><td colspan="3">${lbl}</td>${ka ? "<td></td>" : ""}${cols.map(r => `<td class="n">${fn(r)}</td>`).join("")}</tr>`;
    wt = wr("Nachlass (gewertet)", r => r.nlOn ? vgMoneyS(-r.nlOn) : "–") + (C.rules.skonto ? wr("Skonto", r => r.skonto ? vgMoneyS(-r.skonto) : "–") : "")
      + wr("Wertungssumme netto", r => fmtMoney(r.netto), "s") + wr(`zzgl. ${String(settings.mwst).replace(".", ",")} % MwSt.`, r => fmtMoney(r.mwst))
      + wr("Wertungssumme brutto", r => fmtMoney(r.brutto), "s") + wr("Rang", r => r.rank, "s") + (ka ? wr("Abweichung zum Kostenansatz", r => r.kaDev != null ? vgPct(r.kaDev) : "") : "");
  }
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Preisspiegel LV ${esc(lvNr(l))}</title><style>
    @page { size: A4 landscape; margin: 12mm 10mm 14mm; }
    body { font: 8.5pt/1.3 Arial, sans-serif; color: #111; margin: 0; }
    h1 { font-size: 13pt; margin: 0 0 2mm; } .meta { color: #555; margin-bottom: 4mm; }
    table { width: 100%; border-collapse: collapse; } th, td { padding: 1.2mm 1.5mm; border-bottom: .2mm solid #ccc; vertical-align: top; }
    th { text-align: right; font-weight: bold; border-bottom: .4mm solid #111; } th.l { text-align: left; }
    thead { display: table-header-group; } tr { page-break-inside: avoid; }
    .n { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; } .oz { font-family: monospace; white-space: nowrap; }
    tr.t td { font-weight: bold; background: #f3f3f3; } tr.s td { font-weight: bold; border-top: .4mm solid #111; }
    td.min { background: #e6e6e6; } td.ka { color: #666; } small { color: #666; }
    .foot { margin-top: 4mm; color: #555; font-size: 7.5pt; }
  </style></head><body>
    <h1>Preisspiegel · LV ${esc(lvNr(l))} ${esc(lvName(l) || "")}</h1>
    <div class="meta">${esc(pr?.Projektnummer || "")} ${esc(pr?.Projektname || "")}${pr?.Bauherr ? " · Bauherr: " + esc(pr.Bauherr) : ""} · Stand ${new Date().toLocaleDateString("de-DE")}${settings.planer ? " · " + esc(settings.planer) : ""}</div>
    <table><thead><tr><th class="l">OZ</th><th class="l">Kurztext</th><th>Menge</th>${ka ? "<th>Kostenansatz</th>" : ""}${cols.map(r => `<th>${r.rank}. ${esc(r.b.Kuerzel)}<br><small>${esc(name(r))}</small></th>`).join("")}</tr></thead>
    <tbody>${rowsHtml}${wt}</tbody></table>
    <div class="foot">Preise in € netto. Grau = niedrigster Preis, „!“ = auffällig (unter ${C.rules.low} % oder über ${C.rules.high} % vom Mittel der anderen Bieter). * ohne fehlende Preise. Gewertet nach rechnerischer Prüfung (EP gilt).</div>
    <script>setTimeout(() => print(), 300)<\/script></body></html>`;
}

// vergabe.js wird nach app.js geladen: den ersten Ladevorgang hier nachholen
vgFetch().then(() => { if (typeof view !== "undefined" && view === "vergabe") vgRender(); }).catch(() => {});
