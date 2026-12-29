(() => {
  "use strict";

  const config = window.STORE_CONFIG;
  if (!config) return;

  const STORAGE_KEY = "atra_bag_v1";
  const ZONE_KEY = "atra_delivery_zone_v1";
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHoverPointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  let activeFilter = "All";
  let activeProduct = null;
  let activeSizeIndex = 0;
  let activeRitualIndex = 0;
  let selectedCardSizes = {};
  let bag = loadBag();
  let savedZone = loadZone();
  let toastTimer = null;

  const fmtPrice = (amount) =>
    `${config.currency}${Number(amount).toLocaleString("en-US")}`;

  function loadBag() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveBag() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
    } catch {
      // ignore storage quota errors on private mobile browsers
    }
  }

  function loadZone() {
    try {
      const zone = localStorage.getItem(ZONE_KEY);
      return zone === "outside" ? "outside" : "dhaka";
    } catch {
      return "dhaka";
    }
  }

  function saveZone(zone) {
    try {
      localStorage.setItem(ZONE_KEY, zone);
    } catch {
      // ignore
    }
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  // Feature-detect discrete display transitions (Firefox bug 1882408 safe)
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay();
  }

  async function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute("data-closing", "");
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 450)),
        ]);
      }
      if (!dialog.hasAttribute("data-closing")) return;
      dialog.removeAttribute("data-closing");
    }
    dialog.close();
  }

  // Light-dismiss fallback for browsers without native <dialog closedby="any">
  function wireDialogLightDismiss() {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener("pointerup", (e) => {
        if (pressedOutside && outside(e, dialog)) closeTopLayer(dialog);
      });
    });
  }

  // Sync aria-invalid & aria-describedby with :user-invalid
  function wireAccessibleValidation(form) {
    if (!form) return { validateAll: () => true };

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
      else el.removeAttribute("aria-describedby");
    };

    const announcer = document.createElement("div");
    announcer.setAttribute("aria-live", "polite");
    announcer.classList.add("visually-hidden");
    document.body.append(announcer);
    let announceTimer;
    let announcedField;

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      copy
        .querySelectorAll('[role="img"][aria-label]')
        .forEach((n) => n.replaceWith(`${n.getAttribute("aria-label")}: `));
      return copy.textContent.replace(/\s+/g, " ").trim();
    };

    const announceError = (el) => {
      const error = document.getElementById(el.dataset.error);
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
      clearTimeout(announceTimer);
      announcer.textContent = "";
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 300);
    };

    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const syncAria = (el, announce = false, forceInvalid = false) => {
      if (!el.matches?.("input, select, textarea")) return;
      let invalid = false;
      if (supportsUserInvalid) {
        invalid = forceInvalid ? !el.validity.valid : el.matches(":user-invalid");
      } else {
        const st = dirtyState.get(el);
        invalid = (forceInvalid || st?.hasBlurred) && !el.validity.valid;
        el.classList.toggle("user-invalid-fallback", invalid);
        el.classList.toggle("user-valid-fallback", !invalid && !!st?.hasInteracted);
      }

      if (invalid) {
        if (forceInvalid) {
          el.classList.add("user-invalid-fallback");
        }
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute("aria-invalid", "true");
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
        el.classList.remove("user-invalid-fallback");
        el.setAttribute("aria-invalid", "false");
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = "";
        }
      }
    };

    const validateAll = () => {
      const fields = [...form.querySelectorAll("input, select, textarea")];
      let firstInvalid = null;
      fields.forEach((el) => {
        if (!el.validity.valid) {
          dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
          syncAria(el, !firstInvalid, true);
          if (!firstInvalid) firstInvalid = el;
        } else {
          syncAria(el, false, false);
        }
      });
      if (firstInvalid) {
        firstInvalid.focus();
        return false;
      }
      return true;
    };

    form.querySelectorAll("input, select, textarea").forEach((el) => syncAria(el));

    form.addEventListener(
      "blur",
      (e) => {
        const st = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
        st.hasBlurred = true;
        dirtyState.set(e.target, st);
        syncAria(e.target, true);
      },
      true
    );

    form.addEventListener("input", (e) => {
      const st = dirtyState.get(e.target) || { hasInteracted: false, hasBlurred: false };
      st.hasInteracted = true;
      dirtyState.set(e.target, st);
      if (e.target.hasAttribute("aria-invalid")) syncAria(e.target);
    });

    form.addEventListener(
      "reset",
      () => {
        setTimeout(() => {
          [...form.elements].forEach((el) => {
            dirtyState.delete(el);
            el.classList.remove("user-invalid-fallback", "user-valid-fallback");
            syncAria(el);
          });
        });
      },
      true
    );

    return { validateAll };
  }

  /* ==========================================================================
     Word-by-word scroll-lit manifesto preparation
     ========================================================================== */
  let litWords = [];
  function prepareScrollLitText() {
    const el = document.getElementById("manifesto-statement");
    if (!el || prefersReducedMotion) return;
    const raw = el.textContent.trim().replace(/\s+/g, " ");
    const words = raw.split(" ");
    el.textContent = "";
    const frag = document.createDocumentFragment();
    litWords = words.map((word, idx) => {
      const span = document.createElement("span");
      span.className = "lit-word";
      span.textContent = word;
      frag.append(span);
      if (idx < words.length - 1) frag.append(document.createTextNode(" "));
      return span;
    });
    el.append(frag);
  }

  /* ==========================================================================
     Catalog rendering with on-card size switcher & WebP <picture>
     ========================================================================== */
  let cardNodes = [];
  function renderCatalog() {
    const grid = document.getElementById("product-grid");
    grid.textContent = "";
    grid.classList.toggle("is-filtered", activeFilter !== "All");

    const items =
      activeFilter === "All"
        ? config.products
        : config.products.filter((p) => p.category === activeFilter);

    cardNodes = [];
    items.forEach((product) => {
      const activeIdx = selectedCardSizes[product.id] ?? 0;
      const currentSize = product.sizes[activeIdx] || product.sizes[0];

      const card = document.createElement("article");
      card.className = "product-card";
      card.dataset.accent = product.accent || "brass";
      card.dataset.reveal = "";

      const mediaBtn = document.createElement("button");
      mediaBtn.type = "button";
      mediaBtn.className = "product-media-btn";
      mediaBtn.setAttribute("aria-label", `View notes and details for ${product.name}`);
      mediaBtn.addEventListener("click", () => openQuickView(product.id));

      const pic = document.createElement("picture");
      if (product.imageWebp) {
        const srcWebp = document.createElement("source");
        srcWebp.srcset = product.imageWebp;
        srcWebp.type = "image/webp";
        pic.append(srcWebp);
      }
      const img = document.createElement("img");
      img.src = product.image;
      img.alt = product.imageAlt;
      img.width = 864;
      img.height = 1152;
      img.loading = "lazy";
      img.decoding = "async";
      pic.append(img);
      mediaBtn.append(pic);

      const rule = document.createElement("span");
      rule.className = "product-rule";
      rule.setAttribute("aria-hidden", "true");

      const meta = document.createElement("div");
      meta.className = "product-meta";
      const code = document.createElement("p");
      code.className = "product-code";
      code.textContent = `${product.code} · ${product.concentration}`;
      const price = document.createElement("p");
      price.className = "product-price";
      price.textContent = fmtPrice(currentSize.price);
      meta.append(code, price);

      const info = document.createElement("div");
      info.className = "product-info";
      const titleRow = document.createElement("div");
      titleRow.className = "product-title-row";
      const title = document.createElement("h3");
      title.className = "product-title";
      title.textContent = product.name;
      const mood = document.createElement("span");
      mood.className = "product-mood";
      mood.textContent = product.mood || product.longevity;
      titleRow.append(title, mood);

      const short = document.createElement("p");
      short.className = "product-short";
      short.textContent = product.shortLine;
      info.append(titleRow, short);

      const actions = document.createElement("div");
      actions.className = "product-actions";
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn-card-add";
      addBtn.textContent = `+ Add ${currentSize.label}`;
      addBtn.addEventListener("click", () => {
        const chosenIdx = selectedCardSizes[product.id] ?? 0;
        addToBag(product.id, chosenIdx);
      });

      const viewBtn = document.createElement("button");
      viewBtn.type = "button";
      viewBtn.className = "btn-card-view";
      viewBtn.textContent = "Notes";
      viewBtn.addEventListener("click", () => openQuickView(product.id));
      actions.append(addBtn, viewBtn);

      card.append(mediaBtn, rule, meta, info);

      if (product.sizes.length > 1) {
        const sizesWrap = document.createElement("div");
        sizesWrap.className = "product-sizes";
        sizesWrap.setAttribute("role", "group");
        sizesWrap.setAttribute("aria-label", `Select size for ${product.name}`);

        product.sizes.forEach((s, idx) => {
          const sBtn = document.createElement("button");
          sBtn.type = "button";
          sBtn.className = `card-size-btn${idx === activeIdx ? " is-selected" : ""}`;
          sBtn.setAttribute("aria-pressed", String(idx === activeIdx));
          sBtn.textContent = s.label;
          sBtn.addEventListener("click", () => {
            selectedCardSizes[product.id] = idx;
            price.textContent = fmtPrice(s.price);
            addBtn.textContent = `+ Add ${s.label}`;
            sizesWrap.querySelectorAll(".card-size-btn").forEach((b, bi) => {
              const sel = bi === idx;
              b.classList.toggle("is-selected", sel);
              b.setAttribute("aria-pressed", String(sel));
            });
          });
          sizesWrap.append(sBtn);
        });
        card.append(sizesWrap);
      }

      card.append(actions);
      grid.append(card);
      cardNodes.push(card);
    });

    if (motionController) {
      motionController.refreshCatalog(cardNodes);
    }
  }

  /* ==========================================================================
     Interactive Scent Layering Ritual Panel
     ========================================================================== */
  function renderRituals() {
    const rituals = config.layeringRituals || [];
    const tabsEl = document.getElementById("ritual-tabs");
    if (!tabsEl || !rituals.length) return;

    tabsEl.textContent = "";
    rituals.forEach((r, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `ritual-tab${idx === activeRitualIndex ? " is-active" : ""}`;
      btn.setAttribute("aria-pressed", String(idx === activeRitualIndex));
      btn.textContent = r.label;
      btn.addEventListener("click", () => {
        activeRitualIndex = idx;
        renderRituals();
      });
      tabsEl.append(btn);
    });

    const current = rituals[activeRitualIndex];
    document.getElementById("ritual-weather").textContent = current.weather;
    document.getElementById("ritual-steps").textContent = current.steps;
    document.getElementById("ritual-longevity").textContent = current.longevity;

    let pairTotal = 0;
    current.items.forEach((ref) => {
      const prod = config.products.find((p) => p.id === ref.productId);
      const size = prod?.sizes[ref.sizeIndex] || prod?.sizes[0];
      if (size) pairTotal += size.price;
    });

    const addPairBtn = document.getElementById("ritual-add-pair-btn");
    addPairBtn.textContent = `Add Pairing — ${fmtPrice(pairTotal)}`;
  }

  function renderFaqs() {
    const list = document.getElementById("faq-list");
    list.textContent = "";
    config.faqs.forEach((item, idx) => {
      const details = document.createElement("details");
      if (idx === 0) details.open = true;
      const summary = document.createElement("summary");
      summary.textContent = item.q;
      const p = document.createElement("p");
      p.className = "faq-answer";
      p.textContent = item.a;
      details.append(summary, p);
      list.append(details);
    });
  }

  function openQuickView(productId) {
    const product = config.products.find((p) => p.id === productId);
    if (!product) return;

    activeProduct = product;
    activeSizeIndex = selectedCardSizes[product.id] ?? 0;

    const webpSource = document.getElementById("qv-img-webp");
    if (webpSource) {
      if (product.imageWebp) {
        webpSource.srcset = product.imageWebp;
        webpSource.type = "image/webp";
      } else {
        webpSource.removeAttribute("srcset");
        webpSource.removeAttribute("type");
      }
    }
    const qvImg = document.getElementById("qv-img");
    qvImg.src = product.image;
    qvImg.alt = product.imageAlt;

    document.getElementById("qv-code").textContent = `${product.code} · ${product.category}`;
    document.getElementById("qv-title").textContent = product.name;
    document.getElementById("qv-desc").textContent = product.description;
    document.getElementById("qv-strength").textContent = product.concentration;
    document.getElementById("qv-longevity").textContent = product.longevity;
    document.getElementById("qv-bestfor").textContent = product.bestFor;
    document.getElementById("qv-note-top").textContent = product.notes.top;
    document.getElementById("qv-note-heart").textContent = product.notes.heart;
    document.getElementById("qv-note-base").textContent = product.notes.base;

    renderQuickViewSizes();
    document.getElementById("product-dialog").showModal();
  }

  function renderQuickViewSizes() {
    if (!activeProduct) return;
    const container = document.getElementById("qv-sizes");
    container.textContent = "";

    activeProduct.sizes.forEach((s, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `size-pill${idx === activeSizeIndex ? " is-selected" : ""}`;
      btn.setAttribute("aria-pressed", String(idx === activeSizeIndex));
      btn.textContent = `${s.label} — ${fmtPrice(s.price)}`;
      btn.addEventListener("click", () => {
        activeSizeIndex = idx;
        renderQuickViewSizes();
      });
      container.append(btn);
    });

    const selected = activeProduct.sizes[activeSizeIndex];
    document.getElementById("qv-price").textContent = fmtPrice(selected.price);
    document.getElementById("qv-add-btn").textContent =
      `Add to Bag — ${fmtPrice(selected.price)}`;
  }

  function addToBag(productId, sizeIndex = 0, silent = false) {
    const product = config.products.find((p) => p.id === productId);
    if (!product) return;
    const size = product.sizes[sizeIndex] || product.sizes[0];
    const key = `${product.id}__${size.label}`;

    const existing = bag.find((item) => item.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      bag.push({
        key,
        productId: product.id,
        name: product.name,
        sizeLabel: size.label,
        price: size.price,
        image: product.image,
        qty: 1,
      });
    }

    saveBag();
    renderBag();
    if (!silent) showToast(`Added ${product.name} (${size.label}) to bag`);
  }

  function getSelectedZone() {
    const checked = document.querySelector('input[name="deliveryZone"]:checked');
    return checked ? checked.value : savedZone;
  }

  function getDhakaEtaMessage(zone) {
    if (zone === "outside") {
      return "Outside Dhaka courier: arrives in 2–4 working days.";
    }
    // Convert current UTC time to Bangladesh Standard Time (UTC+6)
    const nowUtcMs = Date.now();
    const bdDate = new Date(nowUtcMs + 6 * 60 * 60 * 1000);
    const bdHour = bdDate.getUTCHours();
    if (bdHour < 16) {
      return "Inside Dhaka: order before 4 PM BST for tomorrow's dispatch window.";
    }
    return "Inside Dhaka: dispatches tomorrow morning (24–48h delivery).";
  }

  function calculateTotals() {
    const subtotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
    const zone = getSelectedZone();
    const baseFee = config.deliveryFees[zone]?.fee ?? 70;
    const isFree = subtotal >= config.freeDeliveryThreshold && subtotal > 0;
    const delivery = isFree ? 0 : baseFee;
    const total = subtotal + delivery;
    return { subtotal, delivery, total, isFree, zone };
  }

  function renderBag() {
    const itemCount = bag.reduce((sum, item) => sum + item.qty, 0);
    document.getElementById("bag-count").textContent = String(itemCount);

    const mobileBar = document.getElementById("mobile-bag-bar");
    const emptyEl = document.getElementById("bag-empty");
    const filledEl = document.getElementById("bag-filled");
    const listEl = document.getElementById("bag-list");
    const creditBanner = document.getElementById("credit-banner");

    const { subtotal, delivery, total, isFree, zone } = calculateTotals();

    document.getElementById("mobile-bag-items").textContent =
      `${itemCount} ${itemCount === 1 ? "item" : "items"}`;
    document.getElementById("mobile-bag-total").textContent = fmtPrice(total);
    mobileBar.hidden = itemCount === 0;

    if (itemCount === 0) {
      emptyEl.hidden = false;
      filledEl.hidden = true;
      return;
    }

    emptyEl.hidden = true;
    filledEl.hidden = false;
    listEl.textContent = "";

    bag.forEach((item) => {
      const li = document.createElement("li");
      li.className = "bag-item";

      const img = document.createElement("img");
      img.src = item.image;
      img.alt = item.name;
      img.width = 68;
      img.height = 90;

      const body = document.createElement("div");
      const top = document.createElement("div");
      top.className = "bag-item-top";
      const title = document.createElement("p");
      title.className = "bag-item-title";
      title.textContent = item.name;
      const lineTotal = document.createElement("span");
      lineTotal.className = "bag-item-price";
      lineTotal.textContent = fmtPrice(item.price * item.qty);
      top.append(title, lineTotal);

      const size = document.createElement("p");
      size.className = "bag-item-size";
      size.textContent = `${item.sizeLabel} · ${fmtPrice(item.price)} each`;

      const controls = document.createElement("div");
      controls.className = "bag-item-controls";

      const qtyBox = document.createElement("div");
      qtyBox.className = "qty-box";
      const minus = document.createElement("button");
      minus.type = "button";
      minus.setAttribute("aria-label", `Decrease quantity of ${item.name}`);
      minus.textContent = "−";
      minus.addEventListener("click", () => updateQty(item.key, -1));
      const qtyText = document.createElement("span");
      qtyText.textContent = String(item.qty);
      const plus = document.createElement("button");
      plus.type = "button";
      plus.setAttribute("aria-label", `Increase quantity of ${item.name}`);
      plus.textContent = "+";
      plus.addEventListener("click", () => updateQty(item.key, 1));
      qtyBox.append(minus, qtyText, plus);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-btn";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => removeItem(item.key));

      controls.append(qtyBox, remove);
      body.append(top, size, controls);
      li.append(img, body);
      listEl.append(li);
    });

    const hasDiscovery = bag.some((i) => i.productId === "discovery-set");
    creditBanner.textContent = "";
    if (hasDiscovery) {
      creditBanner.hidden = false;
      creditBanner.textContent =
        "Your Discovery Coffret includes a ৳300 credit toward any 50 ml bottle on your next order.";
    } else if (subtotal < config.freeDeliveryThreshold) {
      creditBanner.hidden = false;
      creditBanner.textContent = "First time trying ATRA? ";
      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.textContent = "Add Discovery Box (৳950)";
      upBtn.addEventListener("click", () => addToBag("discovery-set", 0));
      creditBanner.append(upBtn);
    } else {
      creditBanner.hidden = true;
    }

    document.getElementById("fee-dhaka").textContent = fmtPrice(config.deliveryFees.dhaka.fee);
    document.getElementById("fee-outside").textContent = fmtPrice(config.deliveryFees.outside.fee);
    document.getElementById("bag-subtotal").textContent = fmtPrice(subtotal);
    document.getElementById("bag-delivery").textContent = isFree ? "FREE" : fmtPrice(delivery);
    document.getElementById("bag-total").textContent = fmtPrice(total);
    document.getElementById("eta-note").textContent = getDhakaEtaMessage(zone);

    const remaining = config.freeDeliveryThreshold - subtotal;
    document.getElementById("shipping-note").textContent = isFree
      ? "Free nationwide Cash on Delivery unlocked."
      : `Add ${fmtPrice(remaining)} more for free nationwide delivery.`;
  }

  function updateQty(key, delta) {
    const item = bag.find((i) => i.key === key);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      bag = bag.filter((i) => i.key !== key);
    }
    saveBag();
    renderBag();
  }

  function removeItem(key) {
    bag = bag.filter((i) => i.key !== key);
    saveBag();
    renderBag();
  }

  function buildOrderMessage() {
    const name = document.getElementById("cust-name").value.trim();
    const phone = document.getElementById("cust-phone").value.trim();
    const address = document.getElementById("cust-address").value.trim();
    const note = document.getElementById("cust-note").value.trim();
    const { subtotal, delivery, total, isFree, zone } = calculateTotals();

    const lines = [
      `New Order — ${config.brand.name}`,
      "------------------------",
      ...bag.map(
        (i, idx) =>
          `${idx + 1}. ${i.name} (${i.sizeLabel}) × ${i.qty} = ${fmtPrice(i.price * i.qty)}`
      ),
      "------------------------",
      `Subtotal: ${fmtPrice(subtotal)}`,
      `Delivery (${config.deliveryFees[zone].label}): ${isFree ? "FREE" : fmtPrice(delivery)}`,
      `Total (COD): ${fmtPrice(total)}`,
      "",
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Address: ${address}`,
    ];
    if (note) lines.push(`Note: ${note}`);
    return lines.join("\n");
  }

  function openBag() {
    renderBag();
    document.getElementById("bag-dialog").showModal();
  }

  /* ==========================================================================
     120Hz Bidirectional GPU Motion Engine
     Single rAF loop + dt-normalized spring math + consolidated IntersectionObserver
     Strictly animates transform & opacity only — zero layout reflows on scroll
     ========================================================================== */
  let motionController = null;
  function initMotionEngine() {
    const header = document.getElementById("site-header");
    const curtain = document.getElementById("intro-curtain");
    const progressEl = document.getElementById("scroll-progress");
    const heroStage = document.getElementById("hero-stage");
    const heroContent = document.getElementById("hero-content");
    const heroEl = document.getElementById("hero");
    const manifestoEl = document.getElementById("manifesto");
    const velocityTrack = document.getElementById("velocity-track");
    const footerWordmark = document.getElementById("footer-wordmark");
    const footerEl = document.getElementById("site-footer");
    const frameTargets = [...document.querySelectorAll('[data-motion="frame"]')];

    if (curtain) {
      if (prefersReducedMotion) {
        curtain.classList.add("is-done");
      } else {
        curtain.addEventListener("animationend", (e) => {
          if (e.target === curtain) curtain.classList.add("is-done");
        });
        // Hard safety cleanup in case browser throttles background animationend
        setTimeout(() => curtain.classList.add("is-done"), 1500);
      }
    }

    const supportsScrollTimeline = CSS.supports("animation-timeline", "scroll()");
    const updateHeaderState = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 40);
    };
    updateHeaderState();

    if (prefersReducedMotion) {
      window.addEventListener("scroll", updateHeaderState, { passive: true });
      return {
        refreshCatalog: () => {},
      };
    }

    document.documentElement.classList.add("js-motion");

    // Track visibility of heavy scroll-scrubbed blocks with ONE observer
    const visibleSet = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            visibleSet.add(el);
            if (el.hasAttribute("data-reveal")) {
              el.classList.add("is-inview");
            }
          } else {
            visibleSet.delete(el);
            // Bidirectional reset when scrolled well below/away from viewport
            if (el.hasAttribute("data-reveal") && entry.boundingClientRect.top > window.innerHeight * 0.9) {
              el.classList.remove("is-inview");
            }
          }
        });
        requestTick();
      },
      { rootMargin: "120px 0px 80px 0px", threshold: [0, 0.05] }
    );

    const observeAll = () => {
      document.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));
      if (heroEl) observer.observe(heroEl);
      if (manifestoEl) observer.observe(manifestoEl);
      if (velocityTrack) observer.observe(velocityTrack);
      if (footerEl) observer.observe(footerEl);
      frameTargets.forEach((f) => observer.observe(f));
    };
    observeAll();

    // Spring-damped state (dt-normalized)
    let targetScrollY = window.scrollY;
    let smoothScrollY = window.scrollY;
    let smoothVelocity = 0;
    let pointerX = 0;
    let pointerY = 0;
    let smoothPX = 0;
    let smoothPY = 0;
    let rafId = null;
    let lastTime = performance.now();

    const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);

    function step(now) {
      rafId = null;
      const dt = clamp((now - lastTime) / 1000, 0.001, 0.05);
      lastTime = now;

      const lerpFactor = 1 - Math.exp(-10.5 * dt);
      const velDecay = 1 - Math.exp(-7.5 * dt);
      const prevSmoothY = smoothScrollY;

      smoothScrollY += (targetScrollY - smoothScrollY) * lerpFactor;
      const instVelocity = (smoothScrollY - prevSmoothY) / dt;
      smoothVelocity += (clamp(instVelocity / 1600, -1, 1) - smoothVelocity) * velDecay;

      smoothPX += (pointerX - smoothPX) * (1 - Math.exp(-6.5 * dt));
      smoothPY += (pointerY - smoothPY) * (1 - Math.exp(-6.5 * dt));

      const vh = window.innerHeight || 800;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

      // 1. Hairline progress fallback when CSS Scroll-Timeline is unavailable
      if (!supportsScrollTimeline && progressEl) {
        progressEl.style.transform = `scaleX(${clamp(smoothScrollY / maxScroll, 0, 1)})`;
      }

      // 2. Hero 3D depth parallax + subtle desktop pointer tilt
      if (heroEl && heroStage && heroContent && smoothScrollY < vh * 1.25) {
        const hp = clamp(smoothScrollY / vh, 0, 1.2);
        const tiltY = canHoverPointer ? smoothPX * 2.4 : 0;
        const tiltX = canHoverPointer ? -smoothPY * 1.8 : 0;
        const imgY = hp * 78;
        const imgScale = 1.03 + hp * 0.07;
        heroStage.style.transform =
          `perspective(1200px) translate3d(${(smoothPX * -10).toFixed(2)}px, ${imgY.toFixed(2)}px, 0) ` +
          `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale(${imgScale.toFixed(4)})`;

        const textY = hp * -46;
        const textOpacity = clamp(1 - hp * 1.32, 0, 1);
        heroContent.style.transform = `translate3d(0, ${textY.toFixed(2)}px, 0)`;
        heroContent.style.opacity = textOpacity.toFixed(3);
      }

      // 3. Word-by-word scroll-lit Manifesto (bidirectional)
      if (manifestoEl && litWords.length && visibleSet.has(manifestoEl)) {
        const rect = manifestoEl.getBoundingClientRect();
        const progress = clamp((vh * 0.86 - rect.top) / (vh * 0.68), 0, 1);
        const count = litWords.length;
        for (let i = 0; i < count; i++) {
          const wordStart = (i / count) * 0.82;
          const wordEnd = wordStart + 0.22;
          const wp = clamp((progress - wordStart) / (wordEnd - wordStart), 0, 1);
          litWords[i].style.opacity = (0.18 + wp * 0.82).toFixed(3);
        }
      }

      // 4. Editorial photo frames (bidirectional internal parallax + subtle velocity skew)
      const skewY = smoothVelocity * 1.6;
      frameTargets.forEach((frame) => {
        if (!visibleSet.has(frame)) return;
        const img = frame.querySelector("img");
        if (!img) return;
        const rect = frame.getBoundingClientRect();
        const norm = clamp((rect.top + rect.height * 0.5 - vh * 0.5) / vh, -1, 1);
        img.style.transform = `translate3d(0, ${(norm * -28).toFixed(2)}px, 0) scale(1.08)`;
        frame.style.transform = `skewY(${(skewY * 0.45).toFixed(3)}deg)`;
      });

      // 5. Product cards 3D bloom on scroll (bidirectional)
      cardNodes.forEach((card) => {
        if (!visibleSet.has(card)) return;
        const rect = card.getBoundingClientRect();
        const enter = clamp((vh * 1.05 - rect.top) / (vh * 0.65), 0, 1);
        const eased = 1 - Math.pow(1 - enter, 3);
        const ty = (1 - eased) * 28;
        const rx = (1 - eased) * 4.5;
        const sc = 0.965 + eased * 0.035;
        card.style.transform =
          `perspective(1100px) translate3d(0, ${ty.toFixed(2)}px, 0) ` +
          `rotateX(${rx.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      });

      // 6. Scroll-driven editorial velocity ribbon
      if (velocityTrack && visibleSet.has(velocityTrack)) {
        const shift = -((smoothScrollY * 0.22) % 680);
        const skewX = smoothVelocity * -4.2;
        velocityTrack.style.transform = `translate3d(${shift.toFixed(2)}px, 0, 0) skewX(${skewX.toFixed(2)}deg)`;
      }

      // 7. Monumental footer wordmark subtle parallax rise
      if (footerEl && footerWordmark && visibleSet.has(footerEl)) {
        const rect = footerEl.getBoundingClientRect();
        const fp = clamp((vh - rect.top) / (rect.height + vh * 0.2), 0, 1);
        const lift = (1 - fp) * 52;
        const opacity = 0.45 + fp * 0.55;
        footerWordmark.style.transform = `translate3d(0, ${lift.toFixed(2)}px, 0)`;
        footerWordmark.style.opacity = opacity.toFixed(3);
      }

      const settled =
        Math.abs(targetScrollY - smoothScrollY) < 0.25 &&
        Math.abs(smoothVelocity) < 0.004 &&
        Math.abs(pointerX - smoothPX) < 0.005 &&
        Math.abs(pointerY - smoothPY) < 0.005;

      if (!settled) {
        rafId = requestAnimationFrame(step);
      }
    }

    function requestTick() {
      if (rafId === null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(step);
      }
    }

    window.addEventListener(
      "scroll",
      () => {
        targetScrollY = window.scrollY;
        updateHeaderState();
        requestTick();
      },
      { passive: true }
    );

    window.addEventListener("resize", requestTick, { passive: true });

    if (canHoverPointer && heroEl) {
      heroEl.addEventListener(
        "pointermove",
        (e) => {
          const r = heroEl.getBoundingClientRect();
          pointerX = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
          pointerY = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
          requestTick();
        },
        { passive: true }
      );
      heroEl.addEventListener("pointerleave", () => {
        pointerX = 0;
        pointerY = 0;
        requestTick();
      });
    }

    requestTick();

    let observedCards = [];
    return {
      refreshCatalog(newCards) {
        observedCards.forEach((oldCard) => {
          observer.unobserve(oldCard);
          visibleSet.delete(oldCard);
        });
        observedCards = newCards;
        newCards.forEach((c) => {
          observer.observe(c);
          c.classList.add("is-inview");
        });
        requestTick();
      },
    };
  }

  function wireEvents() {
    // Restore persisted delivery zone radio
    const savedRadio = document.querySelector(
      `input[name="deliveryZone"][value="${savedZone}"]`
    );
    if (savedRadio) savedRadio.checked = true;

    // Category filters
    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter;
        document.querySelectorAll(".filter-btn").forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        renderCatalog();
      });
    });

    // Quick view buttons
    document.querySelectorAll("[data-quickview]").forEach((btn) => {
      btn.addEventListener("click", () => openQuickView(btn.dataset.quickview));
    });

    document.querySelectorAll("[data-add-direct]").forEach((btn) => {
      btn.addEventListener("click", () => {
        addToBag(btn.dataset.addDirect, 0);
        openBag();
      });
    });

    // Add layering ritual pairing
    document.getElementById("ritual-add-pair-btn").addEventListener("click", () => {
      const current = (config.layeringRituals || [])[activeRitualIndex];
      if (!current) return;
      current.items.forEach((ref) => addToBag(ref.productId, ref.sizeIndex, true));
      showToast(`Added ${current.label} pairing to bag`);
      openBag();
    });

    document.getElementById("qv-add-btn").addEventListener("click", () => {
      if (!activeProduct) return;
      addToBag(activeProduct.id, activeSizeIndex);
      closeTopLayer(document.getElementById("product-dialog")).then(() => openBag());
    });

    document.getElementById("close-qv-btn").addEventListener("click", () => {
      closeTopLayer(document.getElementById("product-dialog"));
    });

    document.getElementById("open-bag-btn").addEventListener("click", openBag);
    document.getElementById("footer-bag-btn").addEventListener("click", openBag);
    document.getElementById("mobile-open-bag-btn").addEventListener("click", openBag);

    document.getElementById("close-bag-btn").addEventListener("click", () => {
      closeTopLayer(document.getElementById("bag-dialog"));
    });

    document.getElementById("bag-browse-btn").addEventListener("click", () => {
      closeTopLayer(document.getElementById("bag-dialog"));
      document.getElementById("collection").scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    });

    // Smooth anchor navigation respecting reduced-motion
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        const id = link.getAttribute("href").slice(1);
        if (!id) return;
        const target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      });
    });

    // Intercept Esc / light-dismiss cancel on dialogs for animated exit fallback
    document.querySelectorAll("dialog").forEach((dialog) => {
      dialog.addEventListener("cancel", (event) => {
        if (!supportsTopLayerExit()) {
          event.preventDefault();
          closeTopLayer(dialog);
        }
      });
      dialog.addEventListener("close", () => {
        dialog.returnValue = "";
      });
    });

    // Delivery area radio change + persistence
    document.querySelectorAll('input[name="deliveryZone"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        savedZone = radio.value;
        saveZone(savedZone);
        renderBag();
      });
    });

    const form = document.getElementById("cod-form");
    const validator = wireAccessibleValidation(form);

    // Form submit -> WhatsApp
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!bag.length) return;
      if (!validator.validateAll()) return;
      const message = buildOrderMessage();
      const phone = config.brand.whatsappNumber.replace(/\D/g, "");
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      showToast("Opening WhatsApp with your order summary…");
    });

    // Copy order summary (unified inline validation)
    document.getElementById("copy-order-btn").addEventListener("click", async () => {
      if (!bag.length) return;
      if (!validator.validateAll()) return;
      const text = buildOrderMessage();
      try {
        await navigator.clipboard.writeText(text);
        showToast("Order summary copied — paste in Messenger or WhatsApp.");
      } catch {
        showToast("Could not auto-copy. Please use Order via WhatsApp.");
      }
    });

    wireDialogLightDismiss();
  }

  // Initialize
  document.getElementById("brand-name").textContent = config.brand.name;
  document.getElementById("footer-wordmark").textContent = config.brand.name;
  document.getElementById("footer-city").textContent = config.brand.city;
  document.getElementById("footer-handle").textContent = config.brand.instagramHandle;

  prepareScrollLitText();
  renderCatalog();
  renderRituals();
  renderFaqs();
  renderBag();
  wireEvents();
  motionController = initMotionEngine();
})();
