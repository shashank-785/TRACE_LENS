"use strict";

/* TRACE LENS shell: sidebar collapse, mobile drawer, active navigation and (on the
   dashboard page) hash-based view routing. It does not touch any API or analysis logic. */
(() => {
  const root = document.documentElement;
  const storageKey = "trace-lens-sidebar";
  const views = ["overview", "pull-requests", "documentation", "settings", "demo"];
  const legacyHashes = {
    livePullRequests: "pull-requests",
    liveDocumentation: "documentation",
    demoPreview: "overview",
    demoDashboard: "demo"
  };
  const titles = {
    overview: "Overview",
    "pull-requests": "Pull requests",
    documentation: "Documentation",
    settings: "Settings",
    demo: "Demo preview"
  };

  function readCollapsed() {
    try {
      return localStorage.getItem(storageKey) === "collapsed";
    } catch (error) {
      console.warn("TRACE LENS could not read the sidebar preference.", error);
      return false;
    }
  }

  function saveCollapsed(collapsed) {
    try {
      localStorage.setItem(storageKey, collapsed ? "collapsed" : "expanded");
    } catch (error) {
      console.warn("TRACE LENS could not save the sidebar preference.", error);
    }
  }

  // Set before first paint so the sidebar does not jump.
  if (readCollapsed()) root.dataset.sidebar = "collapsed";

  document.addEventListener("DOMContentLoaded", () => {
    const sidebar = document.getElementById("sidebar");
    const scrim = document.getElementById("scrim");
    const menuButton = document.getElementById("menuBtn");
    const collapseButton = document.getElementById("collapseBtn");
    if (!sidebar) return;

    function syncCollapseButton() {
      const collapsed = root.dataset.sidebar === "collapsed";
      collapseButton?.setAttribute("aria-expanded", String(!collapsed));
      collapseButton?.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
    }

    function setDrawer(open) {
      sidebar.classList.toggle("open", open);
      scrim?.classList.toggle("show", open);
      menuButton?.setAttribute("aria-expanded", String(open));
      menuButton?.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    }

    collapseButton?.addEventListener("click", () => {
      const collapsed = root.dataset.sidebar !== "collapsed";
      if (collapsed) root.dataset.sidebar = "collapsed";
      else delete root.dataset.sidebar;
      saveCollapsed(collapsed);
      syncCollapseButton();
    });
    menuButton?.addEventListener("click", () => setDrawer(!sidebar.classList.contains("open")));
    scrim?.addEventListener("click", () => setDrawer(false));
    sidebar.querySelectorAll(".nav a").forEach((link) => link.addEventListener("click", () => setDrawer(false)));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sidebar.classList.contains("open")) {
        setDrawer(false);
        menuButton?.focus();
      }
    });
    syncCollapseButton();

    function setActive(name) {
      sidebar.querySelectorAll(".nav a").forEach((link) => {
        if (link.dataset.nav === name) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    }

    const sections = document.querySelectorAll("[data-view]");
    if (sections.length === 0) {
      setActive(document.body.dataset.nav || "");
      return;
    }

    function viewFromHash() {
      const hash = window.location.hash.replace(/^#/, "");
      if (views.includes(hash)) return hash;
      return legacyHashes[hash] || "overview";
    }

    function showView(view, moveFocus) {
      sections.forEach((section) => { section.hidden = section.dataset.view !== view; });
      setActive(view === "demo" ? "" : view);
      document.body.dataset.mode = view === "demo" ? "demo" : "live";
      document.title = `${titles[view]} · TRACE LENS`;
      window.scrollTo(0, 0);
      if (moveFocus) {
        const active = document.querySelector(`[data-view="${view}"]`);
        active?.querySelector("h1")?.focus({ preventScroll: true });
      }
      document.dispatchEvent(new CustomEvent("tracelens:view", { detail: { view } }));
    }

    const initial = viewFromHash();
    if (window.location.hash && window.location.hash !== `#${initial}`) {
      history.replaceState(null, "", `#${initial}`);
    }
    showView(initial, false);
    window.addEventListener("hashchange", () => showView(viewFromHash(), true));
  });
})();
