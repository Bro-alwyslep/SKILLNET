/* =========================================================
   SKILLNET — MATCHING MODULE (LOCAL DEMO)
   Uses the original SkillNet v5 localStorage key convention.
   No Supabase, API, or external database connection.
   ========================================================= */
(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  function currentUserId() {
    try {
      return JSON.parse(sessionStorage.getItem("skillnet_demo_session") || "null")?.userId || "guest";
    } catch {
      return "guest";
    }
  }

  const storageKey = type => `skillnet_${type}_${currentUserId()}`;

  function read(type) {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey(type)) || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function write(type, value) {
    localStorage.setItem(storageKey(type), JSON.stringify(value));
  }

  const demoPartners = [
    { name: "Alya Putri", location: "Indonesia", teaches: ["Graphic Design", "Canva", "Illustration"], learns: ["English", "Photography"], level: "Intermediate", method: "Online" },
    { name: "Daniel Lee", location: "Singapore", teaches: ["English", "Web Development", "HTML"], learns: ["UI Design", "Indonesian"], level: "Advanced", method: "Online" },
    { name: "Mika Tanaka", location: "Japan", teaches: ["Photography", "Video Editing"], learns: ["Graphic Design", "English"], level: "Beginner", method: "Online and offline" },
    { name: "Rafi Pratama", location: "Indonesia", teaches: ["JavaScript", "Web Development"], learns: ["Photography", "Public Speaking"], level: "Intermediate", method: "Offline" }
  ];

  function renderMatches(query = "", level = "All levels") {
    const panel = $("#page-find-partners .panel");
    if (!panel) return;

    const search = query.trim().toLowerCase();
    const wanted = read("skills")
      .filter(skill => skill.type === "learn")
      .map(skill => String(skill.name || "").toLowerCase());

    const matches = demoPartners
      .filter(partner =>
        (level === "All levels" || partner.level === level) &&
        (!search || [partner.name, partner.location, ...partner.teaches, ...partner.learns]
          .join(" ").toLowerCase().includes(search))
      )
      .map(partner => ({
        ...partner,
        score: partner.teaches.filter(skill =>
          wanted.some(w => skill.toLowerCase().includes(w) || w.includes(skill.toLowerCase()))
        ).length
      }))
      .sort((a, b) => b.score - a.score);

    panel.querySelector(".sn-matching-module")?.remove();

    const wrapper = document.createElement("div");
    wrapper.className = "sn-matching-module";
    wrapper.innerHTML = `
      <p class="sn-result-count">${matches.length} sample profiles · Demo data, not real registered members</p>
      <div class="sn-list">
        ${matches.map((partner, index) => `
          <article class="sn-card">
            <h3>${esc(partner.name)}</h3>
            <p>⌖ ${esc(partner.location)} · ${esc(partner.level)}</p>
            <p><strong>Can teach</strong><br>${partner.teaches.map(skill => `<span class="sn-chip">${esc(skill)}</span>`).join(" ")}</p>
            <p><strong>Wants to learn</strong><br>${partner.learns.map(skill => `<span class="sn-chip">${esc(skill)}</span>`).join(" ")}</p>
            <p>${esc(partner.method)}</p>
            <div class="sn-inline-actions">
              <button class="btn btn-outline btn-small" type="button" data-skillnet-connect="${index}">Send exchange request</button>
              <button class="btn btn-primary btn-small" type="button" data-skillnet-message="${esc(partner.name)}">Message</button>
            </div>
          </article>
        `).join("") || `<div class="sn-empty">No sample profiles match. Try another skill or level.</div>`}
      </div>`;
    panel.appendChild(wrapper);
  }

  function sendRequest(partner) {
    const requests = read("requests");
    if (requests.some(item => item.name === partner.name && item.status === "Sent")) {
      window.alert(`You already sent a request to ${partner.name}.`);
      return;
    }

    requests.push({
      id: (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()),
      name: partner.name,
      status: "Sent",
      createdAt: new Date().toISOString()
    });
    write("requests", requests);

    const notifications = read("notifications");
    notifications.unshift({
      id: (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()),
      message: `Exchange request sent to ${partner.name}.`,
      createdAt: new Date().toISOString(),
      read: false
    });
    write("notifications", notifications.slice(0, 50));

    window.alert(`Demo request sent to ${partner.name}.`);
    renderMatches(
      $(".search-controls input", $("#page-find-partners .panel"))?.value || "",
      $(".search-controls select", $("#page-find-partners .panel"))?.value || "All levels"
    );
  }

  function initMatching() {
    const panel = $("#page-find-partners .panel");
    if (!panel || panel.dataset.matchingModuleReady === "true") return;
    panel.dataset.matchingModuleReady = "true";

    const searchInput = $(".search-controls input", panel);
    const levelSelect = $(".search-controls select", panel);
    const searchButton = $(".search-controls button", panel);
    const runSearch = () => renderMatches(searchInput?.value || "", levelSelect?.value || "All levels");

    searchButton?.addEventListener("click", runSearch);
    searchInput?.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        runSearch();
      }
    });
    levelSelect?.addEventListener("change", runSearch);

    panel.addEventListener("click", event => {
      const connectButton = event.target.closest("[data-skillnet-connect]");
      if (!connectButton) return;
      const partner = demoPartners[Number(connectButton.dataset.skillnetConnect)];
      if (partner) sendRequest(partner);
    });

    renderMatches();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMatching, { once: true });
  } else {
    initMatching();
  }

  window.SkillNetMatching = { render: renderMatches };
})();