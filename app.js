// Демо-сайт: все тексты, услуги и цены берутся из config.json
const $ = (id) => document.getElementById(id);
const rub = (n) => "от " + n.toLocaleString("ru-RU") + " ₽";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

let cfg, groupIdx = 0, svIdx = 0;

fetch("config.json")
  .then((r) => r.json())
  .then((c) => { cfg = c; render(); })
  .catch(() => { document.body.insertAdjacentHTML("afterbegin", '<p style="padding:90px 24px">Не удалось загрузить config.json. Откройте сайт через сервер.</p>'); });

function render() {
  document.querySelectorAll("[data-bind]").forEach((el) => { el.textContent = cfg[el.dataset.bind] || ""; });

  // часы, телефон, карта
  $("hours").innerHTML = cfg.hours.map(([d, t]) => `<div><dt>${esc(d)}</dt><dd>${esc(t)}</dd></div>`).join("");
  if (cfg.phone) { $("phoneLine").hidden = false; $("phoneLine").innerHTML = `<a href="tel:${esc(cfg.phone)}">${esc(cfg.phone)}</a>`; }
  $("mapLink").href = cfg.mapUrl;

  // вкладки услуг
  const tabs = $("tabs");
  cfg.groups.forEach((g, i) => {
    const b = document.createElement("button");
    b.className = "tab"; b.type = "button"; b.setAttribute("role", "tab");
    b.innerHTML = `${esc(g.name)}<sup>${g.services.length}</sup>`;
    b.onclick = () => selectGroup(i);
    tabs.appendChild(b);
  });

  // засечки на шкале
  let ticks = "";
  for (let i = 0; i < 32; i++) {
    const a = (-60 + (120 / 31) * i) * Math.PI / 180, r1 = 280, r2 = i % 4 === 0 ? 256 : 266;
    const cx = -150, cy = 300;
    ticks += `<line x1="${cx + r1 * Math.cos(a)}" y1="${cy + r1 * Math.sin(a)}" x2="${cx + r2 * Math.cos(a)}" y2="${cy + r2 * Math.sin(a)}"/>`;
  }
  $("ticks").innerHTML = ticks;

  // список в форме
  const sel = $("svSelect");
  cfg.groups.forEach((g) => {
    const og = document.createElement("optgroup"); og.label = g.name;
    g.services.forEach((s) => og.appendChild(new Option(s.name, s.name)));
    sel.appendChild(og);
  });

  // отзывы
  $("rvGrid").innerHTML = cfg.reviews.map((r) => `<figure class="rv reveal"><q>${esc(r.text)}</q><p>${esc(r.name)} · пример отзыва</p></figure>`).join("");

  // вопросы
  $("faqList").innerHTML = cfg.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");

  // предзагрузка картинок услуг
  cfg.groups.forEach((g) => g.services.forEach((s) => { new Image().src = s.img; }));

  selectGroup(0, true);
  setupHero();
  setupReveal();
  setupForm();
  $("svBook").onclick = () => { sel.value = current().name; };
}

const current = () => cfg.groups[groupIdx].services[svIdx];

function selectGroup(i, first) {
  groupIdx = i;
  document.querySelectorAll(".tab").forEach((t, k) => t.setAttribute("aria-selected", k === i));
  movePill();
  const list = $("svList");
  list.innerHTML = cfg.groups[i].services.map((s, k) =>
    `<li class="sv-item"><button type="button" data-k="${k}">${esc(s.name)} <span class="arr" aria-hidden="true">↗</span></button></li>`).join("");
  list.querySelectorAll("button").forEach((b) => { b.onclick = () => selectService(+b.dataset.k); });
  selectService(0, first);
}

function movePill() {
  const t = document.querySelectorAll(".tab")[groupIdx], pill = document.querySelector(".tab-pill");
  if (!t) return;
  pill.style.left = t.offsetLeft + "px"; pill.style.width = t.offsetWidth + "px";
}
addEventListener("resize", () => cfg && movePill());

function selectService(k, instant) {
  svIdx = k;
  document.querySelectorAll(".sv-item button").forEach((b, n) => b.setAttribute("aria-pressed", n === k));
  const s = current(), card = $("svCard");
  const fill = () => {
    $("svImg").src = s.img; $("svImg").alt = s.name;
    $("svGroup").textContent = cfg.groups[groupIdx].name;
    $("svName").textContent = s.name; $("svText").textContent = s.text; $("svPrice").textContent = rub(s.price);
  };
  if (instant || calm) { fill(); return; }
  card.classList.add("swap");
  setTimeout(() => { fill(); requestAnimationFrame(() => card.classList.remove("swap")); }, 260);
}

// Первый экран: появление, парение и параллакс
function setupHero() {
  const hero = $("hero"), tools = [...document.querySelectorAll(".tool")];
  requestAnimationFrame(() => hero.classList.add("ready"));
  const top = $("top");
  let mx = 0, my = 0, sy = 0, t0 = performance.now();
  const darks = [document.querySelector(".about"), document.querySelector(".foot")];
  addEventListener("scroll", () => {
    sy = scrollY;
    top.classList.toggle("solid", scrollY > hero.offsetHeight - 80);
    top.classList.toggle("ondark", darks.some((d) => { const r = d.getBoundingClientRect(); return r.top < 60 && r.bottom > 60; }));
  }, { passive: true });
  if (calm) return;
  hero.addEventListener("pointermove", (e) => {
    mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
  });
  const loop = (now) => {
    if (sy < hero.offsetHeight + 100) {
      const t = (now - t0) / 1000;
      tools.forEach((el, i) => {
        const d = +el.dataset.depth;
        const float = Math.sin(t * .9 + i * 1.7) * 10;
        const x = mx * 34 * d, y = my * 26 * d - sy * .22 * d + float;
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${Math.sin(t * .6 + i) * 3}deg)`;
      });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// Разделы плавно появляются при прокрутке
function setupReveal() {
  const els = document.querySelectorAll(".big, .sv-body, .about-side, .rv, .map, .book-right, .faq-list");
  els.forEach((e) => e.classList.add("reveal"));
  if (calm || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
  const io = new IntersectionObserver((list) => list.forEach((x) => {
    if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); }
  }), { threshold: .15 });
  els.forEach((e) => io.observe(e));
}

// Заявка: проверяем поля и готовим сообщение в Telegram
function setupForm() {
  const form = $("form"), date = form.date;
  date.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = form.name.value.trim(), phone = form.phone.value.trim();
    const digits = phone.replace(/\D/g, "");
    let err = "";
    if (!name) err = "Напишите, как к вам обращаться.";
    else if (digits.length !== 11 || !/^[78]/.test(digits)) err = "Проверьте телефон: нужно 11 цифр, начиная с 7 или 8.";
    else if (!form.agree.checked) err = "Отметьте согласие на обработку данных.";
    $("formErr").textContent = err;
    if (err) return;
    const lines = [`Заявка с сайта «${cfg.name}»`, `Имя: ${name}`, `Телефон: ${phone}`, `Услуга: ${form.service.value}`];
    if (date.value) lines.push(`Дата: ${date.value.split("-").reverse().join(".")}`);
    const msg = lines.join("\n");
    $("doneText").textContent = `${name}, заявка на «${form.service.value}» готова. Отправьте её, и с вами свяжутся, чтобы подтвердить время.`;
    $("tgLink").href = `https://t.me/${cfg.telegram}?text=${encodeURIComponent(msg)}`;
    form.hidden = true; $("done").hidden = false;
  };
  $("again").onclick = () => { $("done").hidden = true; form.hidden = false; };
}
