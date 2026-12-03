/* =========================================================
   SKILLNET — FRONT-END JAVASCRIPT (DEMO VERSION)
   Handles screen navigation, demo registration/login,
   profile setup, app-page navigation, and logout.
   Real authentication requires a secure backend.
   ========================================================= */

(() => {
  "use strict";

  const STORAGE_USERS = "skillnet_demo_users";
  const STORAGE_SESSION = "skillnet_demo_session";
  const STORAGE_PROFILE_PREFIX = "skillnet_demo_profile_";

  const screenNames = ["home", "login", "register", "setup", "forgot", "app"];
  const pageTitles = {
    dashboard: "Dashboard",
    "find-partners": "Find partners",
    "my-skills": "My skills",
    requests: "Exchange requests",
    sessions: "Learning sessions",
    messages: "Messages",
    progress: "Learning progress",
    portfolio: "My portfolio",
    profile: "My profile",
    achievements: "Achievements",
    notifications: "Notifications",
    settings: "Settings"
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function readUsers() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_USERS) || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(STORAGE_USERS, JSON.stringify(users));
  }

  function getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_SESSION) || "null");
    } catch {
      return null;
    }
  }

  function setSession(userId) {
    sessionStorage.setItem(STORAGE_SESSION, JSON.stringify({ userId }));
  }

  function clearSession() {
    sessionStorage.removeItem(STORAGE_SESSION);
  }

  function getCurrentUser() {
    const session = getSession();
    if (!session?.userId) return null;
    return readUsers().find(user => user.id === session.userId) || null;
  }

  function getProfile(userId) {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_PROFILE_PREFIX + userId) || "{}");
    } catch {
      return {};
    }
  }

  function saveProfile(userId, profile) {
    localStorage.setItem(STORAGE_PROFILE_PREFIX + userId, JSON.stringify(profile));
  }

  function showScreen(name, options = {}) {
    if (!screenNames.includes(name)) name = "home";

    // The private app is never opened without a valid demo session.
    if (name === "app" && !getCurrentUser()) name = "login";

    $$(".screen").forEach(screen => {
      screen.classList.toggle("is-active", screen.dataset.screen === name);
    });

    if (name === "app") {
      showAppPage(options.page || "dashboard");
      refreshUserInterface();
    }

    if (name === "setup") {
      const user = getCurrentUser();
      if (!user) {
        name = "login";
        $$(".screen").forEach(screen => {
          screen.classList.toggle("is-active", screen.dataset.screen === name);
        });
      }
    }

    if (options.updateHash !== false) {
      history.replaceState(null, "", `#${name}`);
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function showAppPage(pageName) {
    const target = $(`[data-app-page="${pageName}"]`);
    if (!target) return;

    $$("[data-app-page]").forEach(page => {
      page.classList.toggle("is-active", page === target);
    });

    $$("[data-page]").forEach(button => {
      if (button.classList.contains("side-link")) {
        button.classList.toggle("is-current", button.dataset.page === pageName);
        if (button.dataset.page === pageName) {
          button.setAttribute("aria-current", "page");
        } else {
          button.removeAttribute("aria-current");
        }
      }
    });

    const title = $("#page-title");
    if (title) title.textContent = pageTitles[pageName] || "SkillNet";

    history.replaceState(null, "", `#${pageName}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function refreshUserInterface() {
    const user = getCurrentUser();
    if (!user) return;

    const profile = getProfile(user.id);
    const displayName = profile.fullName || user.name || user.username || "Member";
    const firstName = displayName.trim().split(/\s+/)[0];
    const initial = displayName.trim().charAt(0).toUpperCase() || "S";

    const welcome = $("#welcome-name");
    const sidebarName = $("#sidebar-user-name");
    const profileName = $("#profile-display-name");
    const sidebarAvatar = $(".sidebar-profile .profile-avatar");
    const topbarAvatar = $(".topbar-avatar");
    const profileAvatar = $(".profile-avatar-large");

    if (welcome) welcome.textContent = firstName;
    if (sidebarName) sidebarName.textContent = displayName;
    if (profileName) profileName.textContent = displayName;
    const photo = profile.avatar || "";
    [sidebarAvatar, topbarAvatar, profileAvatar].forEach(el => {
      if (!el) return;
      el.textContent = "";
      el.style.backgroundImage = photo ? `url("${photo}")` : "";
      el.style.backgroundSize = photo ? "cover" : "";
      el.style.backgroundPosition = photo ? "center" : "";
      el.style.backgroundRepeat = photo ? "no-repeat" : "";
      if (!photo) el.textContent = initial;
      el.setAttribute("aria-label", photo ? `${displayName} profile photo` : `${displayName} avatar`);
    });

    const profileParagraph = profileName?.parentElement?.querySelector("p");
    if (profileParagraph) {
      profileParagraph.textContent = [
        "SkillNet member",
        profile.location || "Location not added"
      ].join(" · ");
    }
  }

  async function hashPassword(password) {
    // This hash is only a small improvement for a local demo.
    // It is NOT a replacement for server-side password hashing.
    if (window.crypto?.subtle && window.TextEncoder) {
      const bytes = new TextEncoder().encode(password);
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      return [...new Uint8Array(digest)]
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
    }
    return `demo-${password}`;
  }

  function notify(message) {
    window.alert(message);
  }

  // Navigation buttons: home, login, register, setup, forgot, app.
  document.addEventListener("click", event => {
    const goButton = event.target.closest("[data-go]");
    if (goButton) {
      event.preventDefault();
      const destination = goButton.dataset.go;

      if (destination === "app" && !getCurrentUser()) {
        showScreen("login");
        return;
      }

      if (destination === "home" && goButton.classList.contains("signout-link")) {
        clearSession();
        showScreen("home");
        notify("Kamu sudah logout dari SkillNet.");
        return;
      }

      showScreen(destination);
      return;
    }

    const pageButton = event.target.closest("[data-page]");
    if (pageButton) {
      event.preventDefault();
      if (!getCurrentUser()) {
        showScreen("login");
        notify("Silakan login terlebih dahulu untuk mengakses fitur SkillNet.");
        return;
      }
      showScreen("app", { page: pageButton.dataset.page });
    }
  });

  // Registration: create a local demo account, then move to profile setup.
  const registerForm = $("#register-form");
  registerForm?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!registerForm.reportValidity()) return;

    const name = $("#register-name").value.trim();
    const username = $("#register-username").value.trim();
    const email = $("#register-email").value.trim().toLowerCase();
    const password = $("#register-password").value;
    const confirmPassword = $("#register-confirm").value;

    if (password.length < 8) {
      notify("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      notify("Konfirmasi password belum sama.");
      $("#register-confirm").focus();
      return;
    }

    const users = readUsers();
    const duplicate = users.some(user =>
      String(user.email || "").toLowerCase() === email ||
      String(user.username || "").toLowerCase() === username.toLowerCase()
    );

    if (duplicate) {
      notify("Email atau username sudah terdaftar. Silakan login atau gunakan data lain.");
      return;
    }

    const submitButton = $('button[type="submit"]', registerForm);
    const originalText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";

    try {
      const user = {
        id: (window.crypto?.randomUUID?.() || `user-${Date.now()}-${Math.random().toString(16).slice(2)}`),
        name,
        username,
        email,
        passwordHash: await hashPassword(password),
        createdAt: new Date().toISOString()
      };

      users.push(user);
      saveUsers(users);
      setSession(user.id);
      showScreen("setup");
      notify("Akun demo berhasil dibuat. Sekarang lengkapi profil SkillNet kamu.");
    } catch (error) {
      console.error("Registration error:", error);
      notify("Akun belum berhasil dibuat. Coba lagi.");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalText;
    }
  });

  // Login: match email or username and verify the password hash.
  const loginForm = $("#login-form");
  loginForm?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!loginForm.reportValidity()) return;

    const identity = $("#login-identity").value.trim().toLowerCase();
    const password = $("#login-password").value;
    const user = readUsers().find(item =>
      String(item.email || "").toLowerCase() === identity ||
      String(item.username || "").toLowerCase() === identity
    );

    if (!user) {
      notify("Email/username atau password tidak cocok. Periksa kembali atau buat akun baru.");
      return;
    }

    const currentHash = await hashPassword(password);
    const legacyHash = `demo-${password}`;

    // Support accounts created before switching browser context (e.g. file:// to localhost),
    // where Web Crypto may have been unavailable and the demo fallback was stored.
    const oldPlainPassword = user.password === password;
    if (user.passwordHash !== currentHash && user.passwordHash !== legacyHash && !oldPlainPassword) {
      notify("Email/username atau password tidak cocok. Periksa kembali.");
      return;
    }

    // Upgrade a legacy demo hash to the current hash after a successful login.
    if ((user.passwordHash === legacyHash || oldPlainPassword) && currentHash !== legacyHash) {
      const users = readUsers();
      const index = users.findIndex(item => item.id === user.id);
      if (index !== -1) {
        users[index].passwordHash = currentHash;
        delete users[index].password;
        saveUsers(users);
      }
    }

    setSession(user.id);
    refreshUserInterface();
    showScreen("app", { page: "dashboard" });
    loginForm.reset();
  });

  // Save the profile details collected after first registration.
  const setupForm = $("#profile-setup-form");
  setupForm?.addEventListener("submit", event => {
    event.preventDefault();
    if (!setupForm.reportValidity()) return;

    const user = getCurrentUser();
    if (!user) {
      showScreen("login");
      return;
    }

    const formData = new FormData(setupForm);
    const profile = Object.fromEntries(formData.entries());
    profile.fullName = user.name;
    saveProfile(user.id, profile);
    refreshUserInterface();
    showScreen("app", { page: "dashboard" });
    notify("Profil berhasil disimpan. Selamat datang di SkillNet!");
  });

  // Forgot password is a UI demo only; there is no email service connected.
  const forgotForm = $("#forgot-form");
  forgotForm?.addEventListener("submit", event => {
    event.preventDefault();
    if (!forgotForm.reportValidity()) return;
    notify("Fitur reset password belum terhubung ke layanan email. Untuk demo ini, gunakan akun yang sudah dibuat dan password yang sama.");
    showScreen("login");
  });

  // Keep internal public-page navigation working without opening a new screen.
  $$('.main-nav a, .hero-actions a, a[href="#explore"], a[href="#about"], a[href="#how-it-works"]').forEach(link => {
    link.addEventListener("click", event => {
      const id = link.getAttribute("href");
      const section = id ? $(id) : null;
      if (section && $("#screen-home")?.classList.contains("is-active")) {
        event.preventDefault();
        section.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // Restore the landing screen on refresh; a signed-in user may enter the app.
  // Private pages still require a valid session.
  const initialUser = getCurrentUser();
  const initialHash = window.location.hash.replace("#", "");
  if (initialUser && initialHash === "app") {
    showScreen("app", { page: "dashboard", updateHash: false });
  } else if (initialHash === "login" || initialHash === "register" || initialHash === "forgot") {
    showScreen(initialHash, { updateHash: false });
  } else {
    showScreen("home", { updateHash: false });
  }

  // Ensure all app-only pages are inaccessible before authentication.
  if (!getCurrentUser()) {
    const appScreen = $("#screen-app");
    if (appScreen) appScreen.classList.remove("is-active");
  }
})();