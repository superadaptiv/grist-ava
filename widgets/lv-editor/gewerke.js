// ======================================================
// GEWERKE (ab v4.2) · gehört zu gewerke.css
// Eine Liste für LV, Bauzeitenplan und später Dokumente.
// Tabelle „Gewerke“; Leistungsverzeichnisse.Gewerk und Aufgaben.Gewerk
// verweisen darauf (Ref). Umbenennen wirkt dadurch überall.
// Vor der Einrichtung bleibt das alte Auswahlfeld (Text) nutzbar.
// ======================================================
"use strict";

const GW = { table: "Gewerke" };
const GW_COLS = [
  { id: "Nr", type: "Text" },
  { id: "Name", type: "Text" },
  { id: "Farbe", type: "Text" },
  { id: "KG_DIN276", type: "Text", label: "KG DIN 276" },
  { id: "VOB_C", type: "Text", label: "VOB/C" },
  { id: "Ausgeblendet", type: "Bool" }
];
// Startliste: Nr, Name, Kostengruppe DIN 276, VOB/C, Farbe
const GW_SEED = [
  ["01", "Baustelleneinrichtung", "390", "", "#6b7280"],
  ["02", "Erdarbeiten", "310", "DIN 18300", "#8d6e63"],
  ["03", "Rohbau", "330", "DIN 18330 / 18331", "#2f6fd0"],
  ["04", "Zimmerer", "360", "DIN 18334", "#e8692c"],
  ["05", "Dach", "360", "DIN 18338", "#e3a008"],
  ["06", "Klempner", "360", "DIN 18339", "#b5532d"],
  ["07", "Fenster", "330", "DIN 18355 / 18360", "#17a38a"],
  ["08", "Putz", "330 / 340", "DIN 18350", "#a1887f"],
  ["09", "Trockenbau", "340", "DIN 18340", "#d9639f"],
  ["10", "Estrich", "350", "DIN 18353", "#78909c"],
  ["11", "Fliesen", "340 / 350", "DIN 18352", "#3aa0c8"],
  ["12", "Maler", "330 / 340", "DIN 18363", "#7a5af8"],
  ["13", "Bodenbelag", "350", "DIN 18365", "#9c6b3c"],
  ["14", "Tischler", "340", "DIN 18355", "#5d7a3a"],
  ["15", "Elektro", "440", "DIN 18382", "#f2b705"],
  ["16", "Sanitär", "410", "DIN 18381", "#1e88e5"],
  ["17", "Heizung", "420", "DIN 18380", "#e53935"],
  ["18", "Lüftung", "430", "DIN 18379", "#26a69a"],
  ["19", "Außenanlagen", "500", "DIN 18320", "#4b8f3a"]
];
// alte Auswahlliste (bis v4.1), solange die Tabelle fehlt
const GW_OLD = ["Rohbau", "Dach", "Fenster", "Trockenbau", "Estrich", "Fliesen", "Maler", "Elektro", "Sanitär", "Heizung"];
const GW_COLORS = ["#2f6fd0", "#e8692c", "#17a38a", "#e3a008", "#d9639f", "#7a5af8", "#4b8f3a", "#b5532d", "#3aa0c8", "#8d6e63"];

const gwdb = { list: [], table: false, lvRef: false, lvCol: false, taskCol: false, tasksTable: false };

async function gwFetch() {
  const t = await grist.docApi.fetchTable(GW.table).catch(() => null);
  gwdb.table = !!t;
  gwdb.list = rows(t).map(r => ({ id: r.id, nr: r.Nr || "", name: r.Name || "", color: r.Farbe || "",
    kg: r.KG_DIN276 || "", vob: r.VOB_C || "", hidden: !!r.Ausgeblendet }));
  gwdb.lvCol = db.lvs.length ? db.lvs.some(l => "Gewerk" in l) : !missingSchema.some(m => m.table === T.lvs && m.id === "Gewerk");
  gwdb.tasksTable = typeof agCols !== "undefined" && agCols.size > 0;
  gwdb.taskCol = gwdb.tasksTable && agCols.has("Gewerk");
  if (!gwdb.lvRef) gwdb.lvRef = gwdb.table && await gwLvIsRef();
}

// Ist Leistungsverzeichnisse.Gewerk schon eine Referenz? (Metadaten, sonst an den Werten erkennen)
async function gwLvIsRef() {
  try {
    const [tables, cols] = await Promise.all([grist.docApi.fetchTable("_grist_Tables"), grist.docApi.fetchTable("_grist_Tables_column")]);
    const tid = rows(tables).find(x => x.tableId === T.lvs)?.id;
    const c = rows(cols).find(x => x.parentId === tid && x.colId === "Gewerk");
    return !!c && String(c.type).startsWith("Ref:");
  } catch (e) {
    return db.lvs.every(l => l.Gewerk == null || typeof l.Gewerk === "number");
  }
}

const gwReady = () => gwdb.table && gwdb.lvRef && (!gwdb.tasksTable || gwdb.taskCol);
const gwById = id => gwdb.list.find(g => g.id === id);
const gwByName = n => { const k = String(n || "").trim().toLowerCase(); return k ? gwdb.list.find(g => g.name.trim().toLowerCase() === k) : null; };
const gwSorted = () => [...gwdb.list].sort((a, b) => String(a.nr).localeCompare(String(b.nr), "de", { numeric: true }) || a.name.localeCompare(b.name, "de"));
// Wert aus LV oder Eintrag (Zeilennummer oder alter Text) → Name / Farbe
function gwName(v) {
  if (v == null || v === "" || v === 0) return "";
  if (typeof v === "number") return gwById(v)?.name || "";
  return String(v);
}
function gwColor(v) {
  if (!v) return "";
  const g = typeof v === "number" ? gwById(v) : gwByName(v);
  return g?.color || "";
}
function gwUsage(id) {
  const lvs = db.lvs.filter(l => l.Gewerk === id).length;
  const tasks = typeof agdb !== "undefined" ? agdb.tasks.filter(t => t.gewerk === id).length : 0;
  return { lvs, tasks, all: lvs + tasks };
}

// <option>-Liste für eine Auswahl. Wert = Zeilennummer (eingerichtet) oder Name (alt).
function gwOptions(cur) {
  const ref = gwdb.lvRef;
  let items;
  if (gwdb.table) items = gwSorted().filter(g => !g.hidden || (ref ? g.id === cur : g.name === cur)).map(g => [ref ? g.id : g.name, g.name]);
  else {
    const used = db.lvs.map(l => typeof l.Gewerk === "string" ? l.Gewerk.trim() : "").filter(Boolean);
    items = [...new Set([...GW_OLD, ...used])].map(n => [n, n]);
  }
  if (!ref && cur && typeof cur === "string" && !items.some(i => i[0] === cur)) items.push([cur, cur]);
  return `<option value="">–</option>${items.map(([v, n]) => `<option value="${esc(v)}" ${String(v) === String(cur ?? "") ? "selected" : ""}>${esc(n)}</option>`).join("")}<option value="__new">+ Neues Gewerk …</option>`;
}
function gwFill(sel, cur) { if (sel) { sel.innerHTML = gwOptions(cur); sel.dataset.prev = sel.value; } }
// Auswahl → Wert für Grist
const gwValue = v => (v === "__new" ? null : gwdb.lvRef ? (Number(v) || 0) : (v || ""));

// „+ Neues Gewerk …“ in einer Auswahl: Dialog öffnen, danach das neue Gewerk wählen
function gwWatch(sel, onPick) {
  if (!sel || sel.dataset.gw) return;
  sel.dataset.gw = "1";
  sel.addEventListener("change", e => {
    if (sel.value !== "__new") { sel.dataset.prev = sel.value; return; }
    e.stopImmediatePropagation();
    sel.value = sel.dataset.prev || "";
    gwOpen({ addNew: true, onDone: id => {
      const g = gwById(id); if (!g) return;
      gwFill(sel, gwdb.lvRef ? g.id : g.name);
      onPick?.(gwdb.lvRef ? g.id : g.name);
    } });
  }, true);
}

// ------------------------------------------------------
// Einrichtung: Tabelle anlegen, LV-Spalte umstellen, Spalte im Plan
// ------------------------------------------------------
async function gwSetup() {
  const steps = [];
  if (!gwdb.table) steps.push(`• Tabelle „Gewerke“ mit ${GW_SEED.length} Gewerken (Nr, Name, Farbe, KG DIN 276, VOB/C)`);
  if (!gwdb.lvRef) steps.push(gwdb.lvCol ? "• Spalte Leistungsverzeichnisse.Gewerk wird auf die Liste umgestellt (bisherige Werte bleiben erhalten)" : "• Spalte Leistungsverzeichnisse.Gewerk");
  if (gwdb.tasksTable && !gwdb.taskCol) steps.push("• Spalte Aufgaben.Gewerk für den Bauzeitenplan");
  if (!steps.length) return;
  if (!confirm(`Gewerke einrichten:\n\n${steps.join("\n")}\n\nTipp: vorher in Grist eine Sicherung anlegen. Fortfahren?`)) return;

  // 1. Tabelle mit Startliste und allen bisher benutzten Gewerken
  if (!gwdb.table) {
    const seed = GW_SEED.map(([nr, name, kg, vob, color]) => ({ nr, name, kg, vob, color }));
    const used = [...new Set(db.lvs.map(l => typeof l.Gewerk === "string" ? l.Gewerk.trim() : "").filter(Boolean))];
    for (const n of used) if (!seed.some(s => s.name.toLowerCase() === n.toLowerCase()))
      seed.push({ nr: String(seed.length + 1).padStart(2, "0"), name: n, kg: "", vob: "", color: GW_COLORS[seed.length % GW_COLORS.length] });
    await apply([
      ["AddTable", GW.table, GW_COLS.map(c => ({ id: c.id, type: c.type, ...(c.label ? { label: c.label } : {}) }))],
      ["BulkAddRecord", GW.table, seed.map(() => null), {
        Nr: seed.map(s => s.nr), Name: seed.map(s => s.name), Farbe: seed.map(s => s.color),
        KG_DIN276: seed.map(s => s.kg), VOB_C: seed.map(s => s.vob), Ausgeblendet: seed.map(() => false) }]
    ], { refresh: false });
    await gwFetch();
  }

  // 2. LV-Spalte: Text → Referenz (neue Spalte füllen, alte entfernen, umbenennen)
  const actions = [], refCols = [];
  if (!gwdb.lvRef) {
    if (gwdb.lvCol) {
      const ids = db.lvs.map(l => l.id);
      const vals = db.lvs.map(l => gwByName(l.Gewerk)?.id || 0);
      actions.push(["AddColumn", T.lvs, "Gewerk_neu", { type: "Ref:" + GW.table }]);
      if (ids.length) actions.push(["BulkUpdateRecord", T.lvs, ids, { Gewerk_neu: vals }]);
      actions.push(["RemoveColumn", T.lvs, "Gewerk"], ["RenameColumn", T.lvs, "Gewerk_neu", "Gewerk"], ["ModifyColumn", T.lvs, "Gewerk", { label: "Gewerk" }]);
    } else actions.push(["AddColumn", T.lvs, "Gewerk", { type: "Ref:" + GW.table }]);
    refCols.push({ table: T.lvs, id: "Gewerk", type: "Ref:" + GW.table, show: "Name" });
  }
  // 3. Eintrag (Bauzeitenplan)
  if (gwdb.tasksTable && !gwdb.taskCol) {
    actions.push(["AddColumn", AG.tasks, "Gewerk", { type: "Ref:" + GW.table }]);
    refCols.push({ table: AG.tasks, id: "Gewerk", type: "Ref:" + GW.table, show: "Name" });
  }
  if (actions.length) await apply(actions, { refresh: false });
  if (refCols.length && typeof setRefDisplay === "function") await setRefDisplay(refCols);
  gwdb.lvRef = true;
  await fetchAll();
  renderAll();
  if (typeof agRefresh === "function" && ["notes", "tasks", "plan"].includes(view)) agRefresh();
  toast("Gewerke eingerichtet.");
}

// ------------------------------------------------------
// Dialog: Gewerke bearbeiten
// ------------------------------------------------------
let gwDraft = [], gwDone = null;

function gwEnsureDialog() {
  if ($("gwDialog")) return;
  document.body.insertAdjacentHTML("beforeend", `
<dialog id="gwDialog" class="dialog dialog-wide gw-dialog">
  <form method="dialog" id="gwForm">
    <h2>Gewerke</h2>
    <p class="muted">Eine Liste für LV, Bauzeitenplan und Dokumente. Umbenennen wirkt überall, die Farbe gilt auch für die Balken im Plan.</p>
    <div id="gwSetupBox" class="gw-setup" hidden>
      <div><b>Noch nicht eingerichtet.</b> <span id="gwSetupText"></span></div>
      <button type="button" class="btn btn-primary" id="gwSetupBtn">Jetzt einrichten</button>
    </div>
    <div id="gwListWrap">
      <div class="gwr gwh"><span></span><span>Nr.</span><span>Gewerk</span><span>KG DIN 276</span><span>VOB/C</span><span title="in Auswahllisten ausblenden">aus</span><span>benutzt</span><span></span></div>
      <div id="gwRows"></div>
      <button type="button" class="link" id="gwAdd">+ Gewerk</button>
    </div>
    <div class="dialog-foot">
      <span class="spacer"></span>
      <button type="button" class="btn btn-ghost" id="gwCancel">Abbrechen</button>
      <button type="submit" class="btn btn-primary" id="gwSave">Speichern</button>
    </div>
  </form>
</dialog>`);
  $("gwForm").addEventListener("submit", gwSave);
  $("gwCancel").addEventListener("click", () => { gwDone = null; $("gwDialog").close(); });
  $("gwSetupBtn").addEventListener("click", async () => { $("gwDialog").close(); await gwSetup(); if (gwReady()) gwOpen(); });
  $("gwAdd").addEventListener("click", () => gwAddRow());
  $("gwRows").addEventListener("input", e => {
    const r = e.target.closest("[data-i]"), k = e.target.dataset.k; if (!r || !k) return;
    const d = gwDraft[Number(r.dataset.i)];
    d[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value;
  });
  $("gwRows").addEventListener("click", e => {
    const x = e.target.closest("[data-del]"); if (!x) return;
    const d = gwDraft[Number(x.closest("[data-i]").dataset.i)];
    d.del = true; gwDraw();
  });
}

function gwAddRow() {
  const nr = String(Math.max(0, ...gwDraft.filter(d => !d.del).map(d => parseInt(d.nr, 10) || 0)) + 1).padStart(2, "0");
  gwDraft.push({ id: null, nr, name: "", kg: "", vob: "", color: GW_COLORS[gwDraft.length % GW_COLORS.length], hidden: false });
  gwDraw();
  const last = [...$("gwRows").querySelectorAll('[data-k="name"]')].pop();
  last?.focus(); last?.scrollIntoView({ block: "nearest" });
}

function gwDraw() {
  $("gwRows").innerHTML = gwDraft.map((d, i) => {
    if (d.del) return "";
    const u = d.id ? gwUsage(d.id) : { all: 0, lvs: 0, tasks: 0 };
    const used = u.all ? [u.lvs ? `${u.lvs} LV` : "", u.tasks ? `${u.tasks} Balken` : ""].filter(Boolean).join(" · ") : "–";
    return `<div class="gwr" data-i="${i}">
      <input type="color" value="${esc(d.color || "#888888")}" data-k="color" title="Farbe">
      <input type="text" value="${esc(d.nr)}" data-k="nr" placeholder="Nr.">
      <input type="text" value="${esc(d.name)}" data-k="name" placeholder="Name, z. B. Rohbau">
      <input type="text" value="${esc(d.kg)}" data-k="kg" placeholder="z. B. 330">
      <input type="text" value="${esc(d.vob)}" data-k="vob" placeholder="z. B. DIN 18330">
      <label class="act" title="In Auswahllisten ausblenden"><input type="checkbox" data-k="hidden" ${d.hidden ? "checked" : ""}></label>
      <span class="use">${used}</span>
      <button type="button" class="x" data-del ${u.all ? `disabled title="Wird benutzt. Statt löschen ausblenden."` : `title="Löschen"`}>✕</button></div>`;
  }).join("") || `<div class="muted">Noch keine Gewerke.</div>`;
}

function gwOpen({ addNew = false, onDone = null } = {}) {
  gwEnsureDialog();
  gwDone = onDone;
  const ready = gwReady();
  $("gwSetupBox").hidden = ready;
  $("gwListWrap").hidden = !gwdb.table;
  $("gwSave").hidden = !gwdb.table;
  if (!ready) $("gwSetupText").textContent = !gwdb.table
    ? "Es wird eine Tabelle „Gewerke“ mit einer Startliste angelegt, das Feld „Gewerk“ im LV zeigt danach auf diese Liste. Bisherige Einträge bleiben erhalten."
    : "Das Feld „Gewerk“ im LV bzw. im Bauzeitenplan wird noch mit der Liste verbunden.";
  gwDraft = gwSorted().map(g => ({ ...g }));
  gwDraw();
  $("gwDialog").showModal();
  if (addNew && gwdb.table) gwAddRow();
}

async function gwSave(ev) {
  ev.preventDefault();
  const actions = [], seen = new Set();
  for (const d of gwDraft) {
    const name = String(d.name || "").trim();
    if (d.del || !name) continue;
    const k = name.toLowerCase();
    if (seen.has(k)) return toast(`„${name}“ gibt es doppelt.`);
    seen.add(k);
  }
  const f = d => ({ Nr: String(d.nr || "").trim(), Name: String(d.name || "").trim(), Farbe: d.color || "", KG_DIN276: String(d.kg || "").trim(), VOB_C: String(d.vob || "").trim(), Ausgeblendet: !!d.hidden });
  let added = 0;
  for (const d of gwDraft) {
    if (d.del && d.id) { if (!gwUsage(d.id).all) actions.push(["RemoveRecord", GW.table, d.id]); continue; }
    if (d.del) continue;
    if (!d.id) { if (String(d.name || "").trim()) { actions.push(["AddRecord", GW.table, null, f(d)]); added++; } continue; }
    const o = gwById(d.id), n = f(d);
    if (o && (o.nr !== n.Nr || o.name !== n.Name || o.color !== n.Farbe || o.kg !== n.KG_DIN276 || o.vob !== n.VOB_C || o.hidden !== n.Ausgeblendet)) {
      if (!n.Name) return toast("Ein Gewerk braucht einen Namen.");
      actions.push(["UpdateRecord", GW.table, d.id, n]);
    }
  }
  $("gwDialog").close();
  let newId = null;
  if (actions.length) {
    const res = await apply(actions);
    if (added) {
      const rv = res?.retValues || [];
      newId = refId(rv[actions.map(a => a[0]).lastIndexOf("AddRecord")]);
    }
  }
  renderAll();
  if (typeof agRefresh === "function" && ["notes", "tasks", "plan"].includes(view)) agRefresh();
  const cb = gwDone; gwDone = null;
  if (cb && newId) cb(newId);
  if (actions.length) toast("Gewerke gespeichert.");
}

// Einstellungen: Knopf „Gewerke bearbeiten …“
(function () {
  const info = () => {
    const el = document.getElementById("sGewerkeInfo"); if (!el) return;
    el.textContent = gwReady() ? `${gwdb.list.filter(g => !g.hidden).length} Gewerke` : "noch nicht eingerichtet";
  };
  document.getElementById("sGewerke")?.addEventListener("click", () => gwOpen());
  document.getElementById("settingsButton")?.addEventListener("click", info);
})();
