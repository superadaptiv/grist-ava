// ======================================================
// NAVIGATION NACH THEMEN (ab v4.2) · gehört zu nav.css
// Leiste: Projekte · Büro · Dokumente. Die Ansichten eines Themas
// stehen oben als Reiter. Jedes Thema merkt sich den letzten Reiter.
// Handy/Tablet: das Menü oben (mobil.js) nutzt dieselben Gruppen.
// ======================================================
"use strict";

const NAV_LV = ["edit", "mengen", "texts", "document"];
const NAV_GROUPS = {
  projekte:  { label: "Projekte",  tabs: [["projects", "Projekte"]] },
  buero:     { label: "Büro",      tabs: [["notes", "Notizen"], ["tasks", "Aufgaben"], ["time", "Zeiterfassung"]] },
  dokumente: { label: "Dokumente", tabs: [["lv", "LV"], ["vergabe", "Vergabe"], ["plan", "Bauzeitenplan"]] }
};
const NAV_LV_SUB = [["edit", "Liste"], ["mengen", "Mengen"], ["texts", "Texte"], ["document", "Dokument"]];

function navTabOf(v) { return NAV_LV.includes(v) ? "lv" : v; }
function navGroupOf(v) {
  const tab = navTabOf(v);
  return Object.keys(NAV_GROUPS).find(g => NAV_GROUPS[g].tabs.some(t => t[0] === tab)) || "dokumente";
}
function navLast(g) {
  const v = localStorage.getItem("lv-nav-" + g);
  const ok = g === "dokumente" ? [...NAV_LV, "vergabe", "plan"] : NAV_GROUPS[g].tabs.map(t => t[0]);
  return ok.includes(v) ? v : (g === "dokumente" ? "edit" : NAV_GROUPS[g].tabs[0][0]);
}

// Ansicht öffnen: über die Reiter-Knöpfe, damit app.js vorher speichert
function navOpenView(v) {
  if (v === "lv") v = localStorage.getItem("lv-nav-lv") || "edit";
  const b = NAV_LV.includes(v) && v === "edit" ? document.getElementById("lvMainButton")
    : document.querySelector(`#gtabs [data-view="${v}"]`);
  b?.click();
}
function navGo(g) {
  const cur = typeof view !== "undefined" ? view : "";
  if (navGroupOf(cur) === g && g !== "dokumente") return;   // schon da
  navOpenView(navLast(g));
}

function navSync() {
  const v = typeof view !== "undefined" ? view : "edit";
  const g = navGroupOf(v);
  if (!["notes", "tasks", "plan"].includes(v)) { document.getElementById("app")?.classList.remove("detail"); const d = document.getElementById("agDetail"); if (d) d.hidden = true; }
  localStorage.setItem("lv-nav-" + g, v);
  if (NAV_LV.includes(v)) localStorage.setItem("lv-nav-lv", v);
  document.querySelectorAll(".rail .grp").forEach(b => b.classList.toggle("on", b.dataset.group === g));
  const tabs = document.getElementById("gtabs");
  if (tabs) {
    tabs.querySelectorAll("[data-view]").forEach(b => b.classList.toggle("on", b.dataset.view === v));
    document.getElementById("lvMainButton")?.classList.toggle("on", NAV_LV.includes(v));
    tabs.dataset.g = g;
    tabs.classList.toggle("lv", NAV_LV.includes(v));
  }
  if (typeof window.mnavSync === "function") window.mnavSync();
}

// ---------- v4.3: Globale Projektauswahl für Büro und Dokumente ----------
// Ein Projekt gilt für Notizen, Aufgaben, Zeit, LV, Mengen und Bauzeitenplan.
// Im Büro gibt es zusätzlich „Alle Projekte“, Dokumente arbeiten immer in einem Projekt.
let gpAll = localStorage.getItem("lv-gp-all") === "1";
const gpCur = () => typeof view !== "undefined" ? view : "edit";
function gpValue(v = gpCur()) { return navGroupOf(v) === "buero" && gpAll ? "" : String(sel.projectId ?? ""); }
// Filter der einzelnen Ansichten auf das globale Projekt setzen
function gpPush(v = gpCur()) {
  if (typeof sel === "undefined") return;
  const val = gpValue(v), pid = String(sel.projectId ?? "");
  if (typeof agProject !== "undefined") agProject = val;
  if (typeof ntProject !== "undefined") ntProject = val;
  if (typeof plProject !== "undefined") plProject = pid;
  if (typeof ztFilter !== "undefined") ztFilter.project = val;
  // Zeit: neue Buchungen starten im aktuellen Projekt (die Wochenliste zeigt weiter alle Buchungen)
  if (val && typeof ztQuick !== "undefined" && ztQuick && ztQuick.project !== Number(val) && !document.activeElement?.closest?.("#ztBody")) ztQuick.project = Number(val);
}
function gpRender() {
  const s = document.getElementById("gpSel"), w = document.getElementById("gpWrap");
  if (!s || typeof projectOptions !== "function" || typeof db === "undefined") return;
  const g = navGroupOf(gpCur());
  w.hidden = g === "projekte";
  const all = g === "buero", v = gpValue();
  const key = all + "|" + db.projects.map(p => p.id + (p.Projektnummer || "") + (p.Projektname || "")).join(",");
  if (s.dataset.k !== key) { s.dataset.k = key; s.innerHTML = all ? projectOptions(null, { all: true }) : projectOptions(null).replace(/<option value="">[^<]*<\/option>/, ""); }
  s.value = v;
  w.classList.toggle("all", !v);
}
async function gpSet(v) {
  if (!v) gpAll = true;
  else {
    gpAll = false;
    const pid = Number(v);
    if (pid !== sel.projectId) {
      if (typeof flushSave === "function") await flushSave();
      sel.projectId = pid; sel.lvId = sel.nodeId = sel.posId = null;
      localStorage.setItem("lv.project", pid);
      if (typeof validateSelection === "function") validateSelection();
      if (typeof agSel !== "undefined") agSel = null;
    }
  }
  localStorage.setItem("lv-gp-all", gpAll ? "1" : "0");
  gpPush();
  if (typeof renderAll === "function") renderAll();
  gpRender();
}
(function gpInit() {
  const s = document.getElementById("gpSel"); if (!s) return;
  s.addEventListener("change", e => gpSet(e.target.value));
  // Klick auf ein Projekt in der Projektübersicht setzt das aktuelle Projekt
  document.getElementById("projList")?.addEventListener("click", e => {
    const r = e.target.closest("[data-proj]"); if (!r) return;
    const pid = Number(r.dataset.proj);
    if (pid && pid !== sel.projectId) { sel.projectId = pid; sel.lvId = sel.nodeId = sel.posId = null; localStorage.setItem("lv.project", pid); validateSelection(); }
    gpAll = false; localStorage.setItem("lv-gp-all", "0");
  });
  if (typeof window.renderAll === "function") {
    const orig = window.renderAll;
    window.renderAll = function () { gpPush(); const r = orig.apply(this, arguments); gpRender(); return r; };
  }
})();

(function () {
  document.querySelectorAll(".rail .grp").forEach(b => b.addEventListener("click", () => navGo(b.dataset.group)));

  // Drucken im Reiter: öffnet das vorhandene Druckmenü unter dem Knopf
  const pr = document.getElementById("gtPrint");
  pr?.addEventListener("click", e => {
    e.stopPropagation();
    document.getElementById("printMenuButton")?.click();
    const menu = document.getElementById("printMenu"), r = pr.getBoundingClientRect();
    if (menu && !menu.hidden) {
      menu.classList.add("fx");
      menu.style.top = Math.round(r.bottom + 4) + "px";
      menu.style.left = Math.round(Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8))) + "px";
    }
  });

  if (typeof window.setView === "function") {
    const orig = window.setView;
    window.setView = function (v) {
      gpPush(v);
      const r = orig.apply(this, arguments);
      gpPush(); gpRender();
      navSync();
      return r;
    };
  }
  navSync();
  setTimeout(navSync, 0);
})();
