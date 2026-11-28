/**
 * UMBRYL Ecosystem Interactive Runtime
 * Subdomain-aware navigation, global Cmd+K / "/" quick-jump palette,
 * brushed-metal specular hover sheen, mobile drawer, scroll reveals,
 * live filter counters, Labs & Studio readiness dossiers,
 * and Store variant selection + thumb-zone Reserve Bag + tactile feedback.
 */

(function () {
  "use strict";

  /**
   * Set PREFER_SUBDOMAINS to true once labs.umbryl.com, studio.umbryl.com,
   * and store.umbryl.com have been attached as Custom Domains in Cloudflare Pages.
   * Visitors arriving directly on any *.umbryl.com subdomain automatically
   * get full cross-subdomain links even when this flag is false.
   */
  const PREFER_SUBDOMAINS = false;

  const SUBDOMAIN_URLS = {
    home: "https://umbryl.com/",
    labs: "https://labs.umbryl.com/",
    studio: "https://studio.umbryl.com/",
    store: "https://store.umbryl.com/",
  };

  const PATH_URLS = {
    home: "/",
    labs: "/labs/",
    studio: "/studio/",
    store: "/store/",
  };

  const DIVISION_HOSTS = new Set([
    "labs.umbryl.com",
    "www.labs.umbryl.com",
    "studio.umbryl.com",
    "www.studio.umbryl.com",
    "store.umbryl.com",
    "www.store.umbryl.com",
  ]);

  function getNavMap() {
    const host = window.location.hostname.toLowerCase();
    const isMainDomain = host === "umbryl.com" || host === "www.umbryl.com";
    const useSubdomains = DIVISION_HOSTS.has(host) || (isMainDomain && PREFER_SUBDOMAINS);
    return useSubdomains ? SUBDOMAIN_URLS : PATH_URLS;
  }

  function resolveDestination(division, hash) {
    const map = getNavMap();
    return (map[division] || "/") + (hash || "");
  }

  function initSubdomainLinks() {
    const map = getNavMap();
    document.querySelectorAll("[data-umbryl-nav]").forEach((el) => {
      const target = el.getAttribute("data-umbryl-nav");
      const hash = el.getAttribute("data-umbryl-hash") || "";
      if (target && map[target]) {
        el.setAttribute("href", map[target] + hash);
      }
    });
  }

  function initYear() {
    const year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach((el) => {
      el.textContent = year;
    });
  }

  /* ---------- Brushed-Metal Specular Hover Sheen ---------- */

  function initSurfaceSheen() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (reduced || !finePointer) return;

    document.querySelectorAll(".division-card, .program-card, .product-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
      });
    });
  }

  /* ---------- Toast Utility ---------- */

  function showToast(message, actionLabel, onAction) {
    let stack = document.getElementById("umbryl-toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "umbryl-toast-stack";
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }

    const toast = document.createElement("div");
    toast.className = "toast";

    const text = document.createElement("span");
    text.textContent = message;
    toast.appendChild(text);

    if (actionLabel && typeof onAction === "function") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toast-action";
      btn.textContent = actionLabel;
      btn.addEventListener("click", () => {
        toast.remove();
        onAction();
      });
      toast.appendChild(btn);
    }

    stack.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "opacity 180ms ease, transform 180ms ease";
      setTimeout(() => toast.remove(), 200);
    }, 3600);
  }

  /* ---------- Mobile / Tablet Navigation Drawer ---------- */

  function initMobileNav() {
    const toggle = document.getElementById("nav-toggle");
    const mobileNav = document.getElementById("mobile-nav");
    if (!toggle || !mobileNav) return;

    function setOpen(open) {
      mobileNav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    }

    toggle.addEventListener("click", () => {
      setOpen(!mobileNav.classList.contains("is-open"));
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mobileNav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960 && mobileNav.classList.contains("is-open")) {
        setOpen(false);
      }
    });
  }

  /* ---------- Scroll Reveal ---------- */

  function initReveal() {
    const nodes = document.querySelectorAll("[data-reveal]");
    if (!nodes.length) return;

    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -16px 0px" }
    );

    nodes.forEach((node) => observer.observe(node));
  }

  /* ---------- Filterable Program & Catalog Grids + Live Counter ---------- */

  function initFilterableLists() {
    document.querySelectorAll("[data-filter-root]").forEach((root) => {
      const tabs = root.querySelectorAll("[data-filter]");
      const items = root.querySelectorAll("[data-category]");
      const searchInput = root.querySelector("[data-filter-search]");
      const emptyState = root.querySelector("[data-empty-state]");
      const countEl = root.querySelector("[data-result-count]");
      const resetBtns = root.querySelectorAll("[data-reset-filters]");
      const totalCount = items.length;
      let activeCategory = "all";

      function applyFilters() {
        const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
        let visibleCount = 0;

        items.forEach((item) => {
          const itemCategory = (item.getAttribute("data-category") || "").toLowerCase();
          const searchText = (
            item.getAttribute("data-search") || item.textContent || ""
          ).toLowerCase();

          const matchesCategory = activeCategory === "all" || itemCategory === activeCategory;
          const matchesQuery = !query || searchText.includes(query);
          const show = matchesCategory && matchesQuery;

          item.classList.toggle("is-hidden", !show);
          if (show) visibleCount += 1;
        });

        if (emptyState) {
          emptyState.hidden = visibleCount > 0;
        }

        if (countEl) {
          countEl.textContent = `Showing ${visibleCount} of ${totalCount}`;
        }

        const isFiltered = activeCategory !== "all" || Boolean(query);
        resetBtns.forEach((btn) => {
          if (btn.hasAttribute("data-auto-hide")) {
            btn.hidden = !isFiltered;
          }
        });
      }

      function resetAll() {
        activeCategory = "all";
        if (searchInput) searchInput.value = "";
        tabs.forEach((t) => {
          const isAll = (t.getAttribute("data-filter") || "all").toLowerCase() === "all";
          t.classList.toggle("is-active", isAll);
          t.setAttribute("aria-pressed", String(isAll));
        });
        applyFilters();
      }

      tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          activeCategory = (tab.getAttribute("data-filter") || "all").toLowerCase();
          tabs.forEach((t) => {
            const isCurrent = t === tab;
            t.classList.toggle("is-active", isCurrent);
            t.setAttribute("aria-pressed", String(isCurrent));
          });
          applyFilters();
        });
      });

      resetBtns.forEach((btn) => {
        btn.addEventListener("click", resetAll);
      });

      if (searchInput) {
        searchInput.addEventListener("input", applyFilters);
      }

      applyFilters();
    });
  }

  /* ---------- Early Access / Pilot / Playtest Forms ---------- */

  function initAccessForms() {
    document.querySelectorAll("[data-access-form]").forEach((form) => {
      const emailInput = form.querySelector('input[type="email"]');
      const feedback = form.querySelector("[data-form-feedback]");
      const divisionContext = form.getAttribute("data-access-form") || "UMBRYL";

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!emailInput || !feedback) return;

        const email = emailInput.value.trim();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          feedback.textContent = "Please enter a valid email address.";
          feedback.classList.add("is-error");
          emailInput.focus();
          return;
        }

        const interests = Array.from(
          form.querySelectorAll('input[name="interest"]:checked')
        ).map((el) => el.value);

        const scope = interests.length ? interests.join(", ") : divisionContext;
        const subject = encodeURIComponent(`UMBRYL Early Access — ${scope}`);
        const body = encodeURIComponent(
          `Please add ${email} to UMBRYL early access updates.\n\nAreas of interest: ${scope}\nSource: ${window.location.href}`
        );

        feedback.classList.remove("is-error");
        feedback.innerHTML = `✓ Added for <strong>${scope}</strong>. <a href="mailto:hello@umbryl.com?subject=${subject}&body=${body}" style="text-decoration:underline;color:#ffffff;">Confirm via email</a> for priority dispatch.`;
        form.reset();
      });
    });
  }

  /* ---------- Global Quick-Jump Command Palette (Cmd+K / Ctrl+K / "/") ---------- */

  function initCommandPalette() {
    const COMMAND_INDEX = [
      { title: "UMBRYL Core Overview", sub: "umbryl.com · Brand hub & operating standard", tag: "Division", division: "home", hash: "" },
      { title: "UMBRYL Labs", sub: "labs.umbryl.com · Physical products & hardware R&D", tag: "Division", division: "labs", hash: "" },
      { title: "UMBRYL Studio", sub: "studio.umbryl.com · Software, games & real-time 3D", tag: "Division", division: "studio", hash: "" },
      { title: "UMBRYL Store", sub: "store.umbryl.com · Direct gear, tools & apparel", tag: "Division", division: "store", hash: "" },
      { title: "LAB-01 · Modular Rail & Mounting Chassis", sub: "15mm carbon + CNC 6061-T6 field rig", tag: "Labs", division: "labs", hash: "#programs" },
      { title: "LAB-02 · Compact Autonomous Rover Frame", sub: "Modular robotics chassis in Prototype Rev B", tag: "Labs", division: "labs", hash: "#programs" },
      { title: "LAB-03 · Machined Precision Driver System", sub: "Billet aluminum driver & S2 bit dock", tag: "Labs", division: "labs", hash: "#programs" },
      { title: "LAB-04 · Desktop Telemetry & Control Dock", sub: "Machined desk enclosure with hall-effect encoders", tag: "Labs", division: "labs", hash: "#programs" },
      { title: "STU-01 · Project Umbra", sub: "Atmospheric tactical sci-fi exploration game", tag: "Studio", division: "studio", hash: "#projects" },
      { title: "STU-02 · Interactive 3D Space & Layout Engine", sub: "Browser-native WebGL visualization platform", tag: "Studio", division: "studio", hash: "#projects" },
      { title: "STU-03 · UMBRYL Link & Telemetry Console", sub: "Offline-first companion app for Labs hardware", tag: "Studio", division: "studio", hash: "#projects" },
      { title: "Machined Precision Driver Kit ($95)", sub: "UMB-TL-01 · First-run workshop tool", tag: "Store", division: "store", hash: "#catalog" },
      { title: "Modular Carbon Rail Starter Kit ($165)", sub: "UMB-LB-02 · Carbon rod field chassis", tag: "Store", division: "store", hash: "#catalog" },
      { title: "Billet Field Enclosure Case ($78)", sub: "UMB-LB-04 · Bead-blasted aluminum enclosure", tag: "Store", division: "store", hash: "#catalog" },
      { title: "Heavyweight Obsidian Shop Hoodie ($88)", sub: "UMB-AP-01 · 480gsm structured cotton fleece", tag: "Store", division: "store", hash: "#catalog" },
      { title: "Anti-Static Obsidian Bench Mat ($48)", sub: "UMB-TL-03 · 900x400mm ESD assembly surface", tag: "Store", division: "store", hash: "#catalog" },
      { title: "Studio Founding Supporter Pass ($35)", sub: "UMB-ST-01 · Playtests, stems & milled titanium option", tag: "Store", division: "store", hash: "#catalog" },
    ];

    let backdrop = document.getElementById("cmd-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "cmd-backdrop";
      backdrop.className = "overlay-backdrop";
      backdrop.style.zIndex = "230";
      document.body.appendChild(backdrop);
    }

    const modal = document.createElement("div");
    modal.id = "cmd-modal";
    modal.className = "cmd-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Quick jump search");
    modal.innerHTML = `
      <div class="cmd-input-wrap">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--text-muted);flex-shrink:0;" aria-hidden="true">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input id="cmd-input" class="cmd-input" type="text" placeholder="Search Labs, Studio, Store, or SKU..." autocomplete="off" />
        <button type="button" class="icon-close-btn" id="cmd-close" aria-label="Close quick jump">&times;</button>
      </div>
      <div id="cmd-results" class="cmd-results" role="listbox"></div>
      <div class="cmd-footer">
        <span>↑↓ Navigate · Enter Open</span>
        <span>ESC Close</span>
      </div>
    `;
    document.body.appendChild(modal);

    const input = modal.querySelector("#cmd-input");
    const resultsEl = modal.querySelector("#cmd-results");
    const closeBtn = modal.querySelector("#cmd-close");
    let filtered = COMMAND_INDEX.slice();
    let activeIdx = 0;

    function renderResults() {
      if (!filtered.length) {
        resultsEl.innerHTML =
          '<div style="padding:1.5rem;text-align:center;color:var(--text-muted);font-size:0.88rem;">No matching UMBRYL pages or products.</div>';
        return;
      }

      resultsEl.innerHTML = filtered
        .map(
          (item, idx) => `
          <button type="button" class="cmd-item ${idx === activeIdx ? "is-active" : ""}" data-cmd-idx="${idx}" role="option" aria-selected="${idx === activeIdx}">
            <div>
              <div class="cmd-item-title">${item.title}</div>
              <div class="cmd-item-sub">${item.sub}</div>
            </div>
            <span class="cmd-item-tag">${item.tag}</span>
          </button>
        `
        )
        .join("");
    }

    function openPalette() {
      filtered = COMMAND_INDEX.slice();
      activeIdx = 0;
      input.value = "";
      renderResults();
      backdrop.classList.add("is-open");
      modal.classList.add("is-open");
      setTimeout(() => input.focus(), 30);
    }

    function closePalette() {
      modal.classList.remove("is-open");
      backdrop.classList.remove("is-open");
    }

    function navigateTo(item) {
      if (!item) return;
      closePalette();
      window.location.href = resolveDestination(item.division, item.hash);
    }

    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      filtered = q
        ? COMMAND_INDEX.filter((item) =>
            `${item.title} ${item.sub} ${item.tag}`.toLowerCase().includes(q)
          )
        : COMMAND_INDEX.slice();
      activeIdx = 0;
      renderResults();
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (filtered.length) {
          activeIdx = (activeIdx + 1) % filtered.length;
          renderResults();
        }
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (filtered.length) {
          activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
          renderResults();
        }
      } else if (event.key === "Enter") {
        event.preventDefault();
        navigateTo(filtered[activeIdx]);
      }
    });

    resultsEl.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-cmd-idx]");
      if (!btn) return;
      const idx = Number(btn.getAttribute("data-cmd-idx"));
      navigateTo(filtered[idx]);
    });

    closeBtn.addEventListener("click", closePalette);
    backdrop.addEventListener("click", closePalette);

    document.querySelectorAll("[data-open-cmd]").forEach((btn) => {
      btn.addEventListener("click", openPalette);
    });

    document.addEventListener("keydown", (event) => {
      const tag = (event.target && event.target.tagName) || "";
      const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (modal.classList.contains("is-open")) {
          closePalette();
        } else {
          openPalette();
        }
      } else if (event.key === "/" && !isTyping && !modal.classList.contains("is-open")) {
        event.preventDefault();
        openPalette();
      } else if (event.key === "Escape" && modal.classList.contains("is-open")) {
        closePalette();
      }
    });
  }

  /* ---------- Labs & Studio Interactive Dossier Drawer ---------- */

  function initDossierDrawer() {
    const cards = document.querySelectorAll("[data-dossier-card]");
    if (!cards.length) return;

    const backdrop = document.getElementById("dossier-backdrop");
    const drawer = document.getElementById("dossier-drawer");
    if (!backdrop || !drawer) return;

    const codeEl = document.getElementById("dossier-code");
    const titleEl = document.getElementById("dossier-title");
    const summaryEl = document.getElementById("dossier-summary");
    const stageEl = document.getElementById("dossier-stage");
    const pctEl = document.getElementById("dossier-pct");
    const barEl = document.getElementById("dossier-bar");
    const specsEl = document.getElementById("dossier-specs");
    const milestonesEl = document.getElementById("dossier-milestones");
    const formEl = document.getElementById("dossier-form");
    const emailEl = document.getElementById("dossier-email");
    const feedbackEl = document.getElementById("dossier-feedback");
    let currentProgram = "";

    function openDossier(card) {
      const code = card.getAttribute("data-dossier-code") || "";
      const title = card.getAttribute("data-dossier-title") || "";
      const summary = card.getAttribute("data-dossier-summary") || "";
      const stage = card.getAttribute("data-dossier-stage") || "Active Development";
      const progress = Number(card.getAttribute("data-dossier-progress") || 65);
      const rawSpecs = card.getAttribute("data-dossier-specs") || "";
      const rawMilestones = card.getAttribute("data-dossier-milestones") || "";

      currentProgram = `${code} — ${title}`;
      if (codeEl) codeEl.textContent = code;
      if (titleEl) titleEl.textContent = title;
      if (summaryEl) summaryEl.textContent = summary;
      if (stageEl) stageEl.textContent = stage;
      if (pctEl) pctEl.textContent = `${progress}%`;
      if (barEl) {
        barEl.style.width = `${progress}%`;
        barEl.classList.toggle("readiness-fill--ready", progress >= 90);
      }

      if (specsEl) {
        specsEl.innerHTML = rawSpecs
          .split("|")
          .filter(Boolean)
          .map((pair) => {
            const [k, v] = pair.split(":").map((s) => s.trim());
            return `<div><span class="spec-item-label">${k}</span><span class="spec-item-value">${v}</span></div>`;
          })
          .join("");
      }

      if (milestonesEl) {
        milestonesEl.innerHTML = rawMilestones
          .split("|")
          .filter(Boolean)
          .map((entry) => {
            const [label, state] = entry.split(":").map((s) => s.trim());
            const lower = (state || "").toLowerCase();
            const cls =
              lower === "done"
                ? "milestone-state--done"
                : lower === "active"
                ? "milestone-state--active"
                : "";
            return `<div class="milestone-row"><strong>${label}</strong><span class="milestone-state ${cls}">${state}</span></div>`;
          })
          .join("");
      }

      if (feedbackEl) {
        feedbackEl.textContent = "";
        feedbackEl.classList.remove("is-error");
      }
      if (emailEl) emailEl.value = "";

      backdrop.classList.add("is-open");
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
    }

    function closeDossier() {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      backdrop.classList.remove("is-open");
    }

    document.querySelectorAll("[data-open-dossier]").forEach((el) => {
      el.addEventListener("click", () => {
        const card = el.closest("[data-dossier-card]");
        if (card) openDossier(card);
      });
    });

    document.querySelectorAll("[data-close-dossier]").forEach((btn) => {
      btn.addEventListener("click", closeDossier);
    });
    backdrop.addEventListener("click", closeDossier);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && drawer.classList.contains("is-open")) {
        closeDossier();
      }
    });

    if (formEl && emailEl && feedbackEl) {
      formEl.addEventListener("submit", (event) => {
        event.preventDefault();
        const email = emailEl.value.trim();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          feedbackEl.textContent = "Please enter a valid email address.";
          feedbackEl.classList.add("is-error");
          return;
        }
        const subject = encodeURIComponent(`UMBRYL Dossier Updates — ${currentProgram}`);
        const body = encodeURIComponent(`Add ${email} to build updates for ${currentProgram}.`);
        feedbackEl.classList.remove("is-error");
        feedbackEl.innerHTML = `✓ Subscribed to <strong>${currentProgram}</strong>. <a href="mailto:hello@umbryl.com?subject=${subject}&body=${body}" style="text-decoration:underline;color:#fff;">Confirm via email</a>.`;
        emailEl.value = "";
      });
    }
  }

  /* ---------- Store Cart / Reserve Bag, Variants & Thumb-Zone Bar ---------- */

  function initStore() {
    const cartDrawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("overlay-backdrop");
    const specModal = document.getElementById("spec-modal");
    if (!cartDrawer || !backdrop) return;

    const STORAGE_KEY = "umbryl_reserve_bag_v2";
    let bag = [];

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) bag = JSON.parse(saved);
    } catch (_) {
      bag = [];
    }

    const cartCountEls = document.querySelectorAll("[data-cart-count]");
    const cartItemsEl = document.getElementById("cart-items");
    const cartSubtotalEl = document.getElementById("cart-subtotal");
    const mobileBagBar = document.getElementById("mobile-bag-bar");
    const mobileBagSummary = document.getElementById("mobile-bag-summary");
    const reserveBtn = document.getElementById("cart-reserve-btn");
    const copyBtn = document.getElementById("cart-copy-btn");
    const cartFeedbackEl = document.getElementById("cart-feedback");

    function persist() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
      } catch (_) {}
    }

    function formatUSD(amount) {
      return `$${Number(amount).toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })}`;
    }

    function itemKey(sku, variant) {
      return `${sku}::${variant || "Standard"}`;
    }

    function popBadges() {
      cartCountEls.forEach((el) => {
        el.classList.remove("cart-badge-pop");
        void el.offsetWidth;
        el.classList.add("cart-badge-pop");
      });
    }

    function flashButtonConfirmation(btn) {
      if (!btn || btn.dataset.confirming === "1") return;
      const orig = btn.textContent;
      btn.dataset.confirming = "1";
      btn.classList.add("is-confirmed");
      btn.textContent = "✓ Reserved";
      setTimeout(() => {
        btn.classList.remove("is-confirmed");
        btn.textContent = orig;
        delete btn.dataset.confirming;
      }, 1150);
    }

    function renderBag() {
      const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
      const subtotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);

      cartCountEls.forEach((el) => {
        el.textContent = String(totalQty);
      });

      if (cartSubtotalEl) {
        cartSubtotalEl.textContent = formatUSD(subtotal);
      }

      if (mobileBagBar && mobileBagSummary) {
        const hasItems = totalQty > 0;
        mobileBagBar.classList.toggle("has-items", hasItems);
        document.body.classList.toggle("has-mobile-bag", hasItems);
        mobileBagSummary.textContent = `${totalQty} ${totalQty === 1 ? "item" : "items"} · ${formatUSD(subtotal)}`;
      }

      if (!cartItemsEl) return;

      if (!bag.length) {
        cartItemsEl.innerHTML =
          '<p style="color:var(--text-muted);font-size:0.9rem;margin:2rem 0;text-align:center;">Your reserve bag is empty. Add gear from Drop 01 to hold a first-run allocation with $0 charged today.</p>';
        if (reserveBtn) reserveBtn.disabled = true;
        if (copyBtn) copyBtn.disabled = true;
        return;
      }

      if (reserveBtn) reserveBtn.disabled = false;
      if (copyBtn) copyBtn.disabled = false;

      cartItemsEl.innerHTML = bag
        .map((item) => {
          const key = itemKey(item.sku, item.variant);
          return `
          <div class="cart-item">
            <div>
              <div class="cart-item-title">${item.name}</div>
              <div class="cart-item-meta">${item.sku} · ${item.variant} · ${formatUSD(item.price)} each</div>
              <div class="qty-controls">
                <button type="button" class="qty-btn" data-qty-dec="${key}" aria-label="Decrease quantity of ${item.name}">−</button>
                <span class="qty-value">${item.qty}</span>
                <button type="button" class="qty-btn" data-qty-inc="${key}" aria-label="Increase quantity of ${item.name}">+</button>
              </div>
            </div>
            <div style="text-align:right;">
              <div class="mono" style="font-size:0.92rem;color:#fff;">${formatUSD(item.price * item.qty)}</div>
              <button type="button" class="btn btn-ghost btn-sm" style="margin-top:0.5rem;padding:0.25rem 0.65rem;" data-remove-key="${key}">Remove</button>
            </div>
          </div>
        `;
        })
        .join("");
    }

    function addItem(product, selectedVariant, sourceBtn) {
      const variant = selectedVariant || (product.variants && product.variants[0]) || "Standard";
      const key = itemKey(product.sku, variant);
      const existing = bag.find((item) => itemKey(item.sku, item.variant) === key);
      if (existing) {
        existing.qty += 1;
      } else {
        bag.push({
          sku: product.sku,
          name: product.name,
          price: product.price,
          variant,
          qty: 1,
        });
      }
      persist();
      renderBag();
      popBadges();
      if (sourceBtn) flashButtonConfirmation(sourceBtn);
      showToast(`Reserved ${product.name} (${variant})`, "View Bag", openDrawer);
    }

    function openDrawer() {
      closeModal();
      backdrop.classList.add("is-open");
      cartDrawer.classList.add("is-open");
      cartDrawer.setAttribute("aria-hidden", "false");
    }

    function closeDrawer() {
      cartDrawer.classList.remove("is-open");
      cartDrawer.setAttribute("aria-hidden", "true");
      if (!specModal || !specModal.classList.contains("is-open")) {
        backdrop.classList.remove("is-open");
      }
    }

    function openModal(product) {
      if (!specModal) return;
      closeDrawer();
      const titleEl = document.getElementById("modal-product-title");
      const skuEl = document.getElementById("modal-product-sku");
      const descEl = document.getElementById("modal-product-desc");
      const specsEl = document.getElementById("modal-product-specs");
      const priceEl = document.getElementById("modal-product-price");
      const variantSection = document.getElementById("modal-variant-section");
      const variantLabel = document.getElementById("modal-variant-label");
      const variantGroup = document.getElementById("modal-variant-group");
      const addBtn = document.getElementById("modal-add-btn");

      let chosenVariant = (product.variants && product.variants[0]) || "Standard";

      if (titleEl) titleEl.textContent = product.name;
      if (skuEl) skuEl.textContent = `${product.sku} · ${product.category} · ${product.batch}`;
      if (descEl) descEl.textContent = product.summary;
      if (priceEl) priceEl.textContent = formatUSD(product.price);

      if (variantSection && variantGroup && variantLabel) {
        if (product.variants && product.variants.length > 1) {
          variantSection.hidden = false;
          variantLabel.textContent = product.variantLabel || "Select Option";
          variantGroup.innerHTML = product.variants
            .map(
              (opt, idx) =>
                `<button type="button" class="variant-chip ${idx === 0 ? "is-selected" : ""}" data-variant-opt="${opt}" aria-pressed="${idx === 0}">${opt}</button>`
            )
            .join("");

          variantGroup.onclick = (event) => {
            const chip = event.target.closest("[data-variant-opt]");
            if (!chip) return;
            chosenVariant = chip.getAttribute("data-variant-opt") || chosenVariant;
            variantGroup.querySelectorAll(".variant-chip").forEach((c) => {
              const active = c === chip;
              c.classList.toggle("is-selected", active);
              c.setAttribute("aria-pressed", String(active));
            });
          };
        } else {
          variantSection.hidden = true;
        }
      }

      if (specsEl) {
        specsEl.innerHTML = product.specs
          .map(
            (pair) => `
            <div>
              <span class="spec-item-label">${pair[0]}</span>
              <span class="spec-item-value">${pair[1]}</span>
            </div>
          `
          )
          .join("");
      }

      if (addBtn) {
        addBtn.onclick = () => {
          closeModal();
          addItem(product, chosenVariant, null);
        };
      }

      backdrop.classList.add("is-open");
      specModal.classList.add("is-open");
      specModal.setAttribute("aria-hidden", "false");
    }

    function closeModal() {
      if (!specModal) return;
      specModal.classList.remove("is-open");
      specModal.setAttribute("aria-hidden", "true");
      if (!cartDrawer.classList.contains("is-open")) {
        backdrop.classList.remove("is-open");
      }
    }

    function readProductFromEl(el) {
      const card = el.closest("[data-product-card]");
      if (!card) return null;
      const rawSpecs = card.getAttribute("data-specs") || "";
      const specs = rawSpecs
        .split("|")
        .filter(Boolean)
        .map((entry) => entry.split(":").map((s) => s.trim()));
      const variants = (card.getAttribute("data-variants") || "Standard")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      return {
        sku: card.getAttribute("data-sku") || "UMB-000",
        name: card.getAttribute("data-name") || "UMBRYL Item",
        category: card.getAttribute("data-category-label") || "Gear",
        batch: card.getAttribute("data-batch") || "Batch 001",
        price: Number(card.getAttribute("data-price") || 0),
        summary: card.getAttribute("data-summary") || "",
        variantLabel: card.getAttribute("data-variant-label") || "Option",
        variants,
        specs,
      };
    }

    document.querySelectorAll("[data-open-cart]").forEach((btn) => {
      btn.addEventListener("click", openDrawer);
    });

    document.querySelectorAll("[data-close-cart]").forEach((btn) => {
      btn.addEventListener("click", closeDrawer);
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", closeModal);
    });

    backdrop.addEventListener("click", () => {
      closeDrawer();
      closeModal();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeDrawer();
        closeModal();
      }
    });

    document.querySelectorAll("[data-add-to-bag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const product = readProductFromEl(btn);
        if (!product) return;
        if (product.variants.length > 1 && btn.hasAttribute("data-choose-variant")) {
          openModal(product);
        } else {
          addItem(product, product.variants[0], btn);
        }
      });
    });

    document.querySelectorAll("[data-quick-view]").forEach((el) => {
      el.addEventListener("click", () => {
        const product = readProductFromEl(el);
        if (product) openModal(product);
      });
    });

    if (cartItemsEl) {
      cartItemsEl.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;

        const incKey = target.getAttribute("data-qty-inc");
        const decKey = target.getAttribute("data-qty-dec");
        const remKey = target.getAttribute("data-remove-key");

        if (incKey) {
          const item = bag.find((i) => itemKey(i.sku, i.variant) === incKey);
          if (item) item.qty += 1;
        } else if (decKey) {
          const item = bag.find((i) => itemKey(i.sku, i.variant) === decKey);
          if (item) {
            item.qty -= 1;
            if (item.qty <= 0) bag = bag.filter((i) => itemKey(i.sku, i.variant) !== decKey);
          }
        } else if (remKey) {
          bag = bag.filter((i) => itemKey(i.sku, i.variant) !== remKey);
        } else {
          return;
        }

        persist();
        renderBag();
      });
    }

    function buildReservationText() {
      const subtotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
      const lines = bag.map(
        (item) =>
          `- ${item.qty}x ${item.name} [${item.variant}] (${item.sku}) — ${formatUSD(
            item.price * item.qty
          )}`
      );
      return `UMBRYL Store First-Run Reservation Request:\n\n${lines.join(
        "\n"
      )}\n\nEstimated Total: ${formatUSD(subtotal)} ($0 due today)\n\nPlease notify me when checkout opens for this allocation.`;
    }

    if (reserveBtn) {
      reserveBtn.addEventListener("click", () => {
        if (!bag.length) return;
        const subject = encodeURIComponent("UMBRYL Store — First-Run Reservation");
        const body = encodeURIComponent(buildReservationText());
        window.location.href = `mailto:hello@umbryl.com?subject=${subject}&body=${body}`;
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        if (!bag.length || !cartFeedbackEl) return;
        try {
          await navigator.clipboard.writeText(buildReservationText());
          cartFeedbackEl.textContent = "✓ Reservation summary copied to clipboard.";
        } catch (_) {
          cartFeedbackEl.textContent = "Use Email Reservation to submit your bag.";
        }
      });
    }

    renderBag();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initSubdomainLinks();
    initYear();
    initSurfaceSheen();
    initMobileNav();
    initReveal();
    initFilterableLists();
    initAccessForms();
    initCommandPalette();
    initDossierDrawer();
    initStore();
  });
})();
