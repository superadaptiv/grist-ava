// ======================================================
// Handy-Ansicht (ab v3.6) · gehört zu mobil.css
// Menü oben nach Themen (nav.js), öffnet Details als Vollbild
// und ergänzt „Zurück“-Knöpfe. Am Desktop ohne Wirkung.
// ======================================================
(function () {
  const mq = window.matchMedia("(max-width: 640px)");
  const isMobile = () => mq.matches;
  const app = document.getElementById("app");
  const q = s => document.querySelector(s);

  // Beschriftungen für die Leiste unten
  const labels = { projects: "Projekte", notes: "Notizen", plan: "Plan", time: "Zeit", tasks: "Aufgaben", edit: "Liste", mengen: "Mengen", texts: "Texte", document: "Dokument" };
  document.querySelectorAll(".rail [data-view]").forEach(b => { b.dataset.m = labels[b.dataset.view] || ""; });
  const setLbl = (id, t) => { const b = document.getElementById(id); if (b) b.dataset.m = t; };
  setLbl("lvMainButton", "LV"); setLbl("printMenuButton", "Drucken"); setLbl("settingsButton", "Mehr");

  // Zurück-Leiste bauen
  function backBar(label, onBack) {
    const d = document.createElement("div");
    d.className = "m-back";
    d.innerHTML = `<button type="button">‹ Zurück</button><span></span>`;
    d.querySelector("span").textContent = label;
    d.querySelector("button").addEventListener("click", onBack);
    return d;
  }

  // ---------- Seitenspalte (Position, Projekt, LV-Übersicht) als Vollbild ----------
  const ins = document.getElementById("inspector");
  const insBack = backBar("", async () => {
    app.classList.remove("m-sheet");
    if (!document.getElementById("posPanel").hidden && typeof closeInspector === "function") await closeInspector();
  });
  ins.prepend(insBack);
  function insLabel() {
    const pos = !document.getElementById("posPanel").hidden;
    insBack.querySelector("span").textContent = pos ? "Position " + (document.getElementById("inspectorOz").textContent || "")
      : (typeof view !== "undefined" && view === "projects") ? "Projekt" : "LV-Übersicht";
  }
  new MutationObserver(insLabel).observe(ins, { subtree: true, attributes: true, attributeFilter: ["hidden"] });

  // LV-Übersicht im Kopf (Summe, LV-Angaben, Titel)
  const addBtn = document.getElementById("addPositionButton");
  if (addBtn) {
    const sum = document.createElement("button");
    sum.type = "button"; sum.className = "btn btn-ghost m-sum"; sum.textContent = "Übersicht"; sum.title = "LV-Übersicht";
    sum.addEventListener("click", () => { app.classList.add("m-sheet"); insLabel(); });
    addBtn.before(sum);
  }

  // Projekt antippen öffnet die Details
  document.getElementById("projList")?.addEventListener("click", e => {
    if (!isMobile() || !e.target.closest(".pr[data-proj]")) return;
    setTimeout(() => { app.classList.add("m-sheet"); insLabel(); ins.querySelector(".ins-body").scrollTop = 0; }, 0);
  });

  // ---------- Texte: Liste, dann Editor ----------
  const texts = document.getElementById("textsView");
  const ted = document.getElementById("textEditor");
  ted.prepend(backBar("Texte", () => texts.classList.remove("m-ed")));
  document.getElementById("textSlots")?.addEventListener("click", e => {
    if (e.target.closest("[data-slot]")) texts.classList.add("m-ed");
  });
  document.addEventListener("click", e => {
    if (isMobile() && e.target.closest("[data-open-texts]")) setTimeout(() => { app.classList.remove("m-sheet"); texts.classList.add("m-ed"); }, 0);
  });

  // ---------- Eintrag (Notiz, Aufgabe, Plan): Zurück-Leiste in der Detailansicht ----------
  const agd = document.getElementById("agDetail");
  if (agd) {
    const names = { notes: "Notizen", tasks: "Aufgaben", plan: "Bauzeitenplan" };
    const ensure = () => {
      if (agd.hidden) return;
      const lbl = names[typeof view !== "undefined" ? view : "tasks"] || "Zurück";
      const old = agd.querySelector(":scope > .m-back");
      if (old) { if (old.querySelector("span").textContent !== lbl) old.querySelector("span").textContent = lbl; return; }
      agd.prepend(backBar(lbl, () => document.getElementById("agdClose")?.click()));
    };
    new MutationObserver(ensure).observe(agd, { childList: true, attributes: true, attributeFilter: ["hidden"] });
  }

  // ---------- Menü oben (Handy und Tablet, ab v3.7; ab v4.2 nach Themen gruppiert) ----------
  // Obere Zeile: Themen (wie die Leiste am Desktop). Zweite Zeile: Reiter des Themas, im LV dazu Liste/Mengen/Texte/Dokument/Drucken.
  const svgOf = sel => q(sel)?.querySelector("svg")?.outerHTML || "";
  const nav = document.createElement("nav");
  nav.className = "mnav";
  const GR = typeof NAV_GROUPS !== "undefined" ? NAV_GROUPS : {};
  const SUB = typeof NAV_LV_SUB !== "undefined" ? NAV_LV_SUB : [];
  const LVV = typeof NAV_LV !== "undefined" ? NAV_LV : ["edit", "mengen", "texts", "document"];
  const short = { time: "Zeit", plan: "Plan" };
  nav.innerHTML = `<div class="mt">${Object.entries(GR).map(([g, d]) => `<button type="button" data-mnav="${g}">${svgOf(`.rail [data-group=${g}]`)}<span>${d.label}</span></button>`).join("")}</div>
    <div class="ms" hidden></div>
    <button type="button" class="mset" title="Einstellungen">${svgOf("#settingsButton")}<span>Mehr</span></button>`;
  document.querySelector(".mid").prepend(nav);
  const ms = nav.querySelector(".ms");
  nav.addEventListener("click", e => {
    const m = e.target.closest("[data-mnav]"), tb = e.target.closest("[data-mnav-tab]"), sb = e.target.closest("[data-mnav-sub]"), pr = e.target.closest("[data-mnav-print]");
    if (m) navGo(m.dataset.mnav);
    else if (tb) navOpenView(tb.dataset.mnavTab);
    else if (sb) q(`#gtabs [data-view=${sb.dataset.mnavSub}]`)?.click();
    else if (pr) {
      e.stopPropagation();
      q("#printMenuButton")?.click();
      const menu = q("#printMenu"), r = pr.getBoundingClientRect();
      if (menu && !menu.hidden) {
        menu.classList.remove("fx");
        menu.style.top = Math.round(Math.max(r.bottom, nav.getBoundingClientRect().bottom) + 4) + "px";
        menu.style.left = Math.round(Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8))) + "px";
      }
    } else if (e.target.closest(".mset")) q("#settingsButton")?.click();
  });
  const gpEl = document.getElementById("gpWrap");
  function syncNav() {
    const v = typeof view !== "undefined" ? view : "";
    const g = navGroupOf(v), lv = LVV.includes(v), tab = navTabOf(v);
    nav.querySelectorAll("[data-mnav]").forEach(b => b.classList.toggle("on", b.dataset.mnav === g));
    const tabs = (GR[g]?.tabs || []).filter(() => g !== "projekte");
    const key = g + "|" + (lv ? "lv" : "");
    if (ms.dataset.k !== key) {
      ms.dataset.k = key;
      ms.innerHTML = tabs.map(t => `<button type="button" data-mnav-tab="${t[0]}">${short[t[0]] || t[1]}</button>`).join("")
        + (lv ? `<span class="msep"></span>${SUB.map(x => `<button type="button" class="sub" data-mnav-sub="${x[0]}">${x[1]}</button>`).join("")}<button type="button" class="sub" data-mnav-print>Drucken</button>` : "");
    }
    ms.querySelectorAll("[data-mnav-tab]").forEach(b => b.classList.toggle("on", b.dataset.mnavTab === tab));
    ms.querySelectorAll("[data-mnav-sub]").forEach(b => b.classList.toggle("on", b.dataset.mnavSub === v));
    ms.hidden = !tabs.length;
    // v4.3: globale Projektauswahl – Desktop in der Reiterzeile, Tablet/Handy vorne in der zweiten Zeile
    const gp = gpEl;
    if (gp) {
      if (window.matchMedia("(max-width: 1100px)").matches) { if (ms.firstChild !== gp) ms.prepend(gp); }
      else if (gp.parentElement !== document.getElementById("gtabs")) document.getElementById("gtabs")?.appendChild(gp);
    }
  }
  window.addEventListener("resize", () => syncNav());
  window.mnavSync = syncNav;

  // ---------- Ansicht wechseln schließt Vollbild-Blätter ----------
  if (typeof window.setView === "function") {
    const orig = window.setView;
    window.setView = function (v) {
      app.classList.remove("m-sheet");
      texts.classList.remove("m-ed");
      const r = orig.apply(this, arguments);
      syncNav();
      return r;
    };
  }
  syncNav();
  setTimeout(syncNav, 0);

  // Kalender: auf dem Handy zum heutigen Tag scrollen
  const ztBody = document.getElementById("ztBody");
  if (ztBody) new MutationObserver(() => {
    if (!isMobile()) return;
    const t = ztBody.querySelector(".zcal:not(.zcal-day) .ch.today");
    if (t && !ztBody.dataset.mToday) { ztBody.dataset.mToday = "1"; ztBody.scrollLeft = Math.max(0, t.offsetLeft - 40); }
    if (!t) delete ztBody.dataset.mToday;
  }).observe(ztBody, { childList: true });

  // Hinweise ohne Maus-Begriffe
  const fixHints = () => {
    if (!isMobile()) return;
    document.querySelectorAll("#projList .legend > span:last-child").forEach(el => {
      if (/Doppelklick/.test(el.textContent)) el.textContent = "Antippen öffnet die Projektdetails";
    });
  };
  new MutationObserver(fixHints).observe(document.getElementById("projList") || document.body, { childList: true });
})();
