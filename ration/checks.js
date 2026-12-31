// app/effects.js
var active = /* @__PURE__ */ new Map();
var random = (low, high) => low + Math.random() * (high - low);
var clamp = (val, min, max) => Math.min(max, Math.max(min, val));
function add(parent, name, text = "") {
  const node = document.createElement("span");
  node.className = name;
  node.textContent = text;
  parent.append(node);
  return node;
}
function pose(x, y, angle, size = 1) {
  return `translate(-50%, -50%) translate3d(${x}px,${y}px,0) rotate(${angle}deg) scale(${size})`;
}
function scatter(layer, kind, x, width, direction) {
  const clover = kind === "cloverHay";
  const hay = clover || kind === "greenHay" || kind === "yellowHay";
  const leaves = kind === "buckthorn";
  const icon = !hay && document.querySelector(`.product use[href$="#${kind}"]`)?.parentElement;
  const count = hay ? 15 : leaves ? 11 : 9;
  const left = Math.min(126, x - 21), right = Math.min(126, width - x - 21);
  const spread = (left + right) / 2, shift = (right - left) / 2;
  for (let i = 0; i < count; i++) {
    const tuft = hay && i % 5 === 2;
    const flower = clover && i % 4 === 1;
    const sprig = leaves && i % 4 === 1;
    const useIcon = !hay && (!leaves || sprig);
    const hayPiece = flower ? "cloverFlower" : tuft ? "supply " + kind : "straw";
    const bit = add(layer, hay ? hayPiece : useIcon ? "bloom" : "leaf");
    if (useIcon && icon) bit.append(icon.cloneNode(true));
    const reach = random(0.77, 1.02) * (i % 2 ? 1 : 0.89);
    const size = flower ? random(24, 33) : (hay ? tuft ? 32 : 36 : leaves ? 30 : 29) * random(0.72, 1.16);
    bit.style.width = size + "px";
    const angle = (i / (count - 1) - 0.5) * 3.78 + random(-0.07, 0.07);
    const dx = (shift + Math.sin(angle) * spread) * reach;
    const dy = (23 + Math.cos(angle) * random(132, 166)) * reach;
    const gravity = flower ? random(55, 76) : random(76, 112);
    const tilt = random(-55, 55);
    const spin = Math.sign(angle) * (flower ? random(35, 88) : random(75, hay ? 260 : 180));
    const sway = random(-15, 15);
    const frames = [];
    for (let step = 0; step <= 16; step++) {
      const t = step / 16, flight = 1 - (1 - t) ** 3;
      const px = dx * flight + sway * Math.sin(t * 8) * t;
      const py = direction * (gravity * t * t - dy * flight);
      const scale = Math.min(1, 0.21 + 5 * t) * (1 - 0.34 * t ** 3);
      frames.push({
        transform: pose(px, py, tilt + t * spin + 10 * Math.sin(t * 7), scale),
        opacity: Math.min(1, 10 * t, (1 - t) * 3.6)
      });
    }
    bit.animate(frames, { duration: flower ? 1280 : random(965, 1250), delay: random(0, 90), fill: "both" });
  }
}
function caption(layer, kind, x, width, direction) {
  const crisp = kind === "crunch";
  const words = add(layer, "sound");
  const first = add(words, "", crisp ? "\u0425\u0440\u0443\u043C-" : "\u041D\u044F\u043C-");
  const second = add(words, "", crisp ? "\u0445\u0440\u0443\u043C" : "\u043D\u044F\u043C");
  const margin = words.offsetWidth / 2 + 48;
  const dx = clamp(x, margin, width - margin) - x;
  const y = direction * -87;
  words.style.setProperty("--tail", -dx * 0.6 + "px");
  if (direction < 0) words.classList.add("below");
  words.animate([
    { transform: pose(0, 0, -10, 0.42), opacity: 0 },
    { transform: pose(dx * 0.92, y * 0.8, -7, 1.04), opacity: 1, offset: 0.18 },
    { transform: pose(dx, y, crisp ? -3 : -6), opacity: 1, offset: 0.48 },
    { transform: pose(dx, y * 1.08, -4), opacity: 1, offset: 0.78 },
    { transform: pose(dx, y * 1.33, 0, 0.92), opacity: 0 }
  ], { duration: 1320, fill: "both" });
  const beat = crisp ? [
    "scale(.18)",
    "rotate(-7deg) scale(1.19,.84)",
    "rotate(3deg) scale(.96,1.08)",
    "rotate(-2deg) scale(1.04,.98)",
    "none"
  ] : [
    "scale(.25)",
    "translateY(-6px) scale(1.14)",
    "translateY(2px) scale(.98)",
    "translateY(-2px) scale(1.03)",
    "none"
  ];
  [first, second].forEach((part, i) => part.animate(
    beat.map((transform) => ({ transform })),
    { delay: i * 152, duration: crisp ? 335 : 555, easing: "ease-out", fill: "both" }
  ));
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const accent = add(words, crisp ? "snap" : "heart", crisp ? "" : "\u2665");
      const a = (i - 1) * 44;
      const ax = side * [14, 26, 15][i], ay = [-23, -2, 21][i];
      const tilt = crisp ? side * a : side * (i === 1 ? 18 : -18);
      accent.style.left = side < 0 ? "0" : "100%";
      accent.animate([
        { transform: pose(0, 0, tilt, 0.2), opacity: 0 },
        { transform: pose(ax, ay, tilt, i === 1 ? 1.14 : 0.8), opacity: 1, offset: 0.27 },
        { transform: pose(ax * 1.12, ay - 3, tilt, i === 1 ? 1 : 0.7), opacity: 1, offset: 0.63 },
        { transform: pose(ax * 1.32, ay - (crisp ? 7 : 21), tilt, 0.4), opacity: 0 }
      ], { duration: crisp ? 600 : 795, delay: (side > 0 ? 334 : 177) + i * 38, fill: "both" });
    }
  }
}
function stopEffect(button) {
  const effect = active.get(button);
  if (!effect) return;
  effect.layer.remove();
  effect.pop.cancel();
  clearTimeout(effect.timer);
  active.delete(button);
}
function playEffect(button) {
  const kind = button.dataset.effect;
  if (!kind || !button.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  stopEffect(button);
  const box = button.querySelector(".box");
  const rect = box.getBoundingClientRect();
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.className = "check-fx fx-" + kind;
  layer.style.setProperty("--origin", x + "px");
  layer.style.top = window.scrollY + y - 214 + "px";
  document.body.append(layer);
  const pop = box.animate([
    { transform: "scale(.88)" },
    { transform: "scale(1.16)" },
    { transform: "scale(.98)" },
    { transform: "none" }
  ], { duration: 355, easing: "ease-out" });
  active.set(button, { layer, pop, timer: setTimeout(() => stopEffect(button), 1390) });
  const ring = add(layer, "halo");
  ring.style.width = rect.width + 4 + "px";
  ring.animate([
    { transform: pose(0, 0, 0, 0.91), opacity: 0.72 },
    { transform: pose(0, 0, 0, 1.94), opacity: 0 }
  ], { duration: 390, easing: "ease-out", fill: "both" });
  const direction = y < 166 && window.innerHeight - y > y ? -1 : 1;
  const render = kind === "yum" || kind === "crunch" ? caption : scatter;
  render(layer, kind, x, document.documentElement.clientWidth, direction);
}

// app/checks.js
var hosted = "https://ration-jan-7p4m86.givingmulberry128.chatgpt.site";
var pages = typeof location !== "undefined" && location.hostname === "paulimagix.github.io";
var endpoint = (pages ? hosted : "") + "/api/marks?v=17";
function mount() {
  const all = [...document.querySelectorAll("button[data-slot]")];
  const buttons = new Map(all.map((b) => [Number(b.dataset.slot), b]));
  const sync = document.querySelector(".sync");
  const notice = document.querySelector(".notice");
  const note = notice.querySelector("span");
  const retry = notice.querySelector("button");
  const backup = notice.querySelector("a");
  const nav = document.querySelector(".quick");
  const picker = document.querySelector(".jump select");
  const state = Array.from({ length: 48 }, (_, slot) => ({ slot, checked: false, revision: 0 }));
  const pending = /* @__PURE__ */ new Map();
  const lifetime = new AbortController();
  let online = null, reading = false, flashTimer, failure = "", lastDay = "";
  const listen = (el, event, callback) => el.addEventListener(event, callback, { signal: lifetime.signal });
  const dates = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" });
  function today() {
    const date = dates.format(/* @__PURE__ */ new Date());
    if (date === lastDay) return;
    lastDay = date;
    const day = date.startsWith("2027-01-") ? Number(date.slice(-2)) : 0;
    for (const article of document.querySelectorAll(".day")) {
      const current = article.id === "day-" + day;
      article.classList.toggle("today", current);
      if (current) article.setAttribute("aria-current", "date");
      else article.removeAttribute("aria-current");
    }
    const link = nav.querySelector("a:nth-child(2)");
    link.href = day >= 1 && day <= 11 ? "#day-" + day : "#schedule";
    link.textContent = day >= 1 && day <= 11 ? "\u0421\u0435\u0433\u043E\u0434\u043D\u044F" : "\u0420\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u0435";
  }
  function message(text, error = false) {
    clearTimeout(flashTimer);
    note.textContent = text;
    retry.hidden = !error;
    backup.hidden = !(error && pages);
    notice.hidden = !text;
    if (!error && text) flashTimer = setTimeout(() => {
      notice.hidden = true;
    }, 2800);
  }
  function paint() {
    if (lifetime.signal.aborted) return;
    const busy = pending.size > 0;
    const mode = online === false ? "error" : online === null || busy ? "loading" : "ready";
    sync.dataset.state = mode;
    const count = state.reduce((n, row) => n + Number(row.checked), 0);
    const summary = online === false ? "\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438" : online === null ? "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026" : busy ? "\u0421\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u2026" : "\u041E\u0431\u0449\u0438\u0435 \u043E\u0442\u043C\u0435\u0442\u043A\u0438 \xB7 " + count + " \u0438\u0437 48";
    sync.querySelector("span").textContent = summary;
    sync.setAttribute("aria-label", summary + ". \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u043E\u0442\u043C\u0435\u0442\u043A\u0438");
    sync.title = summary + ". \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u043E\u0442\u043C\u0435\u0442\u043A\u0438";
    for (const [id, button] of buttons) {
      const waiting = pending.has(id);
      const value = waiting ? pending.get(id) : state[id].checked;
      button.disabled = !online || waiting;
      button.setAttribute("aria-busy", String(waiting));
      button.setAttribute("aria-checked", online === null ? "mixed" : String(value));
    }
  }
  async function request(update) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9500);
    try {
      const response = await fetch(endpoint, {
        method: update ? "POST" : "GET",
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal,
        ...update ? {
          headers: { "Content-Type": pages ? "text/plain;charset=UTF-8" : "application/json" },
          body: JSON.stringify(update),
          keepalive: true
        } : {}
      });
      if (!response.ok) throw Error("Status " + response.status);
      const data = await response.json();
      if (!Array.isArray(data.rows) || data.rows.some((m) => !buttons.has(m.slot) || typeof m.checked !== "boolean" || !Number.isSafeInteger(m.revision) || m.revision < 1) || update && !data.rows.some((m) => m.slot === update.slot)) throw Error("Incomplete response");
      if (lifetime.signal.aborted) return;
      for (const row of data.rows) {
        if (row.revision > state[row.slot].revision) state[row.slot] = row;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }
  function offline() {
    online = false;
    message(failure ? "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E. " + failure + "." : "\u041D\u0435\u0442 \u0441\u0432\u044F\u0437\u0438. \u041E\u0442\u043C\u0435\u0442\u043A\u0438 \u0432\u0440\u0435\u043C\u0435\u043D\u043D\u043E \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B.", true);
    paint();
  }
  async function refresh(manual = false) {
    if (lifetime.signal.aborted || reading || document.hidden) return;
    today();
    reading = true;
    try {
      await request();
      if (lifetime.signal.aborted) return;
      const restored = online === false;
      online = true;
      paint();
      if (failure) message("\u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043E\u0442\u043C\u0435\u0442\u043A\u0443 \u0437\u0430 " + failure + ".");
      else if (manual || restored) message("\u041E\u0442\u043C\u0435\u0442\u043A\u0438 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u044B \xB7 " + state.filter((m) => m.checked).length + " \u0438\u0437 48");
      failure = "";
    } catch {
      if (!lifetime.signal.aborted) offline();
    } finally {
      reading = false;
    }
  }
  async function toggle(id, checked) {
    const change = { ...state[id], checked };
    pending.set(id, change.checked);
    paint();
    try {
      const data = await request(change);
      if (lifetime.signal.aborted) return;
      if (data.conflict && state[id].checked !== change.checked) {
        message("\u041E\u0442\u043C\u0435\u0442\u043A\u0443 \u0443\u0436\u0435 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0438. \u041F\u043E\u043A\u0430\u0437\u0430\u043D\u043E \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435.");
      }
    } catch {
      if (!lifetime.signal.aborted) {
        failure = buttons.get(id).getAttribute("aria-label");
        offline();
      }
    } finally {
      pending.delete(id);
      paint();
      if (!state[id].checked) stopEffect(buttons.get(id));
    }
  }
  for (const [id, button] of buttons) listen(button, "click", () => {
    if (!online || pending.has(id)) return;
    const checked = !state[id].checked;
    toggle(id, checked);
    if (checked) playEffect(button);
    else stopEffect(button);
  });
  listen(picker, "change", () => {
    const day = document.getElementById("day-" + picker.value);
    picker.value = "";
    if (day) day.scrollIntoView({ block: "start" });
  });
  for (const el of [sync, retry]) listen(el, "click", () => refresh(true));
  listen(document, "visibilitychange", () => refresh());
  for (const event of ["pageshow", "online", "focus"]) listen(window, event, () => refresh());
  listen(window, "offline", offline);
  const poll = setInterval(() => refresh(), 5e3);
  paint();
  refresh();
  return () => {
    lifetime.abort();
    clearInterval(poll);
    clearTimeout(flashTimer);
    all.forEach(stopEffect);
  };
}
export {
  mount
};
