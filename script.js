document.addEventListener("DOMContentLoaded", init);

const CONFIG = {
  youtubeEmbedUrl: "https://www.youtube.com/embed/",
  maxVisibleGenres: 3,
  viewStorageKey: "gamehub_view_mode",
};

const EPIC_SVG = `<svg width="14" height="14" viewBox="-2 0 28 32" fill="currentColor" aria-hidden="true"><path d="M4.719 0c-1.833 0-2.505 0.677-2.505 2.505v22.083c0 0.209 0.011 0.401 0.027 0.579 0.047 0.401 0.047 0.792 0.421 1.229 0.036 0.052 0.412 0.328 0.412 0.328 0.203 0.099 0.343 0.172 0.572 0.265l11.115 4.656c0.573 0.261 0.819 0.371 1.235 0.355h0.005c0.421 0.016 0.667-0.093 1.24-0.355l11.109-4.656c0.235-0.093 0.369-0.167 0.577-0.265 0 0 0.376-0.287 0.412-0.328 0.375-0.437 0.375-0.828 0.421-1.229 0.016-0.177 0.027-0.369 0.027-0.573v-22.088c0-1.828-0.677-2.505-2.505-2.505zM22.527 4.145h0.905c1.511 0 2.251 0.735 2.251 2.267v2.505h-1.833v-2.407c0-0.489-0.224-0.713-0.699-0.713h-0.312c-0.489 0-0.713 0.224-0.713 0.713v7.749c0 0.489 0.224 0.713 0.713 0.713h0.349c0.468 0 0.692-0.224 0.692-0.713v-2.771h1.833v2.86c0 1.525-0.749 2.276-2.265 2.276h-0.921c-1.521 0-2.267-0.756-2.267-2.276v-7.923c0-1.525 0.745-2.281 2.267-2.281zM6.276 4.251h4.151v1.703h-2.287v3.468h2.204v1.699h-2.204v3.697h2.319v1.704h-4.183zM11.364 4.251h2.928c1.515 0 2.265 0.755 2.265 2.28v3.261c0 1.525-0.751 2.276-2.265 2.276h-1.057v4.453h-1.871zM17.401 4.251h1.864v12.271h-1.864zM13.229 5.901v4.52h0.771c0.469 0 0.693-0.228 0.693-0.719v-3.083c0-0.489-0.224-0.719-0.693-0.719z"/></svg>`;

const MONTH_MAP = {
  jan: 0, january: 0, "január": 0,
  feb: 1, february: 1, "február": 1,
  mar: 2, march: 2, "már": 2, "március": 2,
  apr: 3, april: 3, "ápr": 3, "április": 3,
  may: 4, "máj": 4, "május": 4,
  jun: 5, june: 5, "jún": 5, "június": 5,
  jul: 6, july: 6, "júl": 6, "július": 6,
  aug: 7, august: 7, "augusztus": 7,
  sep: 8, sept: 8, september: 8, "szept": 8, "szeptember": 8,
  oct: 9, october: 9, "okt": 9, "október": 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

function init() {
  const gamesContainer = document.getElementById("gamesContainer");
  const searchInput = document.getElementById("searchInput");
  const clearSearchBtn = document.getElementById("clearSearch");
  const mobileFiltersToggle = document.getElementById("mobileFiltersToggle");
  const mobileFilterBadge = document.getElementById("mobileFilterBadge");
  const secondaryFiltersGroup = document.getElementById("secondaryFiltersGroup");
  const categorySelect = document.getElementById("categorySelect");
  const developerSelect = document.getElementById("developerSelect");
  const sortSelect = document.getElementById("sortSelect");
  const resetFiltersBtn = document.getElementById("resetFilters");
  const resultsCount = document.getElementById("resultsCount");
  const statPills = Array.from(document.querySelectorAll(".stat-pill"));
  const platformPillsContainer = document.getElementById("platformPills");
  const steam100Toggle = document.getElementById("steam100Toggle");
  const viewModeToggle = document.getElementById("viewModeToggle");

  const trailerModal = document.getElementById("trailerModal");
  const trailerFrame = document.getElementById("trailerFrame");
  const modalTitle = document.getElementById("modalTitle");
  const youtubeExternalLink = document.getElementById("youtubeExternalLink");
  const modalClose = document.querySelector(".close");

  let gamesData = [];
  let cardElements = new Map();
  let countdownIntervalId = null;
  let searchTimeout = null;
  let renderScheduled = false;
  let selectedPlatform = "all";
  let selectedStatus = "all";
  let onlySteam100 = false;
  let viewMode = getSavedViewMode();
  let sectionObserver = null;

  applyViewMode(viewMode, false);

  // ───────────────────────── NÉZET VÁLTÓ (KÁRTYA / LISTA) ─────────────────
  function getSavedViewMode() {
    try {
      const saved = localStorage.getItem(CONFIG.viewStorageKey);
      return saved === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  }

  function applyViewMode(mode, persist = true) {
    viewMode = mode === "list" ? "list" : "grid";
    gamesContainer.classList.toggle("is-list-view", viewMode === "list");

    if (viewModeToggle) {
      viewModeToggle.querySelectorAll(".view-toggle-btn").forEach((btn) => {
        const isActive = btn.dataset.view === viewMode;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
      });
    }

    if (persist) {
      try {
        localStorage.setItem(CONFIG.viewStorageKey, viewMode);
      } catch {
        // Privát böngészés esetén figyelmen kívül hagyjuk
      }
    }
  }

  if (viewModeToggle) {
    viewModeToggle.addEventListener("click", (e) => {
      const btn = e.target.closest(".view-toggle-btn");
      if (!btn) return;
      applyViewMode(btn.dataset.view);
    });
  }

  // ───────────────────────── MOBIL SZŰRŐK LENYITÓ ──────────────────────────
  if (mobileFiltersToggle && secondaryFiltersGroup) {
    mobileFiltersToggle.addEventListener("click", () => {
      const isExpanded = secondaryFiltersGroup.classList.toggle("is-expanded");
      mobileFiltersToggle.setAttribute("aria-expanded", String(isExpanded));
    });
  }

  // ───────────────────────── EGYEDI ÜVEG DROPDOWN VEZÉRLŐ ──────────────────
  const customSelectInstances = new Map();

  function closeAllCustomSelects(exceptInstance = null) {
    customSelectInstances.forEach((inst) => {
      if (inst !== exceptInstance) inst.close();
    });
  }

  class CustomSelectController {
    constructor(wrapper) {
      this.wrapper = wrapper;
      this.selectEl = wrapper.querySelector("select");
      this.iconClass = wrapper.dataset.icon || "fa-filter";
      this.searchable = wrapper.dataset.searchable === "true";
      this.defaultValue = this.selectEl.options[0]?.value || "all";
      this.optionCounts = new Map();
      this.highlightedIndex = -1;

      this.buildDOM();
      this.bindEvents();
      this.refresh();
    }

    buildDOM() {
      this.trigger = document.createElement("button");
      this.trigger.type = "button";
      this.trigger.className = "custom-select-trigger";
      this.trigger.setAttribute("aria-haspopup", "listbox");
      this.trigger.setAttribute("aria-expanded", "false");

      this.trigger.innerHTML = `
        <span class="custom-select-trigger-left">
          <i class="fas ${this.iconClass} custom-select-icon" aria-hidden="true"></i>
          <span class="custom-select-value"></span>
        </span>
        <i class="fas fa-chevron-down custom-select-arrow" aria-hidden="true"></i>
      `;

      this.valueSpan = this.trigger.querySelector(".custom-select-value");

      this.menu = document.createElement("div");
      this.menu.className = "custom-select-menu";

      if (this.searchable) {
        const searchBox = document.createElement("div");
        searchBox.className = "custom-select-search-box";
        searchBox.innerHTML = `
          <i class="fas fa-search" aria-hidden="true"></i>
          <input type="text" class="custom-select-search-input" placeholder="Szűrés a listában..." aria-label="Opciók keresése">
        `;
        this.searchInput = searchBox.querySelector("input");
        this.menu.appendChild(searchBox);
      }

      this.optionsList = document.createElement("div");
      this.optionsList.className = "custom-select-options";
      this.optionsList.setAttribute("role", "listbox");
      this.menu.appendChild(this.optionsList);

      this.wrapper.appendChild(this.trigger);
      this.wrapper.appendChild(this.menu);
    }

    bindEvents() {
      this.trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.wrapper.classList.contains("is-open")) {
          this.close();
        } else {
          this.open();
        }
      });

      this.trigger.addEventListener("keydown", (e) => {
        if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
          e.preventDefault();
          this.open();
        }
      });

      if (this.searchInput) {
        this.searchInput.addEventListener("click", (e) => e.stopPropagation());
        this.searchInput.addEventListener("input", () => {
          this.renderOptions(this.searchInput.value.toLowerCase().trim());
        });
        this.searchInput.addEventListener("keydown", (e) => this.handleMenuKeydown(e));
      }

      this.optionsList.addEventListener("keydown", (e) => this.handleMenuKeydown(e));
    }

    handleMenuKeydown(e) {
      const visibleOptions = Array.from(this.optionsList.querySelectorAll(".custom-select-option"));
      if (e.key === "Escape") {
        e.preventDefault();
        this.close();
        this.trigger.focus();
        return;
      }
      if (visibleOptions.length === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        this.highlightedIndex = (this.highlightedIndex + 1) % visibleOptions.length;
        this.updateHighlight(visibleOptions);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this.highlightedIndex = (this.highlightedIndex - 1 + visibleOptions.length) % visibleOptions.length;
        this.updateHighlight(visibleOptions);
      } else if (e.key === "Enter" && this.highlightedIndex >= 0) {
        e.preventDefault();
        visibleOptions[this.highlightedIndex].click();
      }
    }

    updateHighlight(visibleOptions) {
      visibleOptions.forEach((opt, idx) => {
        opt.classList.toggle("is-highlighted", idx === this.highlightedIndex);
      });
      if (this.highlightedIndex >= 0 && visibleOptions[this.highlightedIndex]) {
        visibleOptions[this.highlightedIndex].scrollIntoView({ block: "nearest" });
      }
    }

    open() {
      closeAllCustomSelects(this);
      this.wrapper.classList.remove("align-right");
      this.wrapper.classList.add("is-open");
      this.trigger.setAttribute("aria-expanded", "true");

      if (this.searchInput) {
        this.searchInput.value = "";
        this.renderOptions("");
      }

      requestAnimationFrame(() => {
        const rect = this.menu.getBoundingClientRect();
        if (rect.right > window.innerWidth - 12) {
          this.wrapper.classList.add("align-right");
        }
        if (this.searchInput) {
          this.searchInput.focus();
        }
      });
    }

    close() {
      this.wrapper.classList.remove("is-open");
      this.trigger.setAttribute("aria-expanded", "false");
      this.highlightedIndex = -1;
    }

    setCounts(countsMap) {
      this.optionCounts = countsMap || new Map();
      this.refresh();
    }

    refresh() {
      const selectedOpt = this.selectEl.options[this.selectEl.selectedIndex] || this.selectEl.options[0];
      const currentVal = selectedOpt ? selectedOpt.value : this.defaultValue;
      this.valueSpan.textContent = selectedOpt ? selectedOpt.textContent : "";

      const isNonDefault = currentVal !== this.defaultValue && currentVal !== "title-asc";
      this.wrapper.classList.toggle("has-value", isNonDefault);

      this.renderOptions(this.searchInput ? this.searchInput.value.toLowerCase().trim() : "");
    }

    renderOptions(filterText = "") {
      const currentVal = this.selectEl.value;
      const options = Array.from(this.selectEl.options);
      const filtered = filterText
        ? options.filter((o) => o.textContent.toLowerCase().includes(filterText))
        : options;

      this.highlightedIndex = -1;

      if (filtered.length === 0) {
        this.optionsList.innerHTML = `<div class="custom-select-empty">Nincs egyező opció</div>`;
        return;
      }

      this.optionsList.innerHTML = "";
      filtered.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "custom-select-option";
        btn.setAttribute("role", "option");
        const isSelected = opt.value === currentVal;
        btn.setAttribute("aria-selected", String(isSelected));
        if (isSelected) btn.classList.add("is-selected");

        const count = this.optionCounts.get(opt.value);
        const countBadge =
          typeof count === "number" ? `<span class="custom-select-option-count">${count}</span>` : "";

        btn.innerHTML = `
          <span class="custom-select-option-label">${escapeHtml(opt.textContent)}</span>
          <span class="custom-select-option-meta">
            ${countBadge}
            <i class="fas fa-check custom-select-check" aria-hidden="true"></i>
          </span>
        `;

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.selectEl.value = opt.value;
          this.refresh();
          this.close();
          this.trigger.focus();
          updateFilters();
        });

        this.optionsList.appendChild(btn);
      });
    }
  }

  document.querySelectorAll(".custom-select").forEach((el) => {
    const targetId = el.dataset.target;
    const instance = new CustomSelectController(el);
    if (targetId) customSelectInstances.set(targetId, instance);
  });

  function syncAllCustomSelects() {
    customSelectInstances.forEach((inst) => inst.refresh());
  }

  document.addEventListener("click", () => closeAllCustomSelects());

  // ───────────────────────── SEGÉDFÜGGVÉNYEK ──────────────────────────────
  function normalizeDate(input) {
    if (!input) return null;
    const s = String(input).trim();
    if (!s) return null;
    const cleaned = s.replace(/\./g, "-").replace(/-+$/, "");
    const parsed = new Date(cleaned);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().split("T")[0];
    }
    return s;
  }

  function getSteamAchievementPercent(game) {
    if (!game) return null;
    const val = game.steam100;

    if (val === true) return 100;

    if (typeof val === "number" && !Number.isNaN(val)) {
      return Math.min(100, Math.max(0, val));
    }

    if (typeof val === "string") {
      const trimmed = val.trim().replace(/%$/, "").trim();
      if (trimmed !== "" && !Number.isNaN(Number(trimmed))) {
        return Math.min(100, Math.max(0, Number(trimmed)));
      }
    }

    if (typeof game.steam100Date === "string" && game.steam100Date.trim() !== "") {
      return 100;
    }

    return null;
  }

  function hasSteam100(game) {
    return getSteamAchievementPercent(game) === 100;
  }

  function parseTimeString(rawTime) {
    if (!rawTime) return "";
    const t = rawTime.trim();
    const m = t.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i);
    if (!m) return t;
    let hours = Number(m[1]);
    const minutes = m[2];
    const seconds = m[3] ? `:${m[3]}` : "";
    const meridiem = m[4] ? m[4].toLowerCase() : null;

    if (meridiem === "pm" && hours < 12) hours += 12;
    if (meridiem === "am" && hours === 12) hours = 0;

    return `${String(hours).padStart(2, "0")}:${minutes}${seconds}`;
  }

  function formatHungarianDateParts(year, monthIndex, day, rawTime) {
    const d = new Date(year, monthIndex, day);
    if (isNaN(d.getTime())) return null;
    const formattedDate = d.toLocaleDateString("hu-HU", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const formattedTime = parseTimeString(rawTime);
    return formattedTime ? `${formattedDate} ${formattedTime}` : formattedDate;
  }

  function formatAchievementDate(input) {
    if (!input) return "";
    const s = String(input).trim();
    if (!s) return "";

    const dmyMatch = s.match(
      /^(\d{1,2})\.?\s+([A-Za-zÁÉÍÓÖŐÚÜŰáéíóöőúüű]+)\.?,?\s+(\d{4})(?:[\s,@]+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?))?$/i
    );
    if (dmyMatch) {
      const day = Number(dmyMatch[1]);
      const monthIndex = MONTH_MAP[dmyMatch[2].toLowerCase()];
      const year = Number(dmyMatch[3]);
      if (monthIndex !== undefined) {
        const res = formatHungarianDateParts(year, monthIndex, day, dmyMatch[4]);
        if (res) return res;
      }
    }

    const mdyMatch = s.match(
      /^([A-Za-zÁÉÍÓÖŐÚÜŰáéíóöőúüű]+)\.?\s+(\d{1,2}),?\s+(\d{4})(?:[\s,@]+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?))?$/i
    );
    if (mdyMatch) {
      const monthIndex = MONTH_MAP[mdyMatch[1].toLowerCase()];
      const day = Number(mdyMatch[2]);
      const year = Number(mdyMatch[3]);
      if (monthIndex !== undefined) {
        const res = formatHungarianDateParts(year, monthIndex, day, mdyMatch[4]);
        if (res) return res;
      }
    }

    const ymdNamedMatch = s.match(
      /^(\d{4})\.?\s+([A-Za-zÁÉÍÓÖŐÚÜŰáéíóöőúüű]+)\.?\s+(\d{1,2})\.?(?:[\s,@]+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?))?$/i
    );
    if (ymdNamedMatch) {
      const year = Number(ymdNamedMatch[1]);
      const monthIndex = MONTH_MAP[ymdNamedMatch[2].toLowerCase()];
      const day = Number(ymdNamedMatch[3]);
      if (monthIndex !== undefined) {
        const res = formatHungarianDateParts(year, monthIndex, day, ymdNamedMatch[4]);
        if (res) return res;
      }
    }

    const isoMatch = s.match(
      /^(\d{4})[-./]\s*(\d{1,2})[-./]\s*(\d{1,2})\.?(?:[T\s,@]+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?))?$/i
    );
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]);
      const day = Number(isoMatch[3]);
      const res = formatHungarianDateParts(year, month - 1, day, isoMatch[4]);
      if (res) return res;
    }

    const dmNoYearMatch = s.match(
      /^(\d{1,2})\.?\s+([A-Za-zÁÉÍÓÖŐÚÜŰáéíóöőúüű]+)\.?(?:[\s,@]+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm)?))$/i
    );
    if (dmNoYearMatch) {
      const day = Number(dmNoYearMatch[1]);
      const monthIndex = MONTH_MAP[dmNoYearMatch[2].toLowerCase()];
      if (monthIndex !== undefined) {
        const d = new Date(new Date().getFullYear(), monthIndex, day);
        if (!isNaN(d.getTime())) {
          const monthDay = d.toLocaleDateString("hu-HU", { month: "long", day: "numeric" });
          const formattedTime = parseTimeString(dmNoYearMatch[3]);
          return `${monthDay} ${formattedTime}`;
        }
      }
    }

    return s;
  }

  /**
   * Determinisztikus gradient fallback borító generálása a játék címe alapján
   */
  function createFallbackArtHTML(title) {
    const clean = String(title || "GAME").trim();
    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
      hash = (hash * 31 + clean.charCodeAt(i)) | 0;
    }
    const hue1 = Math.abs(hash) % 360;
    const hue2 = (hue1 + 68) % 360;

    const words = clean.split(/[\s:\-–]+/).filter(Boolean);
    const monogram =
      words.length >= 2
        ? (words[0][0] + words[1][0]).toUpperCase()
        : clean.slice(0, 2).toUpperCase();

    return `
      <div class="cover-fallback-art" style="--fb-hue-1: ${hue1}; --fb-hue-2: ${hue2};" aria-hidden="true">
        <span class="fallback-monogram">${escapeHtml(monogram)}</span>
        <i class="fas fa-gamepad fallback-subicon"></i>
      </div>
    `;
  }

  function showSkeletonLoading() {
    gamesContainer.innerHTML = `
      <div class="games-section">
        <div class="section-header">
          <h2 class="section-title" style="color: var(--text-secondary);">Játékok betöltése...</h2>
        </div>
        <div class="skeleton-grid">
          ${Array(6).fill(`
            <div class="skeleton-card">
              <div class="skeleton-cover"></div>
              <div class="skeleton-title"></div>
              <div class="skeleton-text"></div>
              <div class="skeleton-text short"></div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function getMyPlayablePlatforms(game) {
    const set = new Set();

    if (Array.isArray(game.platforms)) {
      game.platforms.forEach((p) => {
        if (!p) return;
        const low = String(p).toLowerCase();
        if (low.includes("pc") || low.includes("windows")) set.add("pc");
        if (low.includes("android") || low.includes("ios") || low.includes("mobile")) set.add("mobile");
      });
    }

    if (Array.isArray(game.releaseDates)) {
      game.releaseDates.forEach((rd) => {
        if (!rd || !rd.platform) return;
        const low = String(rd.platform).toLowerCase();
        if (low === "pc" || low === "windows") set.add("pc");
        if (low === "mobile" || low === "android" || low === "ios") set.add("mobile");
      });
    }

    if (game.steamId || game.epicGamesId || game.gogId) set.add("pc");
    if (game.googlePlayStoreId) set.add("mobile");

    const ordered = [];
    if (set.has("pc")) ordered.push("pc");
    if (set.has("mobile")) ordered.push("mobile");
    return ordered;
  }

  function getStoreLinks(game) {
    const links = [];
    const playstationUrl = game.playstationStoreId
      ? game.playstationStoreType === "product"
        ? `https://store.playstation.com/en-us/product/${game.playstationStoreId}`
        : `https://store.playstation.com/en-us/concept/${game.playstationStoreId}`
      : null;

    if (game.steamId) {
      links.push({
        cls: "store-steam",
        label: "Steam",
        icon: '<i class="fab fa-steam" aria-hidden="true"></i>',
        url: `https://store.steampowered.com/app/${game.steamId}`,
      });
    }
    if (game.epicGamesId) {
      links.push({
        cls: "store-epic",
        label: "Epic",
        icon: EPIC_SVG,
        url: `https://store.epicgames.com/en-US/p/${game.epicGamesId}`,
      });
    }
    if (game.gogId) {
      links.push({
        cls: "store-gog",
        label: "GOG",
        icon: '<i class="fas fa-shopping-basket" aria-hidden="true"></i>',
        url: `https://www.gog.com/game/${game.gogId}`,
      });
    }
    if (game.googlePlayStoreId) {
      links.push({
        cls: "store-google",
        label: "Google Play",
        icon: '<i class="fab fa-google-play" aria-hidden="true"></i>',
        url: `https://play.google.com/store/apps/details?id=${game.googlePlayStoreId}`,
      });
    }
    if (playstationUrl) {
      links.push({
        cls: "store-ps",
        label: "PS Store",
        icon: '<i class="fab fa-playstation" aria-hidden="true"></i>',
        url: playstationUrl,
      });
    }
    if (game.xboxStoreId) {
      links.push({
        cls: "store-xbox",
        label: "Xbox",
        icon: '<i class="fab fa-xbox" aria-hidden="true"></i>',
        url: `https://www.xbox.com/en-us/games/store/${game.xboxStoreId.replace(/^\//, "")}`,
      });
    }
    if (game.nintendoStoreId) {
      links.push({
        cls: "store-nintendo",
        label: "Nintendo",
        icon: '<i class="fas fa-gamepad" aria-hidden="true"></i>',
        url: `https://www.nintendo.com/games/detail/${game.nintendoStoreId}`,
      });
    }
    if (game.humbleId) {
      links.push({
        cls: "store-humble",
        label: "Humble",
        icon: '<i class="fas fa-store" aria-hidden="true"></i>',
        url: `https://www.humblebundle.com/store/${game.humbleId}`,
      });
    }
    if (game.itchId) {
      links.push({
        cls: "store-itch",
        label: "itch.io",
        icon: '<i class="fab fa-itch-io" aria-hidden="true"></i>',
        url: `https://itch.io/${game.itchId}`,
      });
    }

    return links;
  }

  // ───────────────────────── ADATBETÖLTÉS ──────────────────────────────────
  async function loadGames() {
    showSkeletonLoading();
    cardElements.clear();

    try {
      const response = await fetch("games.json");
      if (!response.ok) throw new Error(`Szerver hiba: ${response.status}`);

      const text = await response.text();
      const fixedText = text.replace(/,\s*([\]}])/g, "$1");
      const data = JSON.parse(fixedText);

      gamesData = data.games.map((game) => {
        const upToDateGame = {
          nonCompletable: false,
          progress: null,
          steam100: null,
          steam100Date: "",
          category: Array.isArray(game.category) ? game.category : game.category ? [game.category] : ["Egyéb"],
          platforms: Array.isArray(game.platforms) ? game.platforms : game.platforms ? [game.platforms] : [],
          developer: Array.isArray(game.developer) ? game.developer : game.developer ? [game.developer] : [],
          releaseDates: Array.isArray(game.releaseDates) ? game.releaseDates.filter((r) => r !== null && r !== undefined) : [],
          comment: game.comment || "",
          ...game,
        };

        if (Array.isArray(upToDateGame.category)) {
          upToDateGame.category = upToDateGame.category.flatMap((c) =>
            String(c).split(",").map((s) => s.trim()).filter(Boolean)
          );
        }

        upToDateGame.dateAdded = normalizeDate(upToDateGame.dateAdded);
        if (upToDateGame.finishDate) {
          const normFinish = normalizeDate(upToDateGame.finishDate);
          if (normFinish && /^\d{4}-\d{2}-\d{2}$/.test(normFinish)) {
            upToDateGame.finishDate = normFinish;
          } else {
            if (!upToDateGame.comment) {
              upToDateGame.comment = String(upToDateGame.finishDate);
            }
            upToDateGame.finishDate = "";
          }
        }

        upToDateGame.releaseDates = upToDateGame.releaseDates.map((rd) =>
          rd ? { ...rd, date: normalizeDate(rd.date) || rd.date } : rd
        );

        if (upToDateGame.forcePlanned === true) {
          upToDateGame.planned = true;
          delete upToDateGame.forcePlanned;
        }

        if (upToDateGame.nonCompletable === true || upToDateGame.forceCompleted === true) {
          upToDateGame.progress = null;
        }

        if (upToDateGame.progress === 100 && upToDateGame.forceCompleted) {
          delete upToDateGame.forceCompleted;
        }

        if (Array.isArray(upToDateGame.developmentStatus)) {
          upToDateGame.developmentStatus = upToDateGame.developmentStatus.join(", ");
        }

        if (!Array.isArray(upToDateGame.multiplayer) && upToDateGame.multiplayer) {
          upToDateGame.multiplayer = [upToDateGame.multiplayer];
        }

        upToDateGame._coverUrl = getCoverUrl(upToDateGame);
        upToDateGame._hasCoverImage = Boolean(upToDateGame._coverUrl);
        upToDateGame._primaryReleaseTime = getPrimaryReleaseTimestamp(upToDateGame);
        upToDateGame._addedTime = getAddedTimestamp(upToDateGame);
        upToDateGame._myPlatforms = getMyPlayablePlatforms(upToDateGame);
        upToDateGame._storeLinks = getStoreLinks(upToDateGame);

        return upToDateGame;
      });

      gamesData.sort((a, b) =>
        (a.title || "").localeCompare(b.title || "", "hu", { numeric: true, sensitivity: "base" })
      );

      updateStats(gamesData);
      generateFilters(preprocessData(gamesData));
      preloadImages();
      applyFiltersNow();
    } catch (error) {
      console.error("Betöltési hiba:", error);
      gamesContainer.innerHTML = `
        <div class="load-error">
          <h2><i class="fas fa-exclamation-triangle"></i> Rendszerhiba</h2>
          <p>Nem sikerült betölteni a játékokat.</p>
          <p style="font-family: var(--font-mono); background: rgba(0,0,0,0.45); padding: 10px; border-radius: 8px; margin-top: 10px; color: #fff;">${escapeHtml(error.message)}</p>
        </div>`;
    }
  }

  function getPrimaryReleaseTimestamp(game) {
    if (!Array.isArray(game.releaseDates) || game.releaseDates.length === 0) return 0;
    const valid = game.releaseDates
      .map((rd) => (rd && rd.date ? new Date(rd.date).getTime() : NaN))
      .filter((t) => !isNaN(t));
    return valid.length > 0 ? Math.min(...valid) : 0;
  }

  function getAddedTimestamp(game) {
    if (!game.dateAdded || !/^\d{4}-\d{2}-\d{2}$/.test(game.dateAdded)) return 0;
    const t = new Date(game.dateAdded).getTime();
    return isNaN(t) ? 0 : t;
  }

  function updateStats(data) {
    const counts = { total: data.length, inprogress: 0, completed: 0, planned: 0, noncompletable: 0 };
    data.forEach((game) => {
      const st = getGameStatus(game);
      if (counts[st] !== undefined) counts[st]++;
    });

    const elTotal = document.getElementById("statTotal");
    const elInProgress = document.getElementById("statInProgress");
    const elCompleted = document.getElementById("statCompleted");
    const elPlanned = document.getElementById("statPlanned");
    const elEndless = document.getElementById("statEndless");

    if (elTotal) elTotal.textContent = counts.total;
    if (elInProgress) elInProgress.textContent = counts.inprogress;
    if (elCompleted) elCompleted.textContent = counts.completed;
    if (elPlanned) elPlanned.textContent = counts.planned;
    if (elEndless) elEndless.textContent = counts.noncompletable;
  }

  function preprocessData(data) {
    const catCounts = new Map();
    const devCounts = new Map();

    data.forEach((g) => {
      (Array.isArray(g.category) ? g.category : []).forEach((c) => {
        catCounts.set(c, (catCounts.get(c) || 0) + 1);
      });
      const devs = Array.isArray(g.developer) ? g.developer : g.developer ? [g.developer] : [];
      devs.filter(Boolean).forEach((d) => {
        devCounts.set(d, (devCounts.get(d) || 0) + 1);
      });
    });

    return {
      categories: Array.from(catCounts.keys()).sort((a, b) => a.localeCompare(b, "hu")),
      developers: Array.from(devCounts.keys()).sort((a, b) => a.localeCompare(b, "hu")),
      catCounts,
      devCounts,
    };
  }

  function preloadImages() {
    gamesData
      .filter((g) => g._hasCoverImage)
      .slice(0, 14)
      .forEach((game) => {
        const img = new Image();
        img.src = game._coverUrl;
      });
  }

  function getCoverUrl(game) {
    if (game.cover && String(game.cover).trim() !== "") return String(game.cover).trim();
    if (game.steamId) return `https://cdn.akamai.steamstatic.com/steam/apps/${game.steamId}/header.jpg`;
    return "";
  }

  function generateFilters({ categories, developers, catCounts, devCounts }) {
    categorySelect.innerHTML = `
      <option value="all">Összes kategória</option>
      ${categories.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join("")}
    `;
    developerSelect.innerHTML = `
      <option value="all">Összes fejlesztő</option>
      ${developers.map((dev) => `<option value="${escapeHtml(dev)}">${escapeHtml(dev)}</option>`).join("")}
    `;

    customSelectInstances.get("categorySelect")?.setCounts(catCounts);
    customSelectInstances.get("developerSelect")?.setCounts(devCounts);
    syncAllCustomSelects();
  }

  // ───────────────────────── SZŰRÉS ÉS RENDEZÉS ───────────────────────────
  function updateFilters() {
    if (renderScheduled) return;
    renderScheduled = true;
    requestAnimationFrame(() => {
      renderScheduled = false;
      applyFiltersNow();
    });
  }

  function getGameStatus(game) {
    if (game.forceNonCompletable === true || game.nonCompletable === true) return "noncompletable";
    if (game.forceCompleted === true || game.progress === 100) return "completed";
    if (game.forceInProgress === true) return "inprogress";
    if (game.forcePlanned === true || game.planned === true) return "planned";
    if (typeof game.progress === "number" && game.progress > 0 && game.progress < 100) return "inprogress";
    return "planned";
  }

  function sortGamesList(list, sortMode) {
    const byTitleAsc = (a, b) =>
      (a.title || "").localeCompare(b.title || "", "hu", { numeric: true, sensitivity: "base" });

    return [...list].sort((a, b) => {
      if (sortMode === "title-desc") return byTitleAsc(b, a);
      if (sortMode === "progress-desc") {
        const pa = typeof a.progress === "number" ? a.progress : -1;
        const pb = typeof b.progress === "number" ? b.progress : -1;
        return pb !== pa ? pb - pa : byTitleAsc(a, b);
      }
      if (sortMode === "release-desc") {
        return b._primaryReleaseTime !== a._primaryReleaseTime
          ? b._primaryReleaseTime - a._primaryReleaseTime
          : byTitleAsc(a, b);
      }
      if (sortMode === "added-desc") {
        return b._addedTime !== a._addedTime ? b._addedTime - a._addedTime : byTitleAsc(a, b);
      }
      return byTitleAsc(a, b);
    });
  }

  function resetAllFilters() {
    searchInput.value = "";
    categorySelect.value = "all";
    developerSelect.value = "all";
    sortSelect.value = "title-asc";
    selectedPlatform = "all";
    selectedStatus = "all";
    onlySteam100 = false;
    updateFilters();
  }

  function applyFiltersNow() {
    const term = searchInput.value.toLowerCase().trim();
    const category = categorySelect.value;
    const developer = developerSelect.value;
    const sortMode = sortSelect.value;

    syncAllCustomSelects();

    clearSearchBtn.hidden = term.length === 0;

    const secondaryActiveCount =
      (category !== "all" ? 1 : 0) +
      (developer !== "all" ? 1 : 0) +
      (sortMode !== "title-asc" ? 1 : 0);

    if (mobileFilterBadge) {
      mobileFilterBadge.textContent = String(secondaryActiveCount);
      mobileFilterBadge.hidden = secondaryActiveCount === 0;
    }

    const hasActiveFilter =
      term.length > 0 ||
      secondaryActiveCount > 0 ||
      selectedStatus !== "all" ||
      selectedPlatform !== "all" ||
      onlySteam100;

    resetFiltersBtn.hidden = !hasActiveFilter;

    statPills.forEach((pill) => {
      const isActive = pill.dataset.filterStatus === selectedStatus;
      pill.classList.toggle("active", isActive);
      if (selectedStatus !== "all") {
        pill.classList.remove("is-in-view");
      }
    });

    if (platformPillsContainer) {
      platformPillsContainer.querySelectorAll(".chip-pill").forEach((pill) => {
        pill.classList.toggle("active", pill.dataset.platform === selectedPlatform);
      });
    }

    if (steam100Toggle) {
      steam100Toggle.classList.toggle("active", onlySteam100);
      steam100Toggle.setAttribute("aria-pressed", String(onlySteam100));
    }

    let filtered = gamesData;

    if (selectedPlatform !== "all") {
      filtered = filtered.filter((game) => game._myPlatforms.includes(selectedPlatform));
    }
    if (onlySteam100) {
      filtered = filtered.filter((game) => hasSteam100(game));
    }
    if (category !== "all") {
      filtered = filtered.filter((game) => Array.isArray(game.category) && game.category.includes(category));
    }
    if (developer !== "all") {
      filtered = filtered.filter((game) =>
        Array.isArray(game.developer) ? game.developer.includes(developer) : game.developer === developer
      );
    }
    if (term) {
      filtered = filtered.filter((game) => {
        const title = (game.title || "").toLowerCase();
        const devs = (game.developer || []).join(" ").toLowerCase();
        const cats = (game.category || []).join(" ").toLowerCase();
        return title.includes(term) || devs.includes(term) || cats.includes(term);
      });
    }
    if (selectedStatus !== "all") {
      filtered = filtered.filter((game) => getGameStatus(game) === selectedStatus);
    }

    if (resultsCount) {
      resultsCount.textContent = `${filtered.length} találat`;
    }

    displayGames(sortGamesList(filtered, sortMode));
  }

  // ───────────────────────── SCROLLSPY & MEGJELENÍTÉS ──────────────────────
  function setupSectionScrollspy(renderedTypes) {
    if (sectionObserver) {
      sectionObserver.disconnect();
      sectionObserver = null;
    }

    statPills.forEach((pill) => pill.classList.remove("is-in-view"));

    if (selectedStatus !== "all" || renderedTypes.length < 2 || !("IntersectionObserver" in window)) {
      return;
    }

    const sectionEls = renderedTypes
      .map((type) => document.getElementById(`section-${type}`))
      .filter(Boolean);

    sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const type = entry.target.id.replace("section-", "");
            statPills.forEach((pill) => {
              pill.classList.toggle("is-in-view", pill.dataset.filterStatus === type);
            });
          }
        });
      },
      { rootMargin: "-20% 0px -65% 0px", threshold: 0 }
    );

    sectionEls.forEach((sec) => sectionObserver.observe(sec));
  }

  function displayGames(games) {
    if (games.length === 0) {
      setupSectionScrollspy([]);
      gamesContainer.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-gamepad" aria-hidden="true"></i>
          <h2>Nincs találat</h2>
          <p>A megadott szűrőkkel nem található játék. Próbálj meg másik kifejezést vagy állítsd alaphelyzetbe a szűrőket.</p>
          <button type="button" id="emptyResetBtn" class="empty-reset-btn">
            <i class="fas fa-rotate-left" aria-hidden="true"></i>
            <span>Szűrők alaphelyzetbe állítása</span>
          </button>
        </div>
      `;
      const emptyResetBtn = document.getElementById("emptyResetBtn");
      if (emptyResetBtn) {
        emptyResetBtn.addEventListener("click", resetAllFilters);
      }
      return;
    }

    const groups = {
      inprogress: [],
      completed: [],
      planned: [],
      noncompletable: [],
    };

    games.forEach((game) => {
      groups[getGameStatus(game)].push(game);
    });

    const fragment = document.createDocumentFragment();
    const renderedTypes = [];

    const sections = [
      { title: "Jelenleg futó végigjátszások", icon: "fa-fire", games: groups.inprogress, type: "inprogress" },
      { title: "Befejezett végigjátszások", icon: "fa-trophy", games: groups.completed, type: "completed" },
      { title: "Tervezett játékok", icon: "fa-bookmark", games: groups.planned, type: "planned" },
      { title: "Nem befejezhető játékok", icon: "fa-infinity", games: groups.noncompletable, type: "noncompletable" },
    ];

    sections.forEach(({ title, icon, games: sectionGames, type }) => {
      if (sectionGames.length === 0) return;

      renderedTypes.push(type);

      const section = document.createElement("section");
      section.id = `section-${type}`;
      section.className = `games-section ${type}-section`;
      section.innerHTML = `
        <div class="section-header">
          <h2 class="section-title"><i class="fas ${icon}" aria-hidden="true"></i> ${title}</h2>
          <span class="section-count">${sectionGames.length} db</span>
        </div>
      `;

      const grid = document.createElement("div");
      grid.className = "games-grid";

      sectionGames.forEach((game) => {
        let card = cardElements.get(game);
        if (!card) {
          card = createGameCardElement(game);
          cardElements.set(game, card);
        }
        grid.appendChild(card);
      });

      section.appendChild(grid);
      fragment.appendChild(section);
    });

    gamesContainer.replaceChildren(fragment);
    setupSectionScrollspy(renderedTypes);

    requestAnimationFrame(() => {
      document.querySelectorAll(".cover-progress-fill").forEach((bar) => {
        const progress = bar.parentElement.getAttribute("data-progress");
        bar.style.width = progress ? `${progress}%` : "0%";
      });
      startCountdowns();
    });
  }

  // ───────────────────────── KÁRTYA GENERÁLÁS ─────────────────────────────
  function createGameCardElement(game) {
    const isNew = checkIfNew(game.dateAdded);
    const isPrePurchase = Array.isArray(game.developmentStatus)
      ? game.developmentStatus.includes("pre-purchase")
      : game.developmentStatus === "pre-purchase";
    const hasProgress = typeof game.progress === "number" && !game.nonCompletable && !game.forceCompleted;
    const isComplete = hasProgress && game.progress === 100;
    const isSteam100 = hasSteam100(game);
    const status = getGameStatus(game);

    const isLikelyPortraitArt =
      !game.steamId &&
      game._myPlatforms.length === 1 &&
      game._myPlatforms[0] === "mobile";

    let countdownHTML = "";
    if (isPrePurchase && game.releaseDates) {
      const fullRelease = game.releaseDates.find((rd) => rd && rd.type === "full-release");
      if (fullRelease && fullRelease.date) {
        const gameTitleId = (game.title || "game").replace(/[^a-z0-9]/gi, "-").toLowerCase();
        countdownHTML = `
          <div class="countdown-container">
            <div id="countdown-${gameTitleId}" class="countdown-timer" data-release-date="${fullRelease.date}"></div>
          </div>
        `;
      }
    }

    const trailerBtnHtml = game.videoId
      ? `<button type="button" class="cover-trailer-btn" title="Előzetes megtekintése" aria-label="${escapeHtml(game.title)} előzetes megtekintése">
           <i class="fab fa-youtube" aria-hidden="true"></i>
           <span>Előzetes</span>
         </button>`
      : "";

    const coverMediaHtml = game._hasCoverImage
      ? `<div class="cover-backdrop" style="background-image: url('${escapeHtml(game._coverUrl)}');"></div>
         <img class="cover-main-img" src="${escapeHtml(game._coverUrl)}" alt="${escapeHtml(game.title)} borítókép" loading="lazy" decoding="async">`
      : createFallbackArtHTML(game.title);

    const coverProgressHtml = hasProgress
      ? `<div class="cover-progress-track" data-progress="${game.progress}" role="progressbar" aria-valuenow="${game.progress}" aria-valuemin="0" aria-valuemax="100" aria-label="Haladás: ${game.progress}%">
           <div class="cover-progress-fill ${isComplete ? "is-complete" : ""}"></div>
         </div>`
      : "";

    // Műfajok (1 sorra korlátozva: első 3 + "+N" lenyitó gomb)
    const categories = Array.isArray(game.category) ? game.category : [];
    const visibleGenres = categories.slice(0, CONFIG.maxVisibleGenres);
    const hiddenGenres = categories.slice(CONFIG.maxVisibleGenres);

    const visibleGenresHtml = visibleGenres
      .map((cat) => `<button type="button" class="category-tag clickable-tag" data-filter-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
      .join("");

    const hiddenGenresHtml =
      hiddenGenres.length > 0
        ? `<span class="extra-genres-wrap" hidden>${hiddenGenres
            .map((cat) => `<button type="button" class="category-tag clickable-tag" data-filter-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
            .join("")}</span>
           <button type="button" class="category-tag category-overflow-btn" data-extra-count="${hiddenGenres.length}" title="${escapeHtml(hiddenGenres.join(", "))}" aria-expanded="false">+${hiddenGenres.length}</button>`
        : "";

    const card = document.createElement("article");
    card.className = "game-card";
    card.dataset.status = status;
    card.innerHTML = `
      <div class="game-cover ${isLikelyPortraitArt ? "is-portrait-art" : ""}">
        ${coverMediaHtml}
        <div class="cover-badges">
          ${isNew ? '<span class="new-badge">ÚJ</span>' : ""}
          ${isPrePurchase ? '<span class="pre-purchase-badge">ELŐRENDELHETŐ</span>' : ""}
          ${game.forceCompleted ? '<span class="forced-badge">BEFEJEZETT</span>' : ""}
          ${isSteam100 ? `<span class="steam-100-badge" title="Steam Achievements: 100%"><i class="fas fa-trophy"></i> 100%</span>` : ""}
        </div>
        ${trailerBtnHtml}
        ${coverProgressHtml}
      </div>
      <div class="game-info">
        ${countdownHTML}
        <div class="game-header">
          <h3 class="game-title">${escapeHtml(game.title)}</h3>
          ${hasProgress ? `<div class="game-progress ${isComplete ? "is-complete" : ""}">${game.progress}%</div>` : ""}
        </div>
        ${createGameDetails(game)}
        <div class="bottom-tags-container">
          <div class="category-tags">
            ${visibleGenresHtml}
            ${hiddenGenresHtml}
          </div>
        </div>
      </div>
    `;

    // Borítókép arány felismerés és hiba-fallback
    const coverEl = card.querySelector(".game-cover");
    const coverImg = card.querySelector(".cover-main-img");
    if (coverEl && coverImg) {
      coverImg.addEventListener("load", () => {
        if (
          coverImg.naturalWidth > 0 &&
          coverImg.naturalHeight > 0 &&
          coverImg.naturalWidth / coverImg.naturalHeight < 1.35
        ) {
          coverEl.classList.add("is-portrait-art");
        }
      });

      coverImg.addEventListener("error", () => {
        const backdrop = coverEl.querySelector(".cover-backdrop");
        if (backdrop) backdrop.remove();
        coverImg.remove();
        coverEl.classList.remove("is-portrait-art");
        coverEl.insertAdjacentHTML("afterbegin", createFallbackArtHTML(game.title));
      });
    }

    // Műfaj "+N" lenyitó
    const overflowBtn = card.querySelector(".category-overflow-btn");
    if (overflowBtn) {
      overflowBtn.addEventListener("click", () => {
        const extraWrap = card.querySelector(".extra-genres-wrap");
        if (!extraWrap) return;
        const willShow = extraWrap.hidden;
        extraWrap.hidden = !willShow;
        overflowBtn.setAttribute("aria-expanded", String(willShow));
        overflowBtn.textContent = willShow ? "−" : `+${overflowBtn.dataset.extraCount}`;
      });
    }

    const trailerBtn = card.querySelector(".cover-trailer-btn");
    if (trailerBtn && game.videoId) {
      trailerBtn.addEventListener("click", () =>
        window.showTrailer(game.videoId, game._hasCoverImage ? game._coverUrl : "", game.title)
      );
    }

    card.querySelectorAll("[data-filter-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        categorySelect.value = btn.dataset.filterCat;
        updateFilters();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    card.querySelectorAll("[data-filter-dev]").forEach((btn) => {
      btn.addEventListener("click", () => {
        developerSelect.value = btn.dataset.filterDev;
        updateFilters();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    const releaseToggle = card.querySelector(".release-toggle-btn");
    if (releaseToggle) {
      releaseToggle.addEventListener("click", () => {
        const extraList = card.querySelector(".release-extra-list");
        if (!extraList) return;
        const isHidden = extraList.hidden;
        extraList.hidden = !isHidden;
        const label = releaseToggle.dataset.collapsedLabel;
        releaseToggle.innerHTML = isHidden
          ? `<i class="fas fa-chevron-up"></i> Kevesebb kiadás`
          : `<i class="fas fa-chevron-down"></i> ${label}`;
      });
    }

    return card;
  }

  function renderReleaseLine(release) {
    const platformIcons = {
      pc: '<i class="fas fa-desktop"></i>',
      ps: '<i class="fab fa-playstation"></i>',
      xbox: '<i class="fab fa-xbox"></i>',
      switch: '<i class="fas fa-gamepad"></i>',
      linux: '<i class="fab fa-linux"></i>',
      mac: '<i class="fab fa-apple"></i>',
      mobile: '<i class="fas fa-mobile-screen"></i>',
    };

    const platformLabels = {
      pc: "PC",
      ps: "PlayStation",
      xbox: "Xbox",
      switch: "Nintendo Switch",
      linux: "Linux",
      mac: "Mac",
      mobile: "Mobil",
    };

    const typeLabel = {
      "full-release": "Teljes kiadás",
      "early-access": "Early Access",
      remastered: "Remastered",
      "server-closed": "Szerverek leállítva",
      "in-development": "Fejlesztés alatt",
      announced: "Bejelentve",
    }[release.type] || release.type;

    const platClass = (release.platform || "").toLowerCase();
    const iconHtml = platformIcons[platClass] || '<i class="fas fa-calendar"></i>';
    const platName = platformLabels[platClass] || escapeHtml(release.platform);
    const hasDate = release.date && typeof release.date === "string" && release.date.trim() !== "";

    const textHtml = hasDate
      ? `${platName} · ${typeLabel}: <span class="meta-line-date">${escapeHtml(formatDate(release.date))}</span>`
      : `${platName} · ${typeLabel}`;

    return `<div class="meta-line platform-${platClass}">${iconHtml}<span>${textHtml}</span></div>`;
  }

  function createMyPlatformsBadges(game) {
    const badges = [];
    if (game._myPlatforms.includes("pc")) {
      badges.push(`<span class="my-platform-badge is-pc" title="Játszható PC-n"><i class="fas fa-desktop" aria-hidden="true"></i> PC</span>`);
    }
    if (game._myPlatforms.includes("mobile")) {
      badges.push(`<span class="my-platform-badge is-mobile" title="Játszható Mobilon"><i class="fas fa-mobile-screen" aria-hidden="true"></i> Mobil</span>`);
    }
    if (game.hasDLC) {
      badges.push(`<span class="dlc-pill" title="Tartalmaz DLC-t">+DLC</span>`);
    }
    return badges.length > 0 ? `<div class="my-platform-group">${badges.join("")}</div>` : "";
  }

  function createGameDetails(game) {
    // 1. Személyes végigjátszási adatok
    const playLogLines = [];

    const isCompleted = game.progress === 100 || game.forceCompleted === true;
    if (isCompleted && game.finishDate) {
      playLogLines.push(
        `<div class="meta-line is-finished"><i class="fas fa-trophy"></i><span>Végigjátszva: <strong>${escapeHtml(formatDate(game.finishDate))}</strong></span></div>`
      );
    }

    const steamPercent = getSteamAchievementPercent(game);
    if (steamPercent !== null) {
      const formattedAchTime = formatAchievementDate(game.steam100Date);
      const timeSpan = formattedAchTime
        ? ` <span class="achievement-date">(${escapeHtml(formattedAchTime)})</span>`
        : "";
      playLogLines.push(
        `<div class="meta-line is-steam"><i class="fab fa-steam"></i><span>Steam Achievements: <strong>${steamPercent}%</strong>${timeSpan}</span></div>`
      );
    }

    if (game.playTime && game.playTime !== "Ismeretlen") {
      playLogLines.push(
        `<div class="meta-line is-playtime"><i class="fas fa-clock"></i><span>Játékidő: ${escapeHtml(game.playTime)}</span></div>`
      );
    }

    const playLogHtml = playLogLines.length > 0 ? `<div class="meta-specs-block">${playLogLines.join("")}</div>` : "";

    // 2. Laposított Áruházak & Megjelenés szekció
    const storeLinksHtml =
      game._storeLinks.length > 0
        ? `<div class="store-links-row">
            ${game._storeLinks
              .map(
                (st) =>
                  `<a href="${st.url}" target="_blank" rel="noopener noreferrer" class="store-chip ${st.cls}" title="Megnyitás: ${st.label}">
                    ${st.icon}
                    <span>${st.label}</span>
                  </a>`
              )
              .join("")}
          </div>`
        : "";

    let releaseSectionHtml = "";
    if (game.releaseDates && Array.isArray(game.releaseDates)) {
      const validDates = game.releaseDates.filter((rd) => {
        if (!rd) return false;
        if (rd.type === "announced") return true;
        return rd.date && rd.date.toLowerCase() !== "nincs adat";
      });

      const platformOrder = { pc: 1, mobile: 2, linux: 3, mac: 4, ps: 5, xbox: 6, switch: 7 };
      validDates.sort(
        (a, b) =>
          (platformOrder[(a.platform || "").toLowerCase()] || 99) -
          (platformOrder[(b.platform || "").toLowerCase()] || 99)
      );

      if (validDates.length > 0) {
        const myPlatformDates = validDates.filter((rd) => {
          const p = (rd.platform || "").toLowerCase();
          return p === "pc" || p === "mobile";
        });

        const primaryDates = myPlatformDates.length > 0 ? myPlatformDates : validDates.slice(0, 1);
        const primarySet = new Set(primaryDates);
        const extraDates = validDates.filter((rd) => !primarySet.has(rd));

        const shortPlatNames = {
          ps: "PS",
          xbox: "Xbox",
          switch: "Switch",
          linux: "Linux",
          mac: "Mac",
          pc: "PC",
          mobile: "Mobil",
        };

        const extraPlatSummary = Array.from(
          new Set(extraDates.map((rd) => shortPlatNames[(rd.platform || "").toLowerCase()] || rd.platform))
        ).join(", ");

        const collapsedLabel = extraPlatSummary
          ? `+${extraDates.length} további platform (${escapeHtml(extraPlatSummary)})`
          : `+${extraDates.length} további kiadás`;

        releaseSectionHtml = `
          <div class="release-lines-group">
            ${primaryDates.map(renderReleaseLine).join("")}
            ${
              extraDates.length > 0
                ? `
                  <div class="release-extra-list" hidden>
                    ${extraDates.map(renderReleaseLine).join("")}
                  </div>
                  <button type="button" class="release-toggle-btn" data-collapsed-label="${collapsedLabel}">
                    <i class="fas fa-chevron-down"></i> ${collapsedLabel}
                  </button>
                `
                : ""
            }
          </div>
        `;
      }
    }

    const storeAndReleaseBlockHtml =
      storeLinksHtml || releaseSectionHtml
        ? `
          <div class="store-release-section">
            <div class="store-box-header">
              <span><i class="fas fa-store" aria-hidden="true"></i> Áruházak &amp; Megjelenés</span>
            </div>
            ${storeLinksHtml}
            ${releaseSectionHtml}
          </div>
        `
        : "";

    // 3. De-pilled inline metaadatok (Fejlesztő · Mód · Állapot)
    const inlineParts = [];

    if (game.developer && game.developer.length > 0) {
      const devs = Array.isArray(game.developer) ? game.developer : [game.developer];
      const firstDev = escapeHtml(devs[0]);
      const extra = devs.length > 1 ? ` <span class="dev-extra">+${devs.length - 1}</span>` : "";
      const titleAttr = devs.length > 1 ? `title="${escapeHtml(devs.join(", "))}"` : "";
      inlineParts.push(
        `<button type="button" class="inline-dev-link clickable-tag" data-filter-dev="${firstDev}" ${titleAttr}>${firstDev}${extra}</button>`
      );
    }

    if (game.multiplayer && game.multiplayer.length > 0) {
      const mpLabels = game.multiplayer.map((mp) =>
        mp === "local" ? "Helyi" : mp === "singleplayer" ? "Egyjátékos" : "Online"
      );
      inlineParts.push(`<span class="inline-mode-text">${escapeHtml(mpLabels.join(" / "))}</span>`);
    }

    if (game.developmentStatus) {
      const statusList = (
        Array.isArray(game.developmentStatus)
          ? game.developmentStatus
          : String(game.developmentStatus).split(",")
      )
        .map((s) => s.trim())
        .filter((s) => s && s !== "pre-purchase");

      statusList.forEach((st) => {
        inlineParts.push(`<span class="inline-status-text ${escapeHtml(st)}">${escapeHtml(getStatusText(st))}</span>`);
      });
    }

    const inlineMetaHtml =
      inlineParts.length > 0
        ? `<div class="meta-inline-list">${inlineParts.join('<span class="meta-dot" aria-hidden="true">·</span>')}</div>`
        : "";

    // 4. Megjegyzés
    let commentHtml = "";
    const commentSource = game.comment || (Array.isArray(game.comments) ? game.comments.join("; ") : game.comments);
    if (commentSource) {
      commentHtml = `
        <div class="game-comment">
          <div class="comment-header">
            <i class="fas fa-sticky-note"></i> <span class="comment-label">Megjegyzés</span>
          </div>
          <p class="comment-text">${escapeHtml(commentSource)}</p>
        </div>
      `;
    }

    return `
      <div class="game-details">
        <div class="meta-identity-row">
          ${createMyPlatformsBadges(game)}
          ${inlineMetaHtml}
        </div>
        ${playLogHtml}
        ${commentHtml}
        ${storeAndReleaseBlockHtml}
      </div>
    `;
  }

  function getStatusText(status) {
    return (
      {
        "in-development": "Fejlesztés alatt",
        "early-access": "Early Access",
        "server-closed": "Szerverek bezárva",
        remastered: "Remastered",
        "full-release": "Teljes kiadás",
      }[status] || status
    );
  }

  function checkIfNew(date) {
    if (!date) return false;
    const d = new Date(date);
    if (isNaN(d.getTime())) return false;
    return Math.floor((new Date() - d) / (1000 * 60 * 60 * 24)) < 7;
  }

  function formatDate(dateString) {
    if (!dateString || String(dateString).toLowerCase() === "nincs adat") return "Nincs adat";
    if (/^\d{4}-Q[1-4]$/i.test(String(dateString).trim())) return String(dateString).trim();
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return String(dateString);
    return d.toLocaleDateString("hu-HU", { year: "numeric", month: "long", day: "numeric" });
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ───────────────────────── COUNTDOWN ────────────────────────────────────
  function startCountdowns() {
    if (countdownIntervalId) {
      clearInterval(countdownIntervalId);
      countdownIntervalId = null;
    }

    const timers = Array.from(document.querySelectorAll(".countdown-timer"));
    if (timers.length === 0) return;

    const update = () => {
      let anyActive = false;
      timers.forEach((timer) => {
        const releaseDateStr = timer.dataset.releaseDate;
        if (!releaseDateStr) return;
        const releaseDate = new Date(releaseDateStr);
        if (isNaN(releaseDate.getTime())) return;

        const diff = releaseDate - new Date();
        if (diff <= 0) {
          timer.textContent = "MEGJELENT!";
          timer.classList.add("released");
          return;
        }
        anyActive = true;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        timer.textContent = `${days} nap ${hours}ó ${minutes}p ${seconds}s`;
      });
      if (!anyActive && countdownIntervalId) {
        clearInterval(countdownIntervalId);
        countdownIntervalId = null;
      }
    };

    update();
    countdownIntervalId = setInterval(update, 1000);
  }

  // ───────────────────────── MODAL & ESEMÉNYEK ────────────────────────────
  window.showTrailer = function (videoId, coverUrl, title) {
    let coverBackground = trailerModal.querySelector(".modal-cover-background");
    if (!coverBackground) {
      coverBackground = document.createElement("div");
      coverBackground.className = "modal-cover-background";
      trailerModal.insertBefore(coverBackground, trailerModal.firstChild);
    }
    coverBackground.style.backgroundImage = coverUrl ? `url(${coverUrl})` : "none";
    if (modalTitle) modalTitle.textContent = title ? `${title} — Előzetes` : "Előzetes";
    if (youtubeExternalLink) {
      youtubeExternalLink.href = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    }
    trailerFrame.referrerPolicy = "strict-origin-when-cross-origin";
    trailerFrame.src = `${CONFIG.youtubeEmbedUrl}${encodeURIComponent(videoId)}?autoplay=1&rel=0`;
    trailerModal.style.display = "block";
    trailerModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (modalClose) modalClose.focus();
  };

  function closeModal() {
    trailerFrame.src = "";
    trailerModal.style.display = "none";
    trailerModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  if (modalClose) modalClose.addEventListener("click", closeModal);
  window.addEventListener("click", (e) => {
    if (e.target === trailerModal) closeModal();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (trailerModal.style.display === "block") {
        closeModal();
        return;
      }
      closeAllCustomSelects();
      return;
    }
    if (
      e.key === "/" &&
      document.activeElement !== searchInput &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)
    ) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(updateFilters, 140);
  });

  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchInput.focus();
    updateFilters();
  });

  statPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      selectedStatus = pill.dataset.filterStatus || "all";
      updateFilters();
      if (window.scrollY > 220) {
        gamesContainer.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  if (platformPillsContainer) {
    platformPillsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip-pill");
      if (!btn) return;
      selectedPlatform = btn.dataset.platform || "all";
      updateFilters();
    });
  }

  if (steam100Toggle) {
    steam100Toggle.addEventListener("click", () => {
      onlySteam100 = !onlySteam100;
      updateFilters();
    });
  }

  resetFiltersBtn.addEventListener("click", resetAllFilters);

  categorySelect.addEventListener("change", updateFilters);
  developerSelect.addEventListener("change", updateFilters);
  sortSelect.addEventListener("change", updateFilters);

  loadGames();
}

// ───────────────────────── FOOTER & BACK-TO-TOP ───────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  const yearSpan = document.getElementById("currentYear");
  if (yearSpan) yearSpan.textContent = new Date().getFullYear();

  const backToTop = document.getElementById("backToTop");
  if (!backToTop) return;

  let scrollRaf = null;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = null;
        backToTop.classList.toggle("visible", window.scrollY > 300);
      });
    },
    { passive: true }
  );

  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
});