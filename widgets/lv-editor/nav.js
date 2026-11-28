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
  dokumente: { label: "Dokumente", tabs: [["lv", "LV"], ["plan", "Bauzeitenplan"]] }
};
const NAV_LV_SUB = [["edit", "Liste"], ["mengen", "Mengen"], ["texts", "Texte"], ["document", "Dokument"]];

function navTabOf(v) { return NAV_LV.includes(v) ? "lv" : v; }
function navGroupOf(v) {
  const tab = navTabOf(v);
  return Object.keys(NAV_GROUPS).find(g => NAV_GROUPS[g].tabs.some(t => t[0] === tab)) || "dokumente";
}
function navLast(g) {
  const v = localStorage.getItem("lv-nav-" + g);
  const ok = g === "dokumente" ? [...NAV_LV, "plan"] : NAV_GROUPS[g].tabs.map(t => t[0]);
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
    window.setView = function () {
      const r = orig.apply(this, arguments);
      navSync();
      return r;
    };
  }
  navSync();
  setTimeout(navSync, 0);
})();
