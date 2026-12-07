"use strict";

(() => {
  const storageKey = "trace-lens-navigation";
  const collapsedKey = "trace-lens-sidebar-collapsed";
  const defaults = [
    { id: "overview", label: "Overview", icon: "grid", href: "index.html#overview", essential: true },
    { id: "pull-requests", label: "Pull Requests", icon: "git-pull", href: "index.html#livePullRequests", essential: true },
    { id: "documentation", label: "Documentation", icon: "book", href: "index.html#liveDocumentation", essential: false },
    { id: "analysis", label: "Analysis Results", icon: "alert", href: "analysis-results.html", essential: true },
    { id: "settings", label: "Settings", icon: "filter", href: "settings.html", essential: true }
  ];

  function readNavigation() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (!Array.isArray(saved)) return defaults.map((item) => ({ ...item, hidden: false }));
      return defaults.map((item) => {
        const match = saved.find((entry) => entry.id === item.id);
        return { ...item, hidden: match ? Boolean(match.hidden) : false };
      }).sort((a, b) => {
        const ai = saved.findIndex((entry) => entry.id === a.id);
        const bi = saved.findIndex((entry) => entry.id === b.id);
        return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
      });
    } catch {
      return defaults.map((item) => ({ ...item, hidden: false }));
    }
  }

  function persist(items) {
    localStorage.setItem(storageKey, JSON.stringify(items.map(({ id, hidden }) => ({ id, hidden }))));
  }

  function iconMarkup(id) {
    return `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  }

  function currentNavId() {
    const file = location.pathname.split("/").pop();
    if (file === "analysis-results.html") return "analysis";
    if (file === "settings.html") return "settings";
    if (location.hash === "#liveDocumentation") return "documentation";
    if (location.hash === "#livePullRequests") return "pull-requests";
    return "overview";
  }

  const items = readNavigation();
  const sidebar = document.createElement("aside");
  sidebar.className = "app-sidebar";
  sidebar.setAttribute("aria-label", "Workspace navigation");
  sidebar.innerHTML = `
    <a class="sidebar-brand" href="index.html" aria-label="TRACE LENS overview">
      <span class="brand-mark"><svg class="icon"><use href="#i-lens"/></svg></span>
      <span class="brand-name">TRACE <span>LENS</span></span>
    </a>
    <button class="sidebar-collapse" type="button" aria-label="Collapse sidebar"><svg class="icon"><use href="#i-chevron-right"/></svg></button>
    <div class="sidebar-section-label">WORKSPACE</div>
    <nav class="sidebar-nav"></nav>
    <div class="sidebar-footer">
      <div class="sidebar-status"><span></span><div><strong>System status</strong><small id="sidebarBackendStatus">Checking backend</small></div></div>
      <a class="sidebar-profile" href="settings.html" aria-label="Open workspace settings"><span>TL</span><div><strong>TRACE LENS</strong><small>Local workspace</small></div></a>
    </div>`;
  document.body.append(sidebar);

  const nav = sidebar.querySelector(".sidebar-nav");
  items.filter((item) => !item.hidden).forEach((item) => {
    const link = document.createElement("a");
    link.className = "sidebar-link";
    link.href = item.href;
    link.dataset.navId = item.id;
    link.innerHTML = `${iconMarkup(item.icon)}<span>${item.label}</span>`;
    if (item.id === currentNavId()) link.classList.add("active");
    nav.append(link);
  });

  try {
    if (localStorage.getItem(collapsedKey) === "true") document.documentElement.classList.add("sidebar-collapsed");
  } catch {}

  sidebar.querySelector(".sidebar-collapse").addEventListener("click", () => {
    const collapsed = document.documentElement.classList.toggle("sidebar-collapsed");
    localStorage.setItem(collapsedKey, String(collapsed));
  });

  const overlay = document.createElement("button");
  overlay.className = "sidebar-overlay";
  overlay.type = "button";
  overlay.setAttribute("aria-label", "Close navigation");
  document.body.append(overlay);
  overlay.addEventListener("click", () => {
    sidebar.classList.remove("open");
    overlay.classList.remove("open");
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 820) {
      sidebar.classList.remove("open");
      overlay.classList.remove("open");
    }
  });

  document.querySelectorAll(".mobile-menu-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const open = sidebar.classList.toggle("open");
      overlay.classList.toggle("open", open);
      button.setAttribute("aria-expanded", String(open));
    });
  });

  window.TraceLensNavigation = { defaults, readNavigation, persist };

  fetch(`${window.location.origin}/api/health`)
    .then((response) => response.ok ? response.json() : null)
    .then((payload) => {
      const label = sidebar.querySelector("#sidebarBackendStatus");
      if (label) label.textContent = payload?.success ? "Backend online" : "Backend unavailable";
    })
    .catch(() => {});
})();
