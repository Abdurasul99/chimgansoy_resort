/*
 * Журнал переписок гостей с Telegram-ботом (владелец, 14.12.2026).
 *
 * Отдельная страница без сборки: её можно положить на любой статический
 * хостинг (Netlify и т. п.). Данных в ней нет — после входа она берёт
 * переписки с /api/journal на сервере сайта, где стоит база.
 *
 * Текст гостей вставляется только через textContent: гость может прислать
 * боту что угодно, и это не должно стать разметкой или скриптом на странице.
 */
(function () {
  "use strict";

  var API = "https://chimgandarbaza.uz/api/journal";
  var STORE = "cd-journal-v1";
  var DAYS = 30;
  var TASHKENT_MS = 5 * 3600 * 1000; // UTC+5 круглый год
  var MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  var LANG = { ru: "RU", uz: "UZ", "uz-cyrl": "UZ кир.", en: "EN" };

  var app = document.getElementById("app");
  var actions = document.getElementById("top-actions");
  var loading = 0;

  // ---------- вход ----------

  function session() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || "null");
      if (s && s.token && s.expiresAt > Date.now()) return s;
    } catch { /* испорченная запись — как будто её нет */ }
    localStorage.removeItem(STORE);
    return null;
  }

  function signOut(message) {
    localStorage.removeItem(STORE);
    showLogin(message || "");
  }

  function showLogin(message) {
    actions.hidden = true;
    document.title = "Вход · Чаты бота";
    app.replaceChildren(document.getElementById("login-tpl").content.cloneNode(true));
    var form = document.getElementById("login-form");
    var err = document.getElementById("login-error");
    var btn = document.getElementById("login-btn");
    err.textContent = message;
    document.getElementById("password").focus();
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var password = document.getElementById("password").value;
      var name = document.getElementById("name").value.trim();
      if (!password) { err.textContent = "Введите пароль."; return; }
      btn.disabled = true;
      btn.textContent = "Проверяю…";
      err.textContent = "";
      fetch(API + "/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: password, name: name }),
        cache: "no-store",
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { status: r.status, body: b }; }); })
        .then(function (res) {
          if (res.status === 200 && res.body.token) {
            localStorage.setItem(STORE, JSON.stringify({ token: res.body.token, expiresAt: res.body.expiresAt, name: name }));
            route();
            return;
          }
          err.textContent =
            res.status === 401 ? "Неверный пароль." :
            res.status === 429 ? "Слишком много попыток. Подождите 15 минут." :
            res.status === 503 ? "Журнал на сервере не настроен." :
            "Сервер не ответил. Попробуйте ещё раз.";
          btn.disabled = false;
          btn.textContent = "Войти";
        })
        .catch(function () {
          err.textContent = "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.";
          btn.disabled = false;
          btn.textContent = "Войти";
        });
    });
  }

  // ---------- запросы ----------

  function get(path) {
    var s = session();
    if (!s) { signOut("Войдите, чтобы открыть журнал."); return Promise.reject(null); }
    return fetch(API + path, { headers: { Authorization: "Bearer " + s.token }, cache: "no-store" }).then(function (r) {
      if (r.status === 401) { signOut("Вход истёк или пароль сменили. Войдите снова."); return Promise.reject(null); }
      return r.json().catch(function () { return {}; }).then(function (b) {
        if (!r.ok) return Promise.reject(b.error || "http-" + r.status);
        return b;
      });
    });
  }

  // ---------- маленькие помощники ----------

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function local(iso) {
    var t = Date.parse(iso);
    return isNaN(t) ? "" : new Date(t + TASHKENT_MS).toISOString();
  }

  function humanDay(day) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
    var p = day.split("-").map(Number);
    var thisYear = local(new Date().toISOString()).slice(0, 4);
    return p[2] + " " + MONTHS[p[1] - 1] + (String(p[0]) === thisYear ? "" : " " + p[0]);
  }

  function dayOf(iso) { return local(iso).slice(0, 10); }
  function clock(iso) { return local(iso).slice(11, 16); }
  function when(iso) { var l = local(iso); return l ? humanDay(l.slice(0, 10)) + ", " + l.slice(11, 16) : ""; }

  function plural(n, one, few, many) {
    var a = Math.abs(n) % 100;
    if (a >= 11 && a <= 14) return many;
    var l = a % 10;
    return l === 1 ? one : l >= 2 && l <= 4 ? few : many;
  }

  function tgLink(username) {
    return "https://t.me/" + encodeURIComponent(String(username).replace(/^@/, ""));
  }

  function notice(title, text) {
    var box = el("div", "notice");
    box.append(el("strong", null, title), el("span", "muted", text));
    return box;
  }

  function failure(code) {
    if (code === null) return null; // уже показан вход
    return code === "no-database" || code === "not-configured"
      ? notice("Журнал на сервере не настроен", "Бот при этом отвечает гостям как обычно.")
      : code === "db-failed"
        ? notice("Журнал сейчас недоступен", "База не ответила. Бот отвечает гостям как обычно — обновите страницу чуть позже.")
        : notice("Нет связи с сервером", "Проверьте интернет и нажмите «Обновить».");
  }

  function parseHash() {
    var h = location.hash.replace(/^#/, "") || "/";
    var qi = h.indexOf("?");
    var path = qi < 0 ? h : h.slice(0, qi);
    var params = new URLSearchParams(qi < 0 ? "" : h.slice(qi + 1));
    return { path: path, q: params.get("q") || "" };
  }

  function withQ(path, q) { return "#" + path + (q ? "?q=" + encodeURIComponent(q) : ""); }

  // ---------- список чатов ----------

  function badge(text, tone) { return el("span", "badge" + (tone ? " " + tone : ""), text); }

  function card(c, q) {
    var li = el("li", "card");
    var head = el("div", "card-head");
    var name = el("a", "card-name", c.name || "Без имени");
    name.href = withQ("/chat/" + c.chatId, q);
    head.append(name);
    if (c.username) {
      var u = el("a", "card-user", "@" + c.username);
      u.href = tgLink(c.username);
      u.target = "_blank";
      u.rel = "noreferrer noopener";
      head.append(u);
    }
    if (c.lang) head.append(badge(LANG[c.lang] || c.lang));
    if (c.booked) head.append(badge("Заявка", "green"));
    if (c.handed) head.append(badge("К администратору", "amber"));
    head.append(el("span", "card-time", when(c.lastAt)));
    li.append(head);
    if (c.last) li.append(el("p", "card-last", c.last));
    li.append(el("p", "card-meta", c.guestCount + " " + plural(c.guestCount, "сообщение", "сообщения", "сообщений") + " гостя · с " + when(c.firstAt)));
    return li;
  }

  function showList(q) {
    document.title = "Чаты бота";
    var ticket = ++loading;
    var frag = document.createDocumentFragment();
    frag.append(el("h1", null, "Чаты бота"));
    frag.append(el("p", "muted small", "Переписки гостей с ботом @ChimganDarbazaChatBot за последние " + DAYS + " дней, свежие сверху. Старые удаляются сами."));

    var form = el("form", "search");
    form.setAttribute("role", "search");
    var input = el("input");
    input.type = "search";
    input.name = "q";
    input.value = q;
    input.placeholder = "Слово, имя, @username или телефон";
    input.setAttribute("aria-label", "Поиск по чатам");
    var go = el("button", "solid", "Найти");
    go.type = "submit";
    form.append(input, go);
    if (q) {
      var reset = el("button", "ghost", "Сбросить");
      reset.type = "button";
      reset.addEventListener("click", function () { location.hash = "#/"; });
      form.append(reset);
    }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var next = withQ("/", input.value.trim());
      if (location.hash === next) route(); else location.hash = next;
    });
    frag.append(form);

    var body = el("div");
    body.append(el("p", "muted", "Загружаю…"));
    frag.append(body);
    app.replaceChildren(frag);

    get("/chats" + (q ? "?q=" + encodeURIComponent(q) : "")).then(function (res) {
      if (ticket !== loading) return;
      var chats = res.chats || [];
      if (!chats.length) {
        body.replaceChildren(q
          ? notice("Ничего не нашлось", "По запросу «" + q + "» за последние " + DAYS + " дней ничего нет.")
          : notice("Переписок пока нет", "Как только гость напишет боту, переписка появится здесь."));
        return;
      }
      var ul = el("ul", "chats");
      chats.forEach(function (c) { ul.append(card(c, q)); });
      body.replaceChildren(el("p", "muted small", chats.length + " " + plural(chats.length, "чат", "чата", "чатов")), ul);
    }, function (code) {
      if (ticket !== loading) return;
      var f = failure(code);
      if (f) body.replaceChildren(f);
    });
  }

  // ---------- одна переписка ----------

  function line(l) {
    var row;
    var time = clock(l.at);
    if (l.who === "event" || l.kind === "media" || l.kind === "failed") {
      row = el("li", "row event");
      var tone = l.kind === "booking" ? " green" : l.kind === "handover" || l.kind === "failed" ? " amber" : "";
      var pill = el("p", "event-pill" + tone, l.text + " ");
      pill.append(el("time", null, "· " + time));
      row.append(pill);
      return row;
    }
    var guest = l.who === "guest";
    row = el("li", "row " + (guest ? "guest" : "bot"));
    var b = el("div", "bubble");
    b.append(el("div", "who", (guest ? "Гость" : "Бот") + " · " + time), el("p", "text", l.text));
    row.append(b);
    return row;
  }

  function showChat(id, q) {
    var ticket = ++loading;
    var frag = document.createDocumentFragment();
    var back = el("a", "back", "← Все чаты");
    back.href = withQ("/", q);
    var head = el("div", "chat-head");
    var title = el("h1", null, "…");
    head.append(title);
    var body = el("div");
    body.append(el("p", "muted", "Загружаю…"));
    frag.append(back, head, body);
    app.replaceChildren(frag);
    window.scrollTo(0, 0);

    get("/chats/" + encodeURIComponent(id)).then(function (res) {
      if (ticket !== loading) return;
      title.textContent = res.name || "Без имени";
      document.title = (res.name || "Без имени") + " · Чаты бота";
      if (res.username) {
        var tg = el("a", "tg", "Написать @" + res.username + " в Telegram");
        tg.href = tgLink(res.username);
        tg.target = "_blank";
        tg.rel = "noreferrer noopener";
        head.append(tg);
      }
      var lines = res.lines || [];
      if (!lines.length) {
        body.replaceChildren(notice("Переписки нет", "Её не было или она старше " + DAYS + " дней и уже удалена."));
        return;
      }
      var ol = el("ol", "log");
      var prev = "";
      lines.forEach(function (l) {
        var d = dayOf(l.at);
        if (d !== prev) { ol.append(el("li", "day", humanDay(d))); prev = d; }
        ol.append(line(l));
      });
      body.replaceChildren(ol);
    }, function (code) {
      if (ticket !== loading) return;
      title.textContent = "Переписка";
      var f = code === "not-found" ? notice("Такого чата нет", "Проверьте ссылку или вернитесь к списку.") : failure(code);
      if (f) body.replaceChildren(f);
    });
  }

  // ---------- маршруты ----------

  function route() {
    if (!session()) { showLogin(""); return; }
    actions.hidden = false;
    var h = parseHash();
    var m = /^\/chat\/(-?\d{1,16})$/.exec(h.path);
    if (m) showChat(m[1], h.q);
    else showList(h.q);
  }

  document.getElementById("logout").addEventListener("click", function () { signOut("Вы вышли."); });
  document.getElementById("refresh").addEventListener("click", route);
  window.addEventListener("hashchange", route);
  // Вернулись на вкладку через полчаса — показать свежие сообщения, а не старые.
  var hiddenAt = 0;
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 60 * 1000 && session()) route();
  });
  route();
})();
