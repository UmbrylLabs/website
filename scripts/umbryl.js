/**
 * UMBRYL Ecosystem Interactive Runtime
 * Handles subdomain-aware navigation, mobile drawer, scroll reveals,
 * division/catalog filters, early-access forms, and Store reserve bag.
 */

(function () {
  "use strict";

  /**
   * Set PREFER_SUBDOMAINS to true once labs.umbryl.com, studio.umbryl.com,
   * and store.umbryl.com have been attached as Custom Domains in Cloudflare Pages.
   * Note: Visitors arriving directly on any *.umbryl.com subdomain automatically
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

  function initSubdomainLinks() {
    const host = window.location.hostname.toLowerCase();
    const isMainDomain = host === "umbryl.com" || host === "www.umbryl.com";
    const useSubdomains = DIVISION_HOSTS.has(host) || (isMainDomain && PREFER_SUBDOMAINS);
    const map = useSubdomains ? SUBDOMAIN_URLS : PATH_URLS;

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
      if (window.innerWidth > 760 && mobileNav.classList.contains("is-open")) {
        setOpen(false);
      }
    });
  }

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
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );

    nodes.forEach((node) => observer.observe(node));
  }

  function initFilterableLists() {
    document.querySelectorAll("[data-filter-root]").forEach((root) => {
      const tabs = root.querySelectorAll("[data-filter]");
      const items = root.querySelectorAll("[data-category]");
      const searchInput = root.querySelector("[data-filter-search]");
      const emptyState = root.querySelector("[data-empty-state]");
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

      if (searchInput) {
        searchInput.addEventListener("input", applyFilters);
      }
    });
  }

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
        feedback.innerHTML = `Registered locally for <strong>${scope}</strong>. <a href="mailto:hello@umbryl.com?subject=${subject}&body=${body}" style="text-decoration:underline;color:#ffffff;">Send confirmation email</a> to complete dispatch.`;
        form.reset();
      });
    });
  }

  /* ---------- Store Cart / Reserve Bag & Spec Modal ---------- */

  function initStore() {
    const cartDrawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("overlay-backdrop");
    const specModal = document.getElementById("spec-modal");
    if (!cartDrawer || !backdrop) return;

    const STORAGE_KEY = "umbryl_reserve_bag_v1";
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

    function renderBag() {
      const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
      const subtotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);

      cartCountEls.forEach((el) => {
        el.textContent = String(totalQty);
      });

      if (cartSubtotalEl) {
        cartSubtotalEl.textContent = formatUSD(subtotal);
      }

      if (!cartItemsEl) return;

      if (!bag.length) {
        cartItemsEl.innerHTML =
          '<p style="color:var(--text-muted);font-size:0.9rem;margin:2rem 0;text-align:center;">Your reserve bag is empty. Add gear from the catalog to hold a first-run allocation.</p>';
        if (reserveBtn) reserveBtn.disabled = true;
        if (copyBtn) copyBtn.disabled = true;
        return;
      }

      if (reserveBtn) reserveBtn.disabled = false;
      if (copyBtn) copyBtn.disabled = false;

      cartItemsEl.innerHTML = bag
        .map(
          (item) => `
          <div class="cart-item">
            <div>
              <div class="cart-item-title">${item.name}</div>
              <div class="cart-item-meta">${item.sku} · ${formatUSD(item.price)} each</div>
              <div class="qty-controls">
                <button type="button" class="qty-btn" data-qty-dec="${item.sku}" aria-label="Decrease quantity of ${item.name}">−</button>
                <span class="qty-value">${item.qty}</span>
                <button type="button" class="qty-btn" data-qty-inc="${item.sku}" aria-label="Increase quantity of ${item.name}">+</button>
              </div>
            </div>
            <div style="text-align:right;">
              <div class="mono" style="font-size:0.9rem;color:#fff;">${formatUSD(item.price * item.qty)}</div>
              <button type="button" class="btn btn-ghost btn-sm" style="margin-top:0.5rem;padding:0.25rem 0.6rem;" data-remove-sku="${item.sku}">Remove</button>
            </div>
          </div>
        `
        )
        .join("");
    }

    function addItem(product) {
      const existing = bag.find((item) => item.sku === product.sku);
      if (existing) {
        existing.qty += 1;
      } else {
        bag.push({ ...product, qty: 1 });
      }
      persist();
      renderBag();
      openDrawer();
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
      const addBtn = document.getElementById("modal-add-btn");

      if (titleEl) titleEl.textContent = product.name;
      if (skuEl) skuEl.textContent = `${product.sku} · ${product.category}`;
      if (descEl) descEl.textContent = product.summary;
      if (priceEl) priceEl.textContent = formatUSD(product.price);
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
          addItem(product);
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

      return {
        sku: card.getAttribute("data-sku") || "UMB-000",
        name: card.getAttribute("data-name") || "UMBRYL Item",
        category: card.getAttribute("data-category-label") || "Gear",
        price: Number(card.getAttribute("data-price") || 0),
        summary: card.getAttribute("data-summary") || "",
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
        if (product) addItem(product);
      });
    });

    document.querySelectorAll("[data-quick-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const product = readProductFromEl(btn);
        if (product) openModal(product);
      });
    });

    if (cartItemsEl) {
      cartItemsEl.addEventListener("click", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;

        const incSku = target.getAttribute("data-qty-inc");
        const decSku = target.getAttribute("data-qty-dec");
        const remSku = target.getAttribute("data-remove-sku");

        if (incSku) {
          const item = bag.find((i) => i.sku === incSku);
          if (item) item.qty += 1;
        } else if (decSku) {
          const item = bag.find((i) => i.sku === decSku);
          if (item) {
            item.qty -= 1;
            if (item.qty <= 0) bag = bag.filter((i) => i.sku !== decSku);
          }
        } else if (remSku) {
          bag = bag.filter((i) => i.sku !== remSku);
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
        (item) => `- ${item.qty}x ${item.name} (${item.sku}) — ${formatUSD(item.price * item.qty)}`
      );
      return `UMBRYL Store First-Run Reservation Request:\n\n${lines.join(
        "\n"
      )}\n\nEstimated Total: ${formatUSD(subtotal)}\n\nPlease notify me when checkout opens for this allocation.`;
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
          cartFeedbackEl.textContent = "Reservation summary copied to clipboard.";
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
    initMobileNav();
    initReveal();
    initFilterableLists();
    initAccessForms();
    initStore();
  });
})();
