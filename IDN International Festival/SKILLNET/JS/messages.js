/* =========================================================
   SKILLNET — MESSAGES MODULE (LOCAL DEMO)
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

  let activeConversation = "";

  function getConversationNames() {
    return [...new Set([
      ...read("requests").map(item => item.name).filter(Boolean),
      ...read("chats").map(item => item.name).filter(Boolean)
    ])];
  }

  function renderConversationList(panel) {
    const names = getConversationNames();
    const old = panel.querySelector(".sn-messages-module");
    old?.remove();

    const module = document.createElement("div");
    module.className = "sn-messages-module";
    module.innerHTML = `
      <div class="sn-message-list sn-list">
        ${names.map(name => `
          <article class="sn-card">
            <h3>${esc(name)}</h3>
            <p>Local demo conversation</p>
            <button class="btn btn-outline btn-small" type="button" data-skillnet-open-chat="${esc(name)}">Open chat</button>
          </article>
        `).join("") || `<div class="sn-empty">No conversations yet. Send an exchange request to connect with a learning partner.</div>`}
      </div>
      <section class="sn-inline-chat" aria-live="polite">
        <div class="sn-empty">Select a conversation to start chatting.</div>
      </section>`;
    panel.appendChild(module);
  }

  function renderActiveChat(panel, name) {
    const chatPanel = panel.querySelector(".sn-inline-chat");
    if (!chatPanel) return;

    const chats = read("chats");
    const conversation = chats.find(item => item.name === name) || { name, messages: [] };

    chatPanel.innerHTML = `
      <div class="panel-heading">
        <div><h2>Chat with ${esc(name)}</h2><p>Messages are saved locally in this browser demo.</p></div>
        <button class="btn btn-outline btn-small" type="button" data-skillnet-close-chat>Close</button>
      </div>
      <div class="sn-chat-log">
        ${conversation.messages.map(message => `
          <div class="sn-chat-bubble ${message.mine ? "mine" : ""}">
            <p>${esc(message.text)}</p>
            <small>${new Date(message.at).toLocaleString()}</small>
          </div>
        `).join("") || `<p class="sn-empty">Start the conversation with a friendly introduction.</p>`}
      </div>
      <form class="sn-form sn-chat-form">
        <div class="sn-field">
          <label for="skillnet-message-input">Message to ${esc(name)}</label>
          <input id="skillnet-message-input" name="message" placeholder="Write a message..." required maxlength="500" autocomplete="off">
        </div>
        <div class="sn-actions"><button class="btn btn-primary" type="submit">Send message</button></div>
      </form>`;

    const form = chatPanel.querySelector(".sn-chat-form");
    form.addEventListener("submit", event => {
      event.preventDefault();
      const input = form.elements.message;
      const text = input.value.trim();
      if (!text) return;

      const allChats = read("chats");
      let current = allChats.find(item => item.name === name);
      if (!current) {
        current = { name, messages: [] };
        allChats.push(current);
      }
      current.messages.push({ text, mine: true, at: new Date().toISOString() });
      write("chats", allChats);
      renderActiveChat(panel, name);
      renderConversationListOnly(panel);
      activeConversation = name;
    });
  }

  function renderConversationListOnly(panel) {
    const list = panel.querySelector(".sn-message-list");
    if (!list) return;
    const names = getConversationNames();
    list.innerHTML = names.map(name => `
      <article class="sn-card">
        <h3>${esc(name)}</h3>
        <p>Local demo conversation</p>
        <button class="btn btn-outline btn-small" type="button" data-skillnet-open-chat="${esc(name)}">Open chat</button>
      </article>
    `).join("") || `<div class="sn-empty">No conversations yet.</div>`;
  }

  function initMessages() {
    const panel = $("#page-messages .panel");
    if (!panel || panel.dataset.messagesModuleReady === "true") return;
    panel.dataset.messagesModuleReady = "true";

    renderConversationList(panel);

    panel.addEventListener("click", event => {
      const openButton = event.target.closest("[data-skillnet-open-chat]");
      if (openButton) {
        activeConversation = openButton.dataset.skillnetOpenChat;
        renderActiveChat(panel, activeConversation);
        return;
      }
      if (event.target.closest("[data-skillnet-close-chat]")) {
        activeConversation = "";
        const chatPanel = panel.querySelector(".sn-inline-chat");
        if (chatPanel) chatPanel.innerHTML = `<div class="sn-empty">Select a conversation to start chatting.</div>`;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMessages, { once: true });
  } else {
    initMessages();
  }

  window.SkillNetMessages = {
    refresh() {
      const panel = $("#page-messages .panel");
      if (panel) {
        renderConversationListOnly(panel);
        if (activeConversation) renderActiveChat(panel, activeConversation);
      }
    }
  };
})();