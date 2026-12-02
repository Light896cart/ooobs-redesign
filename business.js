const menu = document.querySelector(".menu");
const nav = document.querySelector("#nav");
function showMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Закрыть" : "Меню";
}
menu.addEventListener("click", () => showMenu(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", () => showMenu(false));
document.addEventListener("pointerdown", event => {
  if (nav.classList.contains("open") && !nav.contains(event.target) && !menu.contains(event.target)) showMenu(false);
});
document.addEventListener("focusin", event => {
  if (nav.classList.contains("open") && !nav.contains(event.target) && event.target !== menu) showMenu(false);
});
matchMedia("(min-width:741px)").addEventListener("change", () => showMenu(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    showMenu(false);
    menu.focus();
  }
});
for (const form of document.querySelectorAll(".lead-form")) {
  const contact = form.elements.contact;
  const choices = form.querySelectorAll(".lead-channel");
  const status = form.querySelector(".lead-status");
  const values = {phone: "", email: ""};
  function setChannel(channel) {
    values[form.elements.channel.value] = contact.value;
    form.elements.channel.value = channel;
    const email = channel === "email";
    contact.type = contact.inputMode = contact.autocomplete = email ? "email" : "tel";
    contact.value = values[channel];
    contact.placeholder = email ? "name@company.ru" : "+7 (___) ___-__-__";
    contact.pattern = email ? ".+" : "(?=(?:[^0-9]*[0-9]){7,15}[^0-9]*$)[+0-9\\s\\(\\)\\-]{7,24}";
    form.querySelector("[data-contact-label]").textContent = email ? "Email для связи" : "Телефон для связи";
    for (const choice of choices) choice.setAttribute("aria-pressed", String(choice.dataset.contactChannel === channel));
    status.textContent = "";
  }
  setChannel("phone");
  for (const choice of choices) choice.addEventListener("click", () => {
    setChannel(choice.dataset.contactChannel);
    contact.focus();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    status.textContent = "Поля заполнены. В этой версии заявка остаётся в браузере.";
  });
  form.addEventListener("input", () => { status.textContent = ""; });
}

const contactCard = document.querySelector(".home-contact-card");
if (contactCard && navigator.clipboard?.writeText) {
  const feedback = document.createElement("p");
  feedback.className = "copy-result";
  feedback.setAttribute("role", "status");
  contactCard.append(feedback);
  for (const link of contactCard.querySelectorAll('a[href^="mailto:"], a[href^="tel:"]')) {
    const isPhone = link.protocol === "tel:";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy-contact";
    button.title = isPhone ? "Скопировать телефон" : "Скопировать email";
    button.setAttribute("aria-label", button.title);
    let reset;
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(link.textContent.trim());
        button.dataset.done = "";
        feedback.textContent = isPhone ? "Телефон скопирован" : "Email скопирован";
        clearTimeout(reset);
        reset = setTimeout(() => delete button.dataset.done, 1800);
      } catch {
        feedback.textContent = "Выделите контакт и скопируйте вручную.";
      }
    });
    link.after(button);
  }
}

const processGrid = document.querySelector(".home-process-grid");
if (processGrid) {
  const toggle = document.createElement("button");
  const descriptions = processGrid.querySelectorAll(".home-process-step p");
  toggle.className = "process-toggle";
  toggle.type = "button";
  processGrid.id = "project-steps";
  toggle.setAttribute("aria-controls", processGrid.id);
  function showDescriptions(expanded) {
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.textContent = expanded ? "Свернуть описания этапов" : "Показать описания этапов";
    descriptions.forEach(description => { description.hidden = !expanded; });
  }
  showDescriptions(true);
  toggle.addEventListener("click", () => showDescriptions(toggle.getAttribute("aria-expanded") !== "true"));
  document.querySelector(".home-about .home-section-head").append(toggle);
}

function setupReadingList(grid) {
  const toolbar = document.createElement("div");
  toolbar.className = "reading-tools";
  const filter = document.createElement("button");
  filter.type = "button";
  filter.className = "reading-filter";
  filter.setAttribute("aria-controls", "reading-list");
  grid.id = "reading-list";
  toolbar.append(filter);
  grid.prepend(toolbar);
  const empty = document.createElement("p");
  empty.className = "reading-empty";
  empty.textContent = "Пока нет закладок. Вернитесь ко всем материалам и отметьте статью.";
  grid.append(empty);

  let onlySaved = false;
  const prefix = "ooobs:bookmark:";
  const entries = Array.from(grid.querySelectorAll(".home-knowledge-card"), link => {
    const row = document.createElement("div");
    row.className = "reading-row";
    link.before(row);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "bookmark";
    const title = link.querySelector(".edition-cover strong").textContent;
    button.setAttribute("aria-label", "Закладка для статьи «" + title + "»");
    row.append(link, button);
    const key = prefix + link.pathname;
    const entry = { row, button, key, saved:false };
    try { entry.saved = localStorage.getItem(key) === "1"; } catch {}
    button.addEventListener("click", () => {
      entry.saved = !entry.saved;
      try {
        if (entry.saved) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
      } catch { /* The list remains usable within this visit. */ }
      update();
      if (row.hidden) filter.focus();
    });
    return entry;
  });

  function update() {
    const count = entries.filter(entry => entry.saved).length;
    filter.textContent = onlySaved ? "Показать все материалы" : "Только закладки · " + count;
    filter.classList.toggle("is-active", onlySaved);
    empty.hidden = !onlySaved || count > 0;
    for (const {row, button, saved} of entries) {
      row.hidden = onlySaved && !saved;
      button.setAttribute("aria-pressed", String(saved));
      button.title = saved ? "Убрать из закладок" : "Добавить в закладки";
    }
  }
  filter.addEventListener("click", () => { onlySaved = !onlySaved; update(); });
  window.addEventListener("storage", event => {
    if (event.key === null) entries.forEach(entry => { entry.saved = false; });
    else {
      const entry = entries.find(item => item.key === event.key);
      if (!entry) return;
      entry.saved = event.newValue === "1";
    }
    update();
  });
  update();
}
const readingGrid = document.querySelector(".home-knowledge-grid");
if (readingGrid) setupReadingList(readingGrid);

function setupProjectViewer(gallery) {
  const viewer = document.createElement("dialog");
  if (typeof viewer.showModal !== "function") return;
  viewer.className = "project-viewer";
  viewer.setAttribute("aria-labelledby", "viewer-title");
  viewer.innerHTML = '<header><h2 id="viewer-title"></h2><button type="button" class="viewer-close" aria-label="Закрыть просмотр">×</button></header><img alt=""><div class="viewer-foot"><button type="button">Назад</button><span aria-live="polite"></span><button type="button">Далее</button></div>';
  document.body.append(viewer);
  const items = Array.from(gallery.querySelectorAll(".work-sample"));
  const [back, forward] = viewer.querySelectorAll(".viewer-foot button");
  const close = viewer.querySelector(".viewer-close");
  let current = 0;
  function show(index) {
    current = (index + items.length) % items.length;
    const card = items[current];
    const shot = card.querySelector("img");
    viewer.querySelector("h2").textContent = card.querySelector(".project-credit strong").textContent;
    const image = viewer.querySelector("img");
    image.src = shot.currentSrc || shot.src;
    image.alt = shot.alt;
    viewer.querySelector(".viewer-foot span").textContent = (current + 1) + " / " + items.length;
  }
  items.forEach((card, index) => {
    const link = card.querySelector(".work-shot");
    const trigger = document.createElement("button");
    trigger.className = link.className;
    trigger.type = "button";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-label", "Увеличить снимок — " + card.querySelector(".project-credit strong").textContent);
    trigger.append(...link.childNodes);
    link.replaceWith(trigger);
    trigger.addEventListener("click", () => { show(index); viewer.showModal(); close.focus(); });
  });
  close.addEventListener("click", () => viewer.close());
  back.addEventListener("click", () => show(current - 1));
  forward.addEventListener("click", () => show(current + 1));
  viewer.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") show(current + 1);
    if (event.key === "ArrowLeft") show(current - 1);
  });
  viewer.addEventListener("click", event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
}
const projectGallery = document.querySelector(".work-gallery");
if (projectGallery) setupProjectViewer(projectGallery);

for (const item of document.querySelectorAll(".faq-items details")) {
  const summary = item.querySelector("summary");
  let transition;
  let expanded = item.open;
  summary.addEventListener("click", event => {
    if (!item.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    const start = item.getBoundingClientRect().height;
    transition?.cancel();
    expanded = !expanded;
    item.open = true;
    item.classList.toggle("closing", !expanded);
    const end = expanded ? item.offsetHeight : summary.offsetHeight + item.offsetHeight - item.clientHeight;
    transition = item.animate([{height:start+"px"},{height:end+"px"}],
      {duration:360,easing:"cubic-bezier(.22,.7,.25,1)"});
    transition.onfinish = () => {
      item.open = expanded;
      item.classList.remove("closing");
      transition = null;
    };
  });
  item.addEventListener("toggle", () => { if (!transition) expanded = item.open; });
}
