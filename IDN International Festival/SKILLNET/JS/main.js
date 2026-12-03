/* =========================================================
   SKILLNET — INTERACTIVE DEMO FEATURES v1.2
   Local-only data: portfolio, skills, profile, sessions,
   partner discovery and interface language.
   ========================================================= */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const currentUser = () => {
    try {
      const session = JSON.parse(sessionStorage.getItem("skillnet_demo_session") || "null");
      const users = JSON.parse(localStorage.getItem("skillnet_demo_users") || "[]");
      return users.find(u => u.id === session?.userId) || null;
    } catch { return null; }
  };
  const key = type => `skillnet_${type}_${currentUser()?.id || "guest"}`;
  const read = type => { try { return JSON.parse(localStorage.getItem(key(type)) || "[]"); } catch { return []; } };
  const write = (type, data) => localStorage.setItem(key(type), JSON.stringify(data));
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const alertMsg = message => window.alert(message);

  const style = document.createElement("style");
  style.textContent = `
    .sn-modal-backdrop{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:18px;background:rgba(15,35,54,.52);backdrop-filter:blur(5px)}
    .sn-modal{width:min(560px,100%);max-height:90vh;overflow:auto;padding:26px;border:1px solid #e5edf4;border-radius:20px;background:#fff;box-shadow:0 24px 80px rgba(12,35,55,.25)}
    .sn-modal-head{display:flex;align-items:flex-start;justify-content:space-between;gap:15px;margin-bottom:20px}.sn-modal-head h2{font-size:1.35rem}.sn-close{width:34px;height:34px;border:0;border-radius:10px;background:#eef5fa;color:#18344f;font-size:1.25rem}
    .sn-form{display:grid;gap:14px}.sn-field{display:grid;gap:6px}.sn-field label{font-size:.86rem;font-weight:700;color:#263b4e}.sn-field input,.sn-field textarea,.sn-field select{width:100%;padding:11px 12px;border:1px solid #dce7ef;border-radius:10px;background:#fff;color:#263b4e}.sn-field textarea{min-height:88px;resize:vertical}.sn-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:5px}
    .sn-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-top:18px}.sn-card{padding:17px;border:1px solid #e3ebf2;border-radius:15px;background:#fff}.sn-card h3{margin-bottom:7px;font-size:1rem}.sn-card p{font-size:.88rem;line-height:1.6}.sn-card img{width:100%;max-height:170px;object-fit:cover;border-radius:10px;margin-bottom:10px}.sn-chip{display:inline-block;margin:7px 5px 0 0;padding:4px 9px;border-radius:20px;background:#eaf5fc;color:#17649a;font-size:.75rem;font-weight:700}.sn-empty{padding:22px;text-align:center;color:#718397;border:1px dashed #d8e5ef;border-radius:14px}.sn-result-count{margin-top:14px;color:#718397;font-size:.85rem}
    .sn-inline-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.sn-danger{color:#b44949!important}
  `;
  document.head.appendChild(style);

  function openModal(title, body, onSubmit) {
    closeModal();
    const backdrop = document.createElement("div");
    backdrop.className = "sn-modal-backdrop";
    backdrop.innerHTML = `<section class="sn-modal" role="dialog" aria-modal="true"><div class="sn-modal-head"><h2>${esc(title)}</h2><button class="sn-close" type="button" aria-label="Close">×</button></div>${body}</section>`;
    document.body.appendChild(backdrop);
    backdrop.addEventListener("click", e => { if (e.target === backdrop || e.target.closest(".sn-close")) closeModal(); });
    const form = $("form", backdrop);
    form?.addEventListener("submit", async e => { e.preventDefault(); await onSubmit(new FormData(form), form); });
    $("input,textarea,select,button", backdrop)?.focus();
  }
  function closeModal(){ $(".sn-modal-backdrop")?.remove(); }
  const field = (label, name, placeholder = "", type = "text", required = false) => `<div class="sn-field"><label>${esc(label)}</label><input name="${name}" type="${type}" placeholder="${esc(placeholder)}" ${required ? "required" : ""}></div>`;
  const area = (label, name, placeholder = "") => `<div class="sn-field"><label>${esc(label)}</label><textarea name="${name}" placeholder="${esc(placeholder)}"></textarea></div>`;
  const actions = `<div class="sn-actions"><button type="button" class="btn btn-outline" data-sn-cancel>Cancel</button><button class="btn btn-primary" type="submit">Save</button></div>`;
  const bindCancel = () => $("[data-sn-cancel]")?.addEventListener("click", closeModal);

  // Profile editing
  function renderProfile() {
    const user = currentUser(); if (!user) return;
    let profile = {};
    try { profile = JSON.parse(localStorage.getItem(`skillnet_demo_profile_${user.id}`) || "{}"); } catch {}
    const display = profile.fullName || user.name || user.username;
    const target = $("#page-profile .profile-panel");
    if (target) {
      const p = target.querySelector("p"); if (p) p.textContent = [profile.location || "Location not added", profile.languages || ""].filter(Boolean).join(" · ");
      const h = target.querySelector("h2"); if (h) h.textContent = display;
      const bio = target.querySelector(".sn-profile-bio");
      if (bio) bio.textContent = profile.bio || "Add a short introduction to your profile.";
      else if (p) p.insertAdjacentHTML("afterend", `<p class="sn-profile-bio">${esc(profile.bio || "Add a short introduction to your profile.")}</p>`);
    }
  }
  function editProfile() {
    const user = currentUser(); if (!user) return;
    let p = {}; try { p = JSON.parse(localStorage.getItem(`skillnet_demo_profile_${user.id}`) || "{}"); } catch {}
    const body = `<form class="sn-form">
      <div class="sn-field"><label>Profile photo (optional)</label><input name="avatarFile" type="file" accept="image/png,image/jpeg,image/webp"><small>JPG, PNG, or WebP. Maximum 1 MB. Leave empty to keep your current photo.</small><div class="sn-photo-preview" style="display:flex;align-items:center;gap:12px;margin-top:8px"><div class="sn-photo-circle" style="width:64px;height:64px;border-radius:50%;background:#dff0fa center/cover no-repeat;display:grid;place-items:center;font-weight:800;color:#245b91">${esc((p.fullName || user.name || user.username || "S").charAt(0).toUpperCase())}</div><span class="sn-photo-hint">Current profile photo</span></div><button type="button" class="text-button" data-remove-avatar>Remove photo</button></div>
      ${field("Full name","fullName","Your name", "text", true)}${field("Location","location","City, country")}${field("Languages","languages","Indonesian, English")}${area("About me","bio","Tell others about yourself")}${actions}</form>`;
    openModal("Edit my profile", body, async fd => {
      const file = fd.get("avatarFile");
      let avatar = p.avatar || "";
      if (file && file.size) {
        if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { alertMsg("Gunakan foto JPG, PNG, atau WebP."); return; }
        if (file.size > 1024 * 1024) { alertMsg("Ukuran foto maksimal 1 MB untuk demo ini."); return; }
        avatar = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
      }
      const updated = {...p, avatar, fullName: fd.get("fullName").trim(), location: fd.get("location").trim(), languages: fd.get("languages").trim(), bio: fd.get("bio").trim()};
      localStorage.setItem(`skillnet_demo_profile_${user.id}`, JSON.stringify(updated));
      const users = JSON.parse(localStorage.getItem("skillnet_demo_users") || "[]");
      const idx = users.findIndex(x => x.id === user.id); if (idx >= 0) { users[idx].name = updated.fullName || users[idx].name; localStorage.setItem("skillnet_demo_users", JSON.stringify(users)); }
      $("#sidebar-user-name") && ($("#sidebar-user-name").textContent = updated.fullName || user.name);
      $("#welcome-name") && ($("#welcome-name").textContent = (updated.fullName || user.name).trim().split(/\s+/)[0]);
      // Update avatar elements locally; refreshUserInterface lives in the auth module scope.
      const initial = (updated.fullName || user.name || "S").trim().charAt(0).toUpperCase();
      [$(".sidebar-profile .profile-avatar"), $(".topbar-avatar"), $(".profile-avatar-large")].forEach(el => {
        if (!el) return;
        el.textContent = updated.avatar ? "" : initial;
        el.style.backgroundImage = updated.avatar ? `url("${updated.avatar}")` : "";
        el.style.backgroundSize = updated.avatar ? "cover" : "";
        el.style.backgroundPosition = updated.avatar ? "center" : "";
      });
      renderProfile(); closeModal(); alertMsg("Profil berhasil diperbarui.");
    });
    const f = $(".sn-modal form");
    ["fullName","location","languages","bio"].forEach(n => { const el = $(`[name="${n}"]`, f); if (el) el.value = n === "fullName" ? (p.fullName || user.name || "") : (p[n] || ""); });
    const preview = $(".sn-photo-circle", f);
    if (preview && p.avatar) { preview.style.backgroundImage = `url("${p.avatar}")`; preview.textContent = ""; }
    const fileInput = $('[name="avatarFile"]', f);
    fileInput?.addEventListener("change", () => {
      const file = fileInput.files?.[0]; if (!file || !preview) return;
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader(); reader.onload = () => { preview.style.backgroundImage = `url("${reader.result}")`; preview.textContent = ""; }; reader.readAsDataURL(file);
    });
    $("[data-remove-avatar]", f)?.addEventListener("click", () => { p.avatar = ""; if (preview) { preview.style.backgroundImage = ""; preview.textContent = (p.fullName || user.name || "S").charAt(0).toUpperCase(); } if (fileInput) fileInput.value = ""; });
    bindCancel();
  }

  // Skills
  function renderSkills() {
    const panels = $$("#page-my-skills .two-panel > .panel");
    ["teach","learn"].forEach((type, i) => {
      const panel = panels[i]; if (!panel) return;
      const items = read("skills").filter(x => x.type === type);
      const old = panel.querySelector(".sn-skill-list"); old?.remove();
      const empty = panel.querySelector(".empty-state"); if (empty) empty.style.display = items.length ? "none" : "block";
      const list = document.createElement("div"); list.className = "sn-skill-list sn-list";
      list.innerHTML = items.map(item => `<article class="sn-card"><h3>${esc(item.name)}</h3><p>${esc(item.level || "Level not set")}</p><div class="sn-inline-actions"><button class="text-button" type="button" data-edit-skill="${esc(item.id)}">Edit</button><button class="text-button sn-danger" type="button" data-remove-skill="${esc(item.id)}">Remove</button></div></article>`).join("");
      panel.appendChild(list);
    });
  }
  function addSkill(type, existing = null) {
    const body = `<form class="sn-form">${field("Skill name","name","e.g. Graphic design", "text", true)}<div class="sn-field"><label>Experience level</label><select name="level"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></div>${actions}</form>`;
    openModal(existing ? "Edit skill" : (type === "teach" ? "Add a skill you can teach" : "Add a skill you want to learn"), body, fd => {
      const name = fd.get("name").trim(); if (!name) return;
      const list = read("skills");
      if (existing) { const item = list.find(x => x.id === existing.id); if (item) { item.name = name; item.level = fd.get("level"); } }
      else list.push({id: crypto.randomUUID?.() || String(Date.now()), name, level: fd.get("level"), type});
      write("skills", list); renderSkills(); closeModal();
    });
    const form = $(".sn-modal form"); if (existing && form) { form.elements.name.value = existing.name; form.elements.level.value = existing.level || "Beginner"; }
    bindCancel();
  }

  // Portfolio, image is optional and stored locally as a small data URL.
  function renderPortfolio() {
    const panel = $("#page-portfolio .panel"); if (!panel) return;
    const items = read("portfolio");
    panel.querySelector(".sn-portfolio-list")?.remove();
    const empty = panel.querySelector(".empty-state"); if (empty) empty.style.display = items.length ? "none" : "block";
    const list = document.createElement("div"); list.className = "sn-portfolio-list sn-list";
    list.innerHTML = items.map(item => `<article class="sn-card">${item.image ? `<img src="${item.image}" alt="${esc(item.title)}">` : ""}<h3>${esc(item.title)}</h3><p>${esc(item.description || "No description added.")}</p>${item.link ? `<p><a href="${esc(item.link)}" target="_blank" rel="noopener">Open project ↗</a></p>` : ""}<div class="sn-inline-actions"><button class="text-button" type="button" data-edit-project="${esc(item.id)}">Edit</button><button class="text-button sn-danger" type="button" data-remove-project="${esc(item.id)}">Remove project</button></div></article>`).join("");
    panel.appendChild(list);
  }
  function addProject(existing = null) {
    const body = `<form class="sn-form">${field("Project title","title","e.g. SkillNet website", "text", true)}${area("Description","description","What is this project about?")}${field("Project link (optional)","link","https://...") }<div class="sn-field"><label>Project photo (optional)</label><input name="image" type="file" accept="image/*"><small>Optional. Use an image under 1.5 MB for this local demo.</small></div>${actions}</form>`;
    openModal(existing ? "Edit portfolio project" : "Add portfolio project", body, async (fd, form) => {
      const title = fd.get("title").trim(); if (!title) return;
      const file = fd.get("image"); let image = "";
      if (file && file.size) {
        if (!file.type.startsWith("image/")) { alertMsg("Pilih file gambar."); return; }
        if (file.size > 1.5 * 1024 * 1024) { alertMsg("Ukuran foto maksimal 1,5 MB untuk demo ini."); return; }
        image = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
      }
      let safeLink = fd.get("link").trim();
      if (safeLink) {
        try { const parsed = new URL(safeLink); if (!["http:","https:"].includes(parsed.protocol)) throw new Error("protocol"); safeLink = parsed.href; }
        catch { alertMsg("Tautan harus menggunakan alamat https:// atau http:// yang valid."); return; }
      }
      const items = read("portfolio");
      if (existing) { const item = items.find(x => x.id === existing.id); if (item) Object.assign(item, {title, description:fd.get("description").trim(), link:safeLink, image:image || item.image || ""}); }
      else items.unshift({id: crypto.randomUUID?.() || String(Date.now()), title, description: fd.get("description").trim(), link:safeLink, image});
      try { write("portfolio", items); renderPortfolio(); closeModal(); } catch { alertMsg("Penyimpanan penuh. Coba foto yang lebih kecil."); }
    });
    const form = $(".sn-modal form"); if (existing && form) { form.elements.title.value=existing.title; form.elements.description.value=existing.description||""; form.elements.link.value=existing.link||""; }
    bindCancel();
  }

  // Sessions
  function renderSessions() {
    const panel = $("#page-sessions .panel"); if (!panel) return;
    const items = read("sessions");
    panel.querySelector(".sn-session-list")?.remove();
    const empty = panel.querySelector(".empty-state"); if (empty) empty.style.display = items.length ? "none" : "block";
    const list = document.createElement("div"); list.className = "sn-session-list sn-list";
    list.innerHTML = items.map(item => `<article class="sn-card"><h3>${esc(item.title)}</h3><p>${esc(item.date)} · ${esc(item.time)}</p><p>${esc(item.method)}${item.partner ? ` · ${esc(item.partner)}` : ""}</p><p>${esc(item.notes || "No notes")}</p><div class="sn-inline-actions"><button class="text-button" type="button" data-edit-session="${esc(item.id)}">Edit</button><button class="text-button sn-danger" type="button" data-remove-session="${esc(item.id)}">Cancel session</button></div></article>`).join("");
    panel.appendChild(list);
  }
  function createSession(existing = null) {
    const today = new Date().toISOString().slice(0,10);
    const body = `<form class="sn-form">${field("Session title","title","e.g. Beginner English exchange", "text", true)}${field("Date","date","","date",true)}${field("Time","time","","time",true)}${field("Partner name (optional)","partner","Partner name") }<div class="sn-field"><label>Meeting method</label><select name="method"><option>Online</option><option>Offline</option></select></div>${area("Notes (optional)","notes","Topic or meeting details")}${actions}</form>`;
    openModal(existing ? "Edit learning session" : "Create learning session", body, fd => {
      if (fd.get("date") < today) { alertMsg("Pilih tanggal hari ini atau setelahnya."); return; }
      const items = read("sessions");
      const data = {title:fd.get("title").trim(), date:fd.get("date"), time:fd.get("time"), partner:fd.get("partner").trim(), method:fd.get("method"), notes:fd.get("notes").trim()};
      if (existing) { const item=items.find(x=>x.id===existing.id); if(item) Object.assign(item,data); }
      else items.push({id: crypto.randomUUID?.() || String(Date.now()), ...data});
      write("sessions", items); renderSessions(); closeModal();
    });
    const dateInput = $('[name="date"]'); if (dateInput) dateInput.min = today;
    const form = $(".sn-modal form"); if (existing && form) Object.entries(existing).forEach(([k,v])=>{ if(form.elements[k]) form.elements[k].value=v; });
    bindCancel();
  }

  function renderRequests() {
    const panels = $$("#page-requests .two-panel > .panel");
    const sent = read("requests");
    const incoming = read("incomingRequests");
    [incoming, sent].forEach((items, i) => {
      const panel = panels[i]; if (!panel) return;
      panel.querySelector(".sn-request-list")?.remove();
      const empty = panel.querySelector(".empty-state"); if (empty) empty.style.display = items.length ? "none" : "block";
      const list = document.createElement("div"); list.className = "sn-request-list sn-list";
      list.innerHTML = items.map(item => `<article class="sn-card"><h3>${esc(item.name)}</h3><p>Request ${esc(String(item.status || "Pending").toLowerCase())}</p><small>${new Date(item.createdAt || Date.now()).toLocaleDateString()}</small>${i === 0 && item.status === "Pending" ? `<div class="sn-inline-actions"><button class="btn btn-primary btn-small" data-request-action="accept" data-request-id="${esc(item.id)}">Accept</button><button class="btn btn-outline btn-small" data-request-action="decline" data-request-id="${esc(item.id)}">Decline</button></div>` : ""}</article>`).join("");
      panel.appendChild(list);
      const count = panel.querySelector(".count-pill"); if (count) count.textContent = String(items.length);
    });
  }

  function notifyLocal(message) {
    const list = read("notifications");
    list.unshift({id:crypto.randomUUID?.()||String(Date.now()), message, createdAt:new Date().toISOString(), read:false});
    write("notifications", list.slice(0,50));
    renderNotifications();
  }

  function renderDashboard() {
    const skills=read("skills"), sessions=read("sessions"), portfolio=read("portfolio"), requests=read("requests");
    const stats=$$("#page-dashboard .stat-card strong");
    [skills.filter(x=>x.type==="teach").length, requests.length, sessions.length, portfolio.length].forEach((n,i)=>{if(stats[i])stats[i].textContent=String(n).padStart(2,"0");});
    const progress = Math.min(100, sessions.length * 10 + portfolio.length * 5 + skills.length * 3);
    const ring=$("#page-dashboard .progress-ring"); if(ring) ring.textContent=`${progress}%`;
    const ringCopy=$("#page-dashboard .progress-empty strong"); if(ringCopy) ringCopy.textContent=progress ? "You are building momentum." : "Your journey starts here.";
    const ringText=$("#page-dashboard .progress-empty p"); if(ringText) ringText.textContent=progress ? "Keep adding skills, projects, and learning sessions." : "Add a skill or schedule a session to begin.";
  }

  function renderNotifications() {
    const panel=$("#page-notifications .panel"); if(!panel)return;
    const items=read("notifications");
    panel.querySelector(".sn-notification-list")?.remove();
    const empty=panel.querySelector(".empty-state"); if(empty)empty.style.display=items.length?"none":"block";
    const list=document.createElement("div"); list.className="sn-notification-list sn-list";
    list.innerHTML=items.map(x=>`<article class="sn-card"><p>${esc(x.message)}</p><small>${new Date(x.createdAt).toLocaleString()}</small></article>`).join("");
    panel.appendChild(list);
  }

  function renderCommunityPages() {
    const progressPanel=$("#page-progress .panel");
    if(progressPanel){
      const skills=read("skills"), sessions=read("sessions"), portfolio=read("portfolio");
      progressPanel.querySelector(".sn-progress-content")?.remove();
      const content=document.createElement("div"); content.className="sn-progress-content sn-list";
      const pct=Math.min(100,skills.length*8+sessions.length*12+portfolio.length*8);
      content.innerHTML=`<article class="sn-card"><h3>${pct}% learning activity</h3><div class="sn-progress-track"><span style="width:${pct}%"></span></div><p>Demo progress estimate based on your saved skills, sessions, and portfolio projects.</p></article><div class="sn-list"><article class="sn-card"><h3>${skills.length} skills</h3><p>Skills added to your profile</p></article><article class="sn-card"><h3>${sessions.length} sessions</h3><p>Learning sessions scheduled</p></article><article class="sn-card"><h3>${portfolio.length} projects</h3><p>Portfolio projects added</p></article></div>`;
      progressPanel.appendChild(content);
    }
    const achievementsPanel=$("#page-achievements .panel");
    if(achievementsPanel){
      const count=read("skills").length+read("sessions").length+read("portfolio").length;
      achievementsPanel.querySelector(".sn-achievement-list")?.remove();
      const empty=achievementsPanel.querySelector(".empty-state"); if(empty)empty.style.display=count?"none":"block";
      const items=[{title:"First skill added",ok:read("skills").length>0,desc:"Add a skill you can teach or want to learn."},{title:"First learning session",ok:read("sessions").length>0,desc:"Schedule your first knowledge exchange."},{title:"First portfolio project",ok:read("portfolio").length>0,desc:"Showcase something you have created."}];
      const list=document.createElement("div");list.className="sn-achievement-list sn-list";
      list.innerHTML=items.map(x=>`<article class="sn-card"><h3>${x.ok?"✦":"○"} ${x.title}</h3><p>${x.desc}</p><span class="sn-chip">${x.ok?"Unlocked":"In progress"}</span></article>`).join("");
      achievementsPanel.appendChild(list);
    }
  }

  function openChat(name) {
    const all=read("chats"), conversation=all.find(x=>x.name===name)||{name,messages:[]};
    const body=`<div class="sn-chat-log">${conversation.messages.map(m=>`<div class="sn-chat-bubble ${m.mine?"mine":""}"><p>${esc(m.text)}</p><small>${new Date(m.at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</small></div>`).join("") || '<p class="sn-empty">Start the conversation with a friendly introduction.</p>'}</div><form class="sn-form sn-chat-form"><div class="sn-field"><label>Message to ${esc(name)}</label><input name="message" placeholder="Write a message..." required maxlength="500"></div><div class="sn-actions"><button type="button" class="btn btn-outline" data-sn-cancel>Close</button><button class="btn btn-primary" type="submit">Send message</button></div></form>`;
    openModal(`Chat · ${name}`,body,fd=>{const text=fd.get("message").trim();if(!text)return;const chats=read("chats");let c=chats.find(x=>x.name===name);if(!c){c={name,messages:[]};chats.push(c);}c.messages.push({text,mine:true,at:new Date().toISOString()});write("chats",chats);notifyLocal(`Message sent to ${name} in the local demo.`);closeModal();openChat(name);});
    bindCancel();
  }

  function renderMessages() {
    const panel=$("#page-messages .panel"); if(!panel)return;
    const names=[...new Set([...read("requests").map(x=>x.name),...read("chats").map(x=>x.name)])];
    panel.querySelector(".sn-message-list")?.remove();
    const empty=panel.querySelector(".empty-state");if(empty)empty.style.display=names.length?"none":"block";
    const list=document.createElement("div");list.className="sn-message-list sn-list";
    list.innerHTML=names.map(name=>`<article class="sn-card"><h3>${esc(name)}</h3><p>Local demo conversation</p><button class="btn btn-outline btn-small" type="button" data-open-chat="${esc(name)}">Open chat</button></article>`).join("");
    panel.appendChild(list);
  }

  // Partner discovery uses clearly labelled sample profiles until a real backend exists.
  const demoPartners = [
    {name:"Alya Putri", location:"Indonesia", teaches:["Graphic Design","Canva","Illustration"], learns:["English","Photography"], level:"Intermediate", method:"Online"},
    {name:"Daniel Lee", location:"Singapore", teaches:["English","Web Development","HTML"], learns:["UI Design","Indonesian"], level:"Advanced", method:"Online"},
    {name:"Mika Tanaka", location:"Japan", teaches:["Photography","Video Editing"], learns:["Graphic Design","English"], level:"Beginner", method:"Online and offline"},
    {name:"Rafi Pratama", location:"Indonesia", teaches:["JavaScript","Web Development"], learns:["Photography","Public Speaking"], level:"Intermediate", method:"Offline"}
  ];
  function renderPartners(query = "", level = "All levels") {
    const panel = $("#page-find-partners .panel"); if (!panel) return;
    const search = query.toLowerCase();
    const matches = demoPartners.filter(p => (level === "All levels" || p.level === level) && (!search || [p.name,p.location,...p.teaches,...p.learns].join(" ").toLowerCase().includes(search)));
    const wanted=read("skills").filter(x=>x.type==="learn").map(x=>x.name.toLowerCase());
    matches.sort((a,b)=>{
      const score=p=>p.teaches.filter(x=>wanted.some(w=>x.toLowerCase().includes(w)||w.includes(x.toLowerCase()))).length;
      return score(b)-score(a);
    });
    panel.querySelector(".sn-partner-results")?.remove();
    const results = document.createElement("div"); results.className = "sn-partner-results";
    results.innerHTML = `<p class="sn-result-count">${matches.length} sample profiles · Demo data, not real registered members</p><div class="sn-list">${matches.map((p,i) => `<article class="sn-card"><h3>${esc(p.name)}</h3><p>⌖ ${esc(p.location)} · ${esc(p.level)}</p><p><strong>Can teach</strong><br>${p.teaches.map(x=>`<span class="sn-chip">${esc(x)}</span>`).join("")}</p><p style="margin-top:9px"><strong>Wants to learn</strong><br>${p.learns.map(x=>`<span class="sn-chip">${esc(x)}</span>`).join("")}</p><p style="margin-top:8px">${esc(p.method)}</p><div class="sn-inline-actions"><button class="btn btn-outline btn-small" type="button" data-connect-partner="${i}">Send exchange request</button><button class="btn btn-primary btn-small" type="button" data-open-chat="${esc(p.name)}">Message</button></div></article>`).join("") || `<div class="sn-empty">No sample profiles match. Try another skill or level.</div>`}</div>`;
    panel.appendChild(results);
  }

  // English / Indonesian text switch for the main app UI.
  const translations = {
    "Dashboard":"Dasbor","Find partners":"Cari Partner","My skills":"Keahlianku","Exchange requests":"Permintaan Pertukaran","Sessions":"Sesi","Messages":"Pesan","Progress":"Progres","Portfolio":"Portofolio","My profile":"Profil Saya","Achievements":"Pencapaian","Notifications":"Notifikasi","Settings":"Pengaturan","YOUR LEARNING SPACE":"RUANG BELAJARMU","Welcome back, ":"Selamat datang kembali, ","Find your learning partner.":"Temukan partner belajarmu.","My skills.":"Keahlianku.","Learning sessions.":"Sesi belajar.","My portfolio.":"Portofolioku.","Keep your information clear so people can get to know you.":"Lengkapi informasimu agar orang lain mengenalmu.","Show what you can teach and what you are excited to learn.":"Tampilkan keahlian yang bisa kamu ajarkan dan ingin kamu pelajari.","Plan your online or offline knowledge exchange.":"Rencanakan pertukaran pengetahuan secara online atau offline.","Collect projects and work that represent your skills.":"Kumpulkan proyek dan karya yang menunjukkan keahlianmu.","My work":"Karyaku","A space for your projects and creations.":"Tempat untuk proyek dan kreasimu.","＋ Add project":"＋ Tambah proyek","＋ Add skill":"＋ Tambah keahlian","＋ Create session":"＋ Buat sesi","Edit profile":"Edit profil","Language":"Bahasa","Choose your preferred language.":"Pilih bahasa yang kamu inginkan.","Learning preference":"Preferensi belajar","Choose how you prefer to meet.":"Pilih cara belajar yang kamu sukai.","Account":"Akun","Manage your sign-in and profile details.":"Kelola login dan detail profilmu.","Save":"Simpan","Cancel":"Batal","Search":"Cari","Smart matching":"Pencocokan cerdas","Manual search":"Pencarian manual","Skills I can teach":"Keahlian yang bisa kuajarkan","Skills I want to learn":"Keahlian yang ingin kupelajari","Upcoming sessions":"Sesi mendatang","No sessions scheduled":"Belum ada sesi terjadwal","Your work deserves to be seen.":"Karyamu layak untuk ditampilkan.","Your learning wishlist is empty":"Daftar keinginan belajarmu masih kosong","No teaching skills yet":"Belum ada keahlian untuk diajarkan"
  };
  function applyLanguage(lang) {
    localStorage.setItem(key("language"), lang);
    document.documentElement.lang = lang === "id" ? "id" : "en";
    // Translate exact standalone text nodes to avoid changing markup or user-entered data.
    const walker = document.createTreeWalker(document.querySelector("#screen-app") || document.body, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const original = node.nodeValue;
      if (lang === "id") {
        const trimmed = original.trim(); if (translations[trimmed]) node.nodeValue = original.replace(trimmed, translations[trimmed]);
      } else {
        const reverse = Object.fromEntries(Object.entries(translations).map(([a,b]) => [b,a]));
        const trimmed = original.trim(); if (reverse[trimmed]) node.nodeValue = original.replace(trimmed, reverse[trimmed]);
      }
    });
    const title = $("#page-title");
    if (title) { const page = title.textContent.trim(); const reverse = Object.fromEntries(Object.entries(translations).map(([a,b]) => [b,a])); title.textContent = lang === "id" ? (translations[page] || page) : (reverse[page] || page); }
  }

  // Attach working handlers to buttons that were previously decorative.
  document.addEventListener("click", event => {
    const target = event.target.closest("button"); if (!target) return;
    if (target.closest("#page-my-skills") && (target.textContent.includes("Add skill") || target.textContent.includes("Tambah keahlian"))) {
      const panel = target.closest(".panel"); const type = $$("#page-my-skills .panel").indexOf(panel) === 0 ? "teach" : "learn"; addSkill(type); return;
    }
    if (target.closest("#page-portfolio") && (target.textContent.includes("Add project") || target.textContent.includes("Tambah proyek"))) { addProject(); return; }
    if (target.closest("#page-profile") && (target.textContent.includes("Edit profile") || target.textContent.includes("Edit profil"))) { editProfile(); return; }
    if (target.closest("#page-settings") && target.textContent.includes("Manage account")) {
      const user=currentUser(); if(!user)return;
      openModal("Account details", `<div class="sn-card"><h3>${esc(user.name || user.username)}</h3><p>${esc(user.email)}</p><p><small>Local demo account · Password reset and email verification require a backend service.</small></p></div><div class="sn-actions"><button type="button" class="btn btn-outline" data-sn-cancel>Close</button><button type="button" class="btn btn-primary" data-account-logout>Log out</button></div>`, ()=>{});
      $ ("[data-account-logout]")?.addEventListener("click",()=>{sessionStorage.removeItem("skillnet_demo_session");closeModal();document.querySelector('[data-go="home"].signout-link')?.click();});
      bindCancel(); return;
    }
    if (target.closest("#page-sessions") && (target.textContent.includes("Create session") || target.textContent.includes("Buat sesi"))) { createSession(); return; }
    const editSkill = target.dataset.editSkill;
    if (editSkill) { const item=read("skills").find(x=>x.id===editSkill); if(item) addSkill(item.type,item); return; }
    const removeSkill = target.dataset.removeSkill;
    if (removeSkill) { write("skills", read("skills").filter(x => x.id !== removeSkill)); renderSkills(); }
    const editProject = target.dataset.editProject;
    if (editProject) { const item=read("portfolio").find(x=>x.id===editProject); if(item) addProject(item); return; }
    const editSession = target.dataset.editSession;
    if (editSession) { const item=read("sessions").find(x=>x.id===editSession); if(item) createSession(item); return; }
    const requestAction = target.dataset.requestAction;
    if (requestAction) { const items=read("incomingRequests"); const item=items.find(x=>x.id===target.dataset.requestId); if(item){ item.status=requestAction === "accept" ? "Accepted" : "Declined"; write("incomingRequests",items); renderRequests(); notifyLocal(`Request ${item.status.toLowerCase()}.`); } return; }
    const removeProject = target.dataset.removeProject;
    if (removeProject) { write("portfolio", read("portfolio").filter(x => x.id !== removeProject)); renderPortfolio(); }
    const removeSession = target.dataset.removeSession;
    if (removeSession) { write("sessions", read("sessions").filter(x => x.id !== removeSession)); renderSessions(); }
    if(target.dataset.accountLogout){sessionStorage.removeItem("skillnet_demo_session");closeModal();window.location.hash="#home";window.location.reload();return;}
    const chatName=target.dataset.openChat;
    if(chatName){openChat(chatName);return;}
    const connect = target.dataset.connectPartner;
    if (connect !== undefined) { const p = demoPartners[Number(connect)]; const requests = read("requests"); if (!requests.some(x=>x.name===p.name && x.status==="Sent")) { requests.push({id:crypto.randomUUID?.()||String(Date.now()),name:p.name,status:"Sent",createdAt:new Date().toISOString()}); write("requests", requests); notifyLocal(`Exchange request sent to ${p.name}.`); } renderRequests(); target.disabled = true; target.textContent = "Request sent"; alertMsg(`Demo request sent to ${p.name}.`); }
    if (target.dataset.page) setTimeout(() => { renderSkills(); renderPortfolio(); renderSessions(); renderProfile(); renderRequests(); renderDashboard(); renderCommunityPages(); renderNotifications(); renderMessages(); if (target.dataset.page === "find-partners") renderPartners(); }, 0);
  });

  // Search / filter partners
  const partnerPanel = $("#page-find-partners .panel");
  if (partnerPanel) {
    const searchInput = $(".search-controls input", partnerPanel);
    const levelSelect = $(".search-controls select", partnerPanel);
    const searchButton = $(".search-controls button", partnerPanel);
    const runSearch = () => renderPartners(searchInput?.value || "", levelSelect?.value || "All levels");
    searchButton?.addEventListener("click", runSearch);
    searchInput?.addEventListener("keydown", e => { if (e.key === "Enter") runSearch(); });
    levelSelect?.addEventListener("change", runSearch);
    $$(".tab-button", partnerPanel).forEach(btn => btn.addEventListener("click", () => {
      $$(".tab-button", partnerPanel).forEach(x => x.classList.toggle("is-selected", x === btn));
      if (searchInput) searchInput.placeholder = btn.textContent.includes("Manual") ? "Search people or skills..." : "Search a skill, e.g. UI design";
    }));
  }

  // Settings selectors
  const settingsSelects = $$("#page-settings .settings-row select");
  if (settingsSelects[0]) {
    const savedLang = localStorage.getItem(key("language")) || "en";
    settingsSelects[0].value = savedLang === "id" ? "Bahasa Indonesia" : "English";
    applyLanguage(savedLang);
    settingsSelects[0].addEventListener("change", () => applyLanguage(settingsSelects[0].value === "Bahasa Indonesia" ? "id" : "en"));
  }
  if (settingsSelects[1]) {
    const activeUser=currentUser();
    if(activeUser){ try { const pref=JSON.parse(localStorage.getItem(`skillnet_demo_profile_${activeUser.id}`)||"{}").method; if(pref) settingsSelects[1].value=pref; } catch {} }
    settingsSelects[1].addEventListener("change", () => {
      const user = currentUser(); if (!user) return;
      let p = {}; try { p = JSON.parse(localStorage.getItem(`skillnet_demo_profile_${user.id}`) || "{}"); } catch {}
      p.method = settingsSelects[1].value; localStorage.setItem(`skillnet_demo_profile_${user.id}`, JSON.stringify(p));
      alertMsg("Learning preference saved.");
    });
  }

  renderSkills(); renderPortfolio(); renderSessions(); renderProfile(); renderRequests(); renderDashboard(); renderCommunityPages(); renderNotifications(); renderMessages();
  document.addEventListener("submit", event => {
    if(event.target.matches("#login-form,#profile-setup-form")) setTimeout(()=>{renderSkills();renderPortfolio();renderSessions();renderProfile();renderRequests();renderDashboard();renderCommunityPages();renderNotifications();renderMessages();},180);
  });
})();