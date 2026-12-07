"use strict";

(() => {
  const storageKey = "trace-lens-navigation";
  const container = document.getElementById("navigationSettings");
  const restoreButton = document.getElementById("restoreNavigation");
  let items = window.TraceLensNavigation.readNavigation();

  function persistAndRender() {
    window.TraceLensNavigation.persist(items);
    container.replaceChildren();
    items.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "navigation-setting-row";
      row.innerHTML = `
        <label><input type="checkbox" ${item.hidden ? "" : "checked"} ${item.essential ? "" : ""}><span>${item.label}</span></label>
        <div>
          <button type="button" data-direction="-1" ${index === 0 ? "disabled" : ""} aria-label="Move ${item.label} up">↑</button>
          <button type="button" data-direction="1" ${index === items.length - 1 ? "disabled" : ""} aria-label="Move ${item.label} down">↓</button>
        </div>`;
      const checkbox = row.querySelector("input");
      checkbox.disabled = item.essential;
      checkbox.title = item.essential ? "Essential navigation remains visible" : "Show or hide this module";
      checkbox.addEventListener("change", () => {
        item.hidden = !checkbox.checked;
        persistAndRender();
      });
      row.querySelectorAll("button").forEach((button) => {
        button.addEventListener("click", () => {
          const direction = Number(button.dataset.direction);
          const nextIndex = index + direction;
          if (nextIndex < 0 || nextIndex >= items.length) return;
          [items[index], items[nextIndex]] = [items[nextIndex], items[index]];
          persistAndRender();
        });
      });
      container.append(row);
    });
  }

  restoreButton.addEventListener("click", () => {
    items = window.TraceLensNavigation.defaults.map((item) => ({ ...item, hidden: false }));
    persistAndRender();
  });

  persistAndRender();

  async function loadHealth() {
    try {
      const health = await window.TraceLensAPI.request("/health");
      document.getElementById("settingsBackendStatus").textContent = "Online";
      const ai = health.ai || {};
      document.getElementById("settingsAiStatus").textContent =
        ai.configured ? `${ai.provider || "AI provider"} configured` : "Not configured · rules remain available";
    } catch (error) {
      document.getElementById("settingsBackendStatus").textContent = "Unavailable";
      document.getElementById("settingsAiStatus").textContent = "Status unavailable";
    }
  }

  loadHealth();
})();
