const CATALOG = [
  { id: "mx", name: "Mexique", city: "Mexico", tz: "America/Mexico_City", flag: "🇲🇽" },
  { id: "ar", name: "Argentine", city: "Buenos Aires", tz: "America/Argentina/Buenos_Aires", flag: "🇦🇷" },
  { id: "ch", name: "Suisse", city: "Zurich", tz: "Europe/Zurich", flag: "🇨🇭" },
  { id: "jp", name: "Japon", city: "Tokyo", tz: "Asia/Tokyo", flag: "🇯🇵" },
  { id: "us-ny", name: "États-Unis", city: "New York", tz: "America/New_York", flag: "🇺🇸" },
  { id: "us-la", name: "États-Unis", city: "Los Angeles", tz: "America/Los_Angeles", flag: "🇺🇸" },
  { id: "br", name: "Brésil", city: "São Paulo", tz: "America/Sao_Paulo", flag: "🇧🇷" },
  { id: "ca", name: "Canada", city: "Montréal", tz: "America/Toronto", flag: "🇨🇦" },
  { id: "re", name: "La Réunion", city: "Saint-Denis", tz: "Indian/Reunion", flag: "🇷🇪" },
  { id: "ma", name: "Maroc", city: "Casablanca", tz: "Africa/Casablanca", flag: "🇲🇦" },
  { id: "au", name: "Australie", city: "Sydney", tz: "Australia/Sydney", flag: "🇦🇺" },
  { id: "fr", name: "France", city: "Paris", tz: "Europe/Paris", flag: "🇫🇷" }
];

const STORAGE_KEY = "world-clock-selected-ids";
const DEFAULT_IDS = ["mx", "ar", "ch"];

const clockListEl = document.getElementById("clock-list");
const citySelectEl = document.getElementById("city-select");
const addBtnEl = document.getElementById("add-btn");
const localSummaryEl = document.getElementById("local-summary");

const cardRefs = new Map();
let selectedIds = loadSelection();

function loadSelection() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved) && saved.length > 0) {
      return saved.filter((id) => CATALOG.some((item) => item.id === id));
    }
  } catch (_) {}
  return [...DEFAULT_IDS];
}

function saveSelection() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedIds));
}

function renderSelectOptions() {
  citySelectEl.innerHTML = "";
  const available = CATALOG.filter((item) => !selectedIds.includes(item.id));

  if (available.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "Tous les pays sont ajoutés";
    citySelectEl.appendChild(opt);
    addBtnEl.disabled = true;
    return;
  }

  addBtnEl.disabled = false;
  for (const item of available) {
    const opt = document.createElement("option");
    opt.value = item.id;
    opt.textContent = `${item.flag} ${item.name} (${item.city})`;
    citySelectEl.appendChild(opt);
  }
}

function getPeriod(hour) {
  if (hour >= 7 && hour < 18) return { cls: "day", icon: "☀️", label: "Jour" };
  if ((hour >= 18 && hour < 21) || (hour >= 5 && hour < 7)) {
    return { cls: "sunset", icon: "🌅", label: "Transition" };
  }
  return { cls: "night", icon: "🌙", label: "Nuit" };
}

function formatParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
    hour12: false
  }).formatToParts(date);

  const map = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  return map;
}

function createCardElement(item, animateEntry = false) {
  const card = document.createElement("article");
  card.className = `clock-card night${animateEntry ? " is-entering" : ""}`;
  card.dataset.id = item.id;

  card.innerHTML = `
    <div class="country-info">
      <span class="flag">${item.flag}</span>
      <div>
        <div class="country-name">${item.name}</div>
        <div class="country-meta"></div>
      </div>
    </div>
    <div class="time-block">
      <span class="sky-icon"></span>
      <span class="time">
        <span class="hour">00</span><span class="colon">:</span><span class="minute">00</span>
      </span>
      <button class="remove-btn" type="button" data-id="${item.id}" title="Retirer">×</button>
    </div>
  `;

  if (animateEntry) {
    card.addEventListener(
      "animationend",
      () => card.classList.remove("is-entering"),
      { once: true }
    );
  }

  const refs = {
    card,
    meta: card.querySelector(".country-meta"),
    icon: card.querySelector(".sky-icon"),
    hour: card.querySelector(".hour"),
    colon: card.querySelector(".colon"),
    minute: card.querySelector(".minute")
  };

  cardRefs.set(item.id, refs);
  return refs;
}

function syncCardsDom(animateNewIds = new Set()) {
  for (const [id, refs] of cardRefs.entries()) {
    if (!selectedIds.includes(id)) {
      refs.card.remove();
      cardRefs.delete(id);
    }
  }

  for (const id of selectedIds) {
    const item = CATALOG.find((entry) => entry.id === id);
    if (!item) continue;

    let refs = cardRefs.get(id);
    if (!refs) {
      refs = createCardElement(item, animateNewIds.has(id));
    }
    clockListEl.appendChild(refs.card);
  }
}

function updateClocks() {
  const now = new Date();
  const isOddSecond = now.getSeconds() % 2 === 1;

  localSummaryEl.textContent = `Heure locale : ${new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(now)}`;

  for (const id of selectedIds) {
    const item = CATALOG.find((entry) => entry.id === id);
    const refs = cardRefs.get(id);
    if (!item || !refs) continue;

    const p = formatParts(now, item.tz);
    const period = getPeriod(Number(p.hour));

    refs.card.classList.remove("day", "sunset", "night");
    refs.card.classList.add(period.cls);

    refs.meta.textContent = `${item.city} • ${p.weekday} • ${period.label}`;
    refs.icon.textContent = period.icon;
    refs.icon.title = period.label;
    refs.hour.textContent = p.hour;
    refs.minute.textContent = p.minute;
    refs.colon.classList.toggle("is-dim", isOddSecond);
  }
}

addBtnEl.addEventListener("click", () => {
  const id = citySelectEl.value;
  if (!id || selectedIds.includes(id)) return;
  selectedIds.push(id);
  saveSelection();
  renderSelectOptions();
  syncCardsDom(new Set([id]));
  updateClocks();
});

clockListEl.addEventListener("click", (event) => {
  const btn = event.target.closest(".remove-btn");
  if (!btn) return;
  const id = btn.dataset.id;
  selectedIds = selectedIds.filter((entry) => entry !== id);
  saveSelection();
  renderSelectOptions();
  syncCardsDom();
});

function startAlignedLoop() {
  renderSelectOptions();
  syncCardsDom();
  updateClocks();

  const msToNextSecond = 1000 - (Date.now() % 1000);
  setTimeout(() => {
    updateClocks();
    setInterval(updateClocks, 1000);
  }, msToNextSecond);
}

startAlignedLoop();