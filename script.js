document.addEventListener("DOMContentLoaded", () => {
  const $ = (q, el=document) => el.querySelector(q);
  const $$ = (q, el=document) => [...el.querySelectorAll(q)];

  const toastEl = $("#toast");
  const card = $("#authCard");
  const views = $$(".view");
  const tabs = $$(".tab");

  // segurança: se faltar algo no HTML, não quebra tudo
  if (!toastEl || !card || views.length === 0 || tabs.length === 0) {
    console.error("Faltando elementos no HTML (ids/classes não batem).");
    return;
  }

  function toast(msg, type="ok") {
    toastEl.textContent = msg;
    toastEl.dataset.type = type;
    toastEl.classList.add("show");
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  function setLoading(form, on) {
    form.classList.toggle("is-loading", !!on);
    const btn = $("button.btn", form);
    if (btn) btn.disabled = !!on;
  }

  function switchView(name) {
    card.classList.remove("shake");
    views.forEach(v => v.classList.toggle("is-active", v.dataset.view === name));
    tabs.forEach(t => {
      const active = t.dataset.view === name;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
    });
    history.replaceState(null, "", name === "register" ? "#register" : "#login");
  }

  tabs.forEach(t => t.addEventListener("click", () => switchView(t.dataset.view)));
  if (location.hash === "#register") switchView("register");

  // show/hide password
  $$("[data-toggle]").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.toggle; // password/confirm
      const input = $(`input[name="${key}"]`, btn.closest("form"));
      if (!input) return;
      input.type = input.type === "password" ? "text" : "password";
      btn.textContent = input.type === "password" ? "👁" : "🙈";
    });
  });

  // Fake Auth (localStorage) - teste
  const DB_KEY = "auth_users_v1";
  const SESSION_KEY = "auth_session_v1";

  const db = {
    load() { try { return JSON.parse(localStorage.getItem(DB_KEY) || "[]"); } catch { return []; } },
    save(users) { localStorage.setItem(DB_KEY, JSON.stringify(users)); }
  };

  function setSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      email: user.email,
      name: user.name,
      at: Date.now()
    }));
  }

  // REGISTER
  const registerForm = $("#registerView");
  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = registerForm.name.value.trim();
    const email = registerForm.email.value.trim().toLowerCase();
    const password = registerForm.password.value;
    const confirm = registerForm.confirm.value;

    if (password !== confirm) {
      card.classList.add("shake");
      toast("As senhas não batem.", "err");
      return;
    }

    const users = db.load();
    if (users.some(u => u.email === email)) {
      card.classList.add("shake");
      toast("Esse email já está cadastrado.", "err");
      return;
    }

    setLoading(registerForm, true);

    // sem delay
    users.push({ name, email, password });
    db.save(users);
    setSession({ name, email });

    setLoading(registerForm, false);
    toast("Conta criada! ✅", "ok");
    location.href = "./app.html";
  });

  // LOGIN
  const loginForm = $("#loginView");
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const email = loginForm.email.value.trim().toLowerCase();
    const password = loginForm.password.value;

    setLoading(loginForm, true);

    // sem delay
    const user = db.load().find(u => u.email === email && u.password === password);

    setLoading(loginForm, false);

    if (!user) {
      card.classList.add("shake");
      toast("Email ou senha inválidos.", "err");
      return;
    }

    setSession(user);
    toast(`Bem-vindo, ${user.name}! ✅`, "ok");
    location.href = "./app.html";
  });

  // links
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-action]");
    if (!a) return;
    e.preventDefault();

    const action = a.dataset.action;
    if (action === "go-register") switchView("register");
    if (action === "go-login") switchView("login");
    if (action === "forgot") toast("Recuperação: ligar no backend depois 😉", "ok");
  });
});
const SESSION_KEY = "auth_session_v1";

function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); }
  catch { return null; }
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

const s = getSession();

if (!s?.email) {
  location.replace("./index.html#login");
} else {
  document.querySelector("#welcomeText").textContent = `Bem-vindo, ${s.name || "usuário"}!`;
  document.querySelector("#emailText").textContent = s.email;
}

document.querySelector("#logoutBtn").addEventListener("click", () => {
  clearSession();
  location.replace("./index.html#login");
});
