(() => {
  "use strict";

  const config = window.STORE_CONFIG;
  if (!config) return;

  const STORAGE_KEY = "atra_bag_v1";
  let activeFilter = "All";
  let activeProduct = null;
  let activeSizeIndex = 0;
  let bag = loadBag();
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

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  // Light-dismiss fallback for browsers without native <dialog closedby="any"> (e.g. Safari)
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
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    });
  }

  // Sync aria-invalid & aria-describedby with :user-invalid (modern-web-guidance)
  function wireAccessibleValidation(form) {
    if (!form) return;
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
      }, 500);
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
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute("aria-invalid", "true");
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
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

    form
      .querySelectorAll("input, select, textarea")
      .forEach((el) => syncAria(el));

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
      "invalid",
      (e) => {
        const st = { hasInteracted: true, hasBlurred: true };
        dirtyState.set(e.target, st);
        announced.add(e.target);
        syncAria(e.target, false, true);
      },
      true
    );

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
  }

  function renderCatalog() {
    const grid = document.getElementById("product-grid");
    grid.textContent = "";

    const items =
      activeFilter === "All"
        ? config.products
        : config.products.filter((p) => p.category === activeFilter);

    items.forEach((product) => {
      const startPrice = product.sizes[0].price;
      const card = document.createElement("article");
      card.className = "product-card";

      const mediaBtn = document.createElement("button");
      mediaBtn.type = "button";
      mediaBtn.className = "product-media-btn";
      mediaBtn.setAttribute("aria-label", `View details for ${product.name}`);
      mediaBtn.addEventListener("click", () => openQuickView(product.id));

      const img = document.createElement("img");
      img.src = product.image;
      img.alt = product.imageAlt;
      img.width = 600;
      img.height = 800;
      img.loading = "lazy";
      img.decoding = "async";
      mediaBtn.append(img);

      const meta = document.createElement("div");
      meta.className = "product-meta";
      const code = document.createElement("p");
      code.className = "product-code";
      code.textContent = `${product.code} · ${product.category}`;
      const price = document.createElement("p");
      price.className = "product-price";
      price.textContent =
        product.sizes.length > 1 ? `From ${fmtPrice(startPrice)}` : fmtPrice(startPrice);
      meta.append(code, price);

      const info = document.createElement("div");
      const title = document.createElement("h3");
      title.className = "product-title";
      title.textContent = product.name;
      const short = document.createElement("p");
      short.className = "product-short";
      short.textContent = product.shortLine;
      info.append(title, short);

      const actions = document.createElement("div");
      actions.className = "product-actions";
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn-card-add";
      addBtn.textContent = `+ Add ${product.sizes[0].label}`;
      addBtn.addEventListener("click", () => {
        addToBag(product.id, 0);
      });

      const viewBtn = document.createElement("button");
      viewBtn.type = "button";
      viewBtn.className = "btn-card-view";
      viewBtn.textContent = "Notes";
      viewBtn.addEventListener("click", () => openQuickView(product.id));

      actions.append(addBtn, viewBtn);
      card.append(mediaBtn, info, meta, actions);
      grid.append(card);
    });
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
    activeSizeIndex = 0;

    document.getElementById("qv-img").src = product.image;
    document.getElementById("qv-img").alt = product.imageAlt;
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

  function addToBag(productId, sizeIndex = 0) {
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
    showToast(`Added ${product.name} (${size.label}) to bag`);
  }

  function getSelectedZone() {
    const checked = document.querySelector('input[name="deliveryZone"]:checked');
    return checked ? checked.value : "dhaka";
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

    const { subtotal, delivery, total, isFree } = calculateTotals();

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
      img.height = 88;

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

    document.getElementById("fee-dhaka").textContent = fmtPrice(config.deliveryFees.dhaka.fee);
    document.getElementById("fee-outside").textContent = fmtPrice(config.deliveryFees.outside.fee);
    document.getElementById("bag-subtotal").textContent = fmtPrice(subtotal);
    document.getElementById("bag-delivery").textContent = isFree ? "FREE" : fmtPrice(delivery);
    document.getElementById("bag-total").textContent = fmtPrice(total);

    const remaining = config.freeDeliveryThreshold - subtotal;
    document.getElementById("shipping-note").textContent = isFree
      ? "You unlocked free nationwide Cash on Delivery."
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

  function wireEvents() {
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

    document.getElementById("qv-add-btn").addEventListener("click", () => {
      if (!activeProduct) return;
      addToBag(activeProduct.id, activeSizeIndex);
      document.getElementById("product-dialog").close();
      openBag();
    });

    document.getElementById("close-qv-btn").addEventListener("click", () => {
      document.getElementById("product-dialog").close();
    });

    document.getElementById("open-bag-btn").addEventListener("click", openBag);
    document.getElementById("footer-bag-btn").addEventListener("click", openBag);
    document.getElementById("mobile-open-bag-btn").addEventListener("click", openBag);

    document.getElementById("close-bag-btn").addEventListener("click", () => {
      document.getElementById("bag-dialog").close();
    });

    document.getElementById("bag-browse-btn").addEventListener("click", () => {
      document.getElementById("bag-dialog").close();
      document.getElementById("collection").scrollIntoView({ behavior: "smooth" });
    });

    // Reset dialog returnValue cleanly on close
    document.querySelectorAll("dialog").forEach((dialog) => {
      dialog.addEventListener("close", () => {
        dialog.returnValue = "";
      });
    });

    // Delivery area radio change
    document.querySelectorAll('input[name="deliveryZone"]').forEach((radio) => {
      radio.addEventListener("change", renderBag);
    });

    // Form submit -> WhatsApp
    const form = document.getElementById("cod-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!bag.length) return;
      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(":invalid");
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      const message = buildOrderMessage();
      const phone = config.brand.whatsappNumber.replace(/\D/g, "");
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      showToast("Opening WhatsApp with your order summary…");
    });

    // Copy order summary (for Messenger shoppers)
    document.getElementById("copy-order-btn").addEventListener("click", async () => {
      if (!bag.length) return;
      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(":invalid");
        if (firstInvalid) {
          form.reportValidity();
          firstInvalid.focus();
        }
        return;
      }
      const text = buildOrderMessage();
      try {
        await navigator.clipboard.writeText(text);
        showToast("Order summary copied — paste in Messenger or WhatsApp.");
      } catch {
        showToast("Could not auto-copy. Please use Order via WhatsApp.");
      }
    });

    wireDialogLightDismiss();
    wireAccessibleValidation(form);
  }

  // Initialize
  document.getElementById("brand-name").textContent = config.brand.name;
  renderCatalog();
  renderFaqs();
  renderBag();
  wireEvents();
})();
