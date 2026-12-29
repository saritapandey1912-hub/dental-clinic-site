/**
 * Stage 2 Interactive Sections (04 - 10)
 * - Unified CarePlanStore (shared across Carousel, Treatment Cards, 3-Slot Tray, and Drawer)
 * - Section 04: Pinned 4-Step Visit with rotating 3D tooth & giant outlined numbers
 * - Section 05: Horizontal vivid Treatment Cards with desktop 3D tilt hover
 * - Section 06: 3-Slot Care Plan Tray with bounce drop + Slide-Over WhatsApp Drawer
 * - Section 07: Scroll-driven 3D Curved Clinic Tour Gallery Corridor
 * - Section 08: Doctor section (parallax portrait when supplied, clean placeholder otherwise)
 * - Section 09: Opt-in Reviews & Before/After drag slider (hidden until consented data provided)
 * - Section 10: Accessible FAQ Accordion + Final CTA & Map slot
 */
(function () {
  const MAX_ITEMS = 3;
  const PLAN_KEY = "dental_care_plan_v1";
  const cfg = window.CLINIC_CONFIG;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----------------------------------------------------------------------
     Shared Care Plan Store
     ---------------------------------------------------------------------- */
  function readStorage() {
    try {
      const raw = localStorage.getItem(PLAN_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((id) => cfg.treatments.some((t) => t.id === id)).slice(0, MAX_ITEMS)
        : [];
    } catch {
      return [];
    }
  }

  function writeStorage(list) {
    try {
      localStorage.setItem(PLAN_KEY, JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  }

  let planState = readStorage();
  let lastAddedId = null;
  let toastFn = () => {};

  function emitPlan() {
    writeStorage(planState);
    window.dispatchEvent(
      new CustomEvent("careplan:change", {
        detail: { items: planState.slice(), max: MAX_ITEMS, lastAddedId },
      })
    );
    lastAddedId = null;
  }

  window.CarePlanStore = {
    max: MAX_ITEMS,
    get: () => planState.slice(),
    has: (id) => planState.includes(id),
    toggle(id) {
      const t = cfg.treatments.find((x) => x.id === id);
      if (!t) return false;
      const idx = planState.indexOf(id);
      if (idx >= 0) {
        planState.splice(idx, 1);
        emitPlan();
        toastFn(`Removed ${t.name} (${planState.length} / ${MAX_ITEMS} selected)`);
        return false;
      }
      if (planState.length >= MAX_ITEMS) {
        toastFn(`Tray is full (${MAX_ITEMS} / ${MAX_ITEMS}). Remove one to add ${t.name}.`);
        return false;
      }
      planState.push(id);
      lastAddedId = id;
      emitPlan();
      toastFn(`Added ${t.name} (${planState.length} / ${MAX_ITEMS} selected)`);
      return true;
    },
    remove(id) {
      const idx = planState.indexOf(id);
      if (idx < 0) return;
      const t = cfg.treatments.find((x) => x.id === id);
      planState.splice(idx, 1);
      emitPlan();
      if (t) toastFn(`Removed ${t.name}`);
    },
  };

  /* ----------------------------------------------------------------------
     Section 04: Pinned 4-Step Visit
     ---------------------------------------------------------------------- */
  function initVisitSteps() {
    const section = document.getElementById("visit");
    const bigNum = document.getElementById("visitBigNum");
    const stageTooth = document.getElementById("visitToothObj");
    const ringProgress = document.getElementById("visitRingProgress");
    const stepList = document.getElementById("visitStepList");
    const mobileDetail = document.getElementById("visitActiveCard");
    if (!section || !stepList) return;

    const steps = cfg.visitSteps || [];
    const ringLen = ringProgress ? ringProgress.getTotalLength() : 880;
    if (ringProgress) {
      ringProgress.style.strokeDasharray = String(ringLen);
      ringProgress.style.strokeDashoffset = String(ringLen);
    }

    // Build clickable step buttons
    const stepNodes = steps.map((step, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "visit-step-item" + (i === 0 ? " is-active" : "");
      btn.setAttribute("data-step-index", String(i));
      btn.innerHTML = `
        <span class="visit-step-num">${step.num}</span>
        <span class="visit-step-body">
          <span class="visit-step-title">${step.title}</span>
          <span class="visit-step-desc">${step.summary}</span>
        </span>
      `;
      btn.addEventListener("click", () => {
        if (reducedMotion) {
          setActive(i, i / Math.max(1, steps.length - 1));
          return;
        }
        const maxScroll = Math.max(1, section.offsetHeight - window.innerHeight);
        const targetTop = section.offsetTop + (i / (steps.length - 0.6)) * maxScroll + 12;
        if (window.__lenis) {
          window.__lenis.scrollTo(targetTop, { duration: 0.75 });
        } else {
          window.scrollTo({ top: targetTop, behavior: "smooth" });
        }
      });
      stepList.appendChild(btn);
      return btn;
    });

    let activeIdx = -1;
    function setActive(idx, progress) {
      const clamped = Math.max(0, Math.min(steps.length - 1, idx));
      const s = steps[clamped];

      if (stageTooth && !reducedMotion) {
        // Expressive 3D turntable swing & vertical breathe so flat cutout feels dimensional
        const swingY = Math.sin(progress * Math.PI * 2) * 24;
        const tiltZ = (progress - 0.5) * 14;
        const scale = 0.96 + Math.sin(progress * Math.PI) * 0.08;
        stageTooth.style.transform = `perspective(900px) rotateY(${swingY.toFixed(1)}deg) rotateZ(${tiltZ.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      }

      if (ringProgress) {
        ringProgress.style.strokeDashoffset = String((ringLen * (1 - Math.max(0.06, progress))).toFixed(1));
      }

      if (clamped === activeIdx) return;
      activeIdx = clamped;

      if (bigNum) {
        bigNum.classList.add("is-swap");
        setTimeout(() => {
          bigNum.textContent = s.num;
          bigNum.style.setProperty("--visit-accent", s.accent);
          bigNum.classList.remove("is-swap");
        }, 120);
      }

      stepNodes.forEach((n, i) => {
        n.classList.toggle("is-active", i === clamped);
        n.classList.toggle("is-done", i < clamped);
        n.setAttribute("aria-current", i === clamped ? "step" : "false");
      });

      if (mobileDetail) {
        mobileDetail.innerHTML = `
          <p class="visit-mobile-kicker">Step ${s.num} of 0${steps.length}</p>
          <h3 class="visit-mobile-title">${s.title}</h3>
          <p class="visit-mobile-desc">${s.summary}</p>
        `;
      }
    }

    function onScroll() {
      if (reducedMotion) return;
      const rect = section.getBoundingClientRect();
      const maxScroll = Math.max(1, section.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / maxScroll));
      const idx = Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999));
      setActive(idx, p);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    setActive(0, 0);
  }

  /* ----------------------------------------------------------------------
     Section 05: Vivid Treatment Cards + 3D Hover Tilt
     ---------------------------------------------------------------------- */
  function initTreatmentCards() {
    const row = document.getElementById("cardsRow");
    if (!row) return;

    const cardThemes = [
      { bg: "#06343D", fg: "#F7F5F0", muted: "rgba(247,245,240,0.74)", btnBg: "#7FE0C9", btnFg: "#06343D", num: "rgba(127,224,201,0.22)" },
      { bg: "#7FE0C9", fg: "#06343D", muted: "rgba(6,52,61,0.74)", btnBg: "#06343D", btnFg: "#F7F5F0", num: "rgba(6,52,61,0.14)" },
      { bg: "#FF7A59", fg: "#06343D", muted: "rgba(6,52,61,0.8)", btnBg: "#06343D", btnFg: "#F7F5F0", num: "rgba(247,245,240,0.3)" },
      { bg: "#FCEAE2", fg: "#06343D", muted: "rgba(6,52,61,0.72)", btnBg: "#FF7A59", btnFg: "#06343D", num: "rgba(255,122,89,0.22)" },
      { bg: "#0D4F59", fg: "#F7F5F0", muted: "rgba(247,245,240,0.74)", btnBg: "#FF7A59", btnFg: "#06343D", num: "rgba(247,245,240,0.16)" },
      { bg: "#E7F6F1", fg: "#06343D", muted: "rgba(6,52,61,0.72)", btnBg: "#06343D", btnFg: "#F7F5F0", num: "rgba(6,52,61,0.14)" },
    ];

    const finePointer = !reducedMotion && window.matchMedia("(pointer: fine)").matches;
    const cardBtns = [];

    cfg.treatments.forEach((item, i) => {
      const th = cardThemes[i % cardThemes.length];
      const card = document.createElement("article");
      card.className = "t-card";
      card.style.setProperty("--tc-bg", th.bg);
      card.style.setProperty("--tc-fg", th.fg);
      card.style.setProperty("--tc-muted", th.muted);
      card.style.setProperty("--tc-btn-bg", th.btnBg);
      card.style.setProperty("--tc-btn-fg", th.btnFg);
      card.style.setProperty("--tc-num", th.num);

      const priceHtml = item.price
        ? `<span class="t-card-price">${item.price}</span>`
        : "";

      card.innerHTML = `
        <div class="t-card-shine" aria-hidden="true"></div>
        <span class="t-card-num" aria-hidden="true">${item.index}</span>
        <div class="t-card-media">
          <img src="${item.image}" alt="${item.alt}" loading="lazy" decoding="async"
               onerror="this.onerror=null;this.src='${item.fallbackImage}'">
        </div>
        <div class="t-card-body">
          <h3 class="t-card-title">${item.name}</h3>
          <p class="t-card-desc">${item.shortBenefit}</p>
          <div class="t-card-foot">
            ${priceHtml}
            <button type="button" class="t-card-add" data-add-id="${item.id}" aria-pressed="false">
              <span>+</span><span>Add</span>
            </button>
          </div>
        </div>
      `;

      const addBtn = card.querySelector(".t-card-add");
      addBtn.addEventListener("click", () => window.CarePlanStore.toggle(item.id));
      cardBtns.push({ id: item.id, el: addBtn });

      // Smooth 3D tilt on desktop hover
      if (finePointer) {
        const shine = card.querySelector(".t-card-shine");
        card.addEventListener("pointermove", (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          const rx = (0.5 - py) * 11;
          const ry = (px - 0.5) * 13;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-6px)`;
          if (shine) {
            shine.style.opacity = "1";
            shine.style.background = `radial-gradient(circle at ${(px * 100).toFixed(0)}% ${(py * 100).toFixed(0)}%, rgba(255,255,255,0.28), transparent 60%)`;
          }
        });
        card.addEventListener("pointerleave", () => {
          card.style.transform = "";
          if (shine) shine.style.opacity = "0";
        });
      }

      row.appendChild(card);
    });

    function syncButtons(selected) {
      cardBtns.forEach(({ id, el }) => {
        const added = selected.includes(id);
        el.classList.toggle("is-added", added);
        el.setAttribute("aria-pressed", String(added));
        el.innerHTML = added
          ? `<span>✓</span><span>Added</span>`
          : `<span>+</span><span>Add</span>`;
      });
    }

    syncButtons(window.CarePlanStore.get());
    window.addEventListener("careplan:change", (e) => syncButtons(e.detail.items));
  }

  /* ----------------------------------------------------------------------
     Section 06: Build Your Care Plan (3-Slot Tray + Slide-Over Drawer)
     ---------------------------------------------------------------------- */
  function initCarePlanAndDrawer() {
    const chipsWrap = document.getElementById("planQuickChips");
    const slotsWrap = document.getElementById("planSlots");
    const counterEl = document.getElementById("planCounter");
    const openBtn = document.getElementById("openPlanDrawerBtn");
    const drawer = document.getElementById("planDrawer");
    const scrim = document.getElementById("planDrawerScrim");
    const closeBtn = document.getElementById("planDrawerClose");
    const drawerList = document.getElementById("drawerSelectedList");
    const form = document.getElementById("planForm");
    const formFeedback = document.getElementById("planFormFeedback");
    const previewBox = document.getElementById("planWhatsappPreview");
    const previewText = document.getElementById("planPreviewText");
    const copyMsgBtn = document.getElementById("planCopyMsgBtn");

    if (!slotsWrap || !drawer) return;

    // Quick toggle chips
    const chipNodes = cfg.treatments.map((t) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "plan-chip";
      btn.innerHTML = `<span class="plan-chip-plus">+</span><span>${t.name}</span>`;
      btn.addEventListener("click", () => window.CarePlanStore.toggle(t.id));
      chipsWrap?.appendChild(btn);
      return { id: t.id, el: btn };
    });

    function renderTray(selected, lastAddedId = null) {
      if (counterEl) {
        counterEl.textContent = `${selected.length} / ${MAX_ITEMS} selected`;
      }
      chipNodes.forEach(({ id, el }) => {
        const added = selected.includes(id);
        el.classList.toggle("is-added", added);
        el.setAttribute("aria-pressed", String(added));
        el.querySelector(".plan-chip-plus").textContent = added ? "✓" : "+";
      });

      slotsWrap.innerHTML = "";
      for (let i = 0; i < MAX_ITEMS; i++) {
        const id = selected[i];
        const slot = document.createElement("div");
        if (id) {
          const t = cfg.treatments.find((x) => x.id === id);
          slot.className = "plan-slot is-filled" + (id === lastAddedId ? " is-bounce" : "");
          slot.innerHTML = `
            <span class="plan-slot-index">0${i + 1}</span>
            <img src="${t.image}" alt="${t.alt}" loading="lazy" onerror="this.onerror=null;this.src='${t.fallbackImage}'">
            <span class="plan-slot-name">${t.name}</span>
            <button type="button" class="plan-slot-remove" aria-label="Remove ${t.name}">×</button>
          `;
          slot.querySelector(".plan-slot-remove").addEventListener("click", () => window.CarePlanStore.remove(id));
        } else {
          slot.className = "plan-slot is-empty";
          slot.innerHTML = `
            <span class="plan-slot-index">0${i + 1}</span>
            <span class="plan-slot-empty-icon" aria-hidden="true">+</span>
            <span class="plan-slot-empty-label">Empty slot</span>
          `;
        }
        slotsWrap.appendChild(slot);
      }

      if (drawerList) {
        if (!selected.length) {
          drawerList.innerHTML = `<p class="drawer-empty">No treatments selected yet — you can still request a general consultation below.</p>`;
        } else {
          drawerList.innerHTML = "";
          selected.forEach((id) => {
            const t = cfg.treatments.find((x) => x.id === id);
            const row = document.createElement("div");
            row.className = "drawer-item";
            row.innerHTML = `
              <img src="${t.image}" alt="${t.alt}" onerror="this.onerror=null;this.src='${t.fallbackImage}'">
              <div class="drawer-item-meta">
                <strong>${t.name}</strong>
                <span>${t.shortBenefit}</span>
              </div>
              <button type="button" class="drawer-item-rm" aria-label="Remove ${t.name}">Remove</button>
            `;
            row.querySelector(".drawer-item-rm").addEventListener("click", () => window.CarePlanStore.remove(id));
            drawerList.appendChild(row);
          });
        }
      }
    }

    function openDrawer() {
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      scrim?.classList.add("is-open");
      document.body.classList.add("drawer-open");
      window.__lenis?.stop?.();
      setTimeout(() => document.getElementById("planNameInput")?.focus(), 160);
    }

    function closeDrawer() {
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      scrim?.classList.remove("is-open");
      document.body.classList.remove("drawer-open");
      window.__lenis?.start?.();
    }

    window.openCarePlanDrawer = openDrawer;
    openBtn?.addEventListener("click", openDrawer);
    closeBtn?.addEventListener("click", closeDrawer);
    scrim?.addEventListener("click", closeDrawer);
    document.querySelectorAll("[data-open-drawer]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        openDrawer();
      });
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        closeDrawer();
      }
    });

    // Form submit -> build pre-filled WhatsApp message
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("planNameInput").value.trim();
      const phone = document.getElementById("planPhoneInput").value.trim();
      const date = document.getElementById("planDateInput").value.trim();

      if (!name || !phone) {
        formFeedback.textContent = "Please enter your name and phone number to prepare the WhatsApp message.";
        formFeedback.className = "drawer-feedback is-error";
        return;
      }

      const selectedNames = window.CarePlanStore.get().map(
        (id) => cfg.treatments.find((t) => t.id === id)?.name || id
      );
      const listLine = selectedNames.length
        ? selectedNames.join(", ")
        : "General consultation";
      const dateLine = date || "Flexible / next available";

      const msg = [
        `Hello ${cfg.clinicName},`,
        `I would like to request an appointment.`,
        `Interested in: ${listLine}`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Preferred date: ${dateLine}`,
        `(I understand the dentist confirms the final plan after examination.)`,
      ].join("\n");

      if (cfg.whatsappNumber) {
        const waUrl = `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(msg)}`;
        formFeedback.textContent = "Opening WhatsApp with your pre-filled care plan…";
        formFeedback.className = "drawer-feedback is-ok";
        window.open(waUrl, "_blank", "noopener,noreferrer");
      } else {
        formFeedback.textContent = "Add whatsappNumber in js/config.js to launch WhatsApp directly. Preview & copy your message below:";
        formFeedback.className = "drawer-feedback is-ok";
        if (previewBox && previewText) {
          previewText.textContent = msg;
          previewBox.hidden = false;
        }
      }
    });

    copyMsgBtn?.addEventListener("click", async () => {
      const txt = previewText?.textContent || "";
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
        toastFn("Message copied to clipboard");
      } catch {
        toastFn("Select and copy the message text manually");
      }
    });

    renderTray(window.CarePlanStore.get(), null);
    window.addEventListener("careplan:change", (e) => renderTray(e.detail.items, e.detail.lastAddedId));
  }

  /* ----------------------------------------------------------------------
     Section 07: 3D Curved Clinic Tour Gallery Corridor
     ---------------------------------------------------------------------- */
  function initClinicTour() {
    const section = document.getElementById("clinic");
    const corridor = document.getElementById("tourCorridor");
    const roomLabel = document.getElementById("tourActiveRoom");
    const jumpWrap = document.getElementById("tourJumps");
    if (!section || !corridor) return;

    const rooms = cfg.clinicTour || [];
    const cards = rooms.map((room, i) => {
      const fig = document.createElement("figure");
      fig.className = "tour-frame";
      fig.dataset.side = i % 2 === 0 ? "left" : "right";

      const mediaHtml = room.image
        ? `<img src="${room.image}" alt="${room.alt}" loading="lazy" decoding="async">`
        : `<div class="tour-placeholder">
             <span class="tour-placeholder-icon" aria-hidden="true">＋</span>
             <strong>${room.name}</strong>
             <code>${room.placeholderFile}</code>
           </div>`;

      fig.innerHTML = `
        <div class="tour-media">${mediaHtml}</div>
        <figcaption class="tour-cap">
          <span class="tour-cap-num">${room.index}</span>
          <div>
            <strong>${room.name}</strong>
            <p>${room.caption}</p>
          </div>
        </figcaption>
      `;
      corridor.appendChild(fig);

      // Jump chip
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "tour-jump" + (i === 0 ? " is-active" : "");
      chip.textContent = `${room.index} ${room.name}`;
      chip.addEventListener("click", () => {
        if (reducedMotion) {
          fig.scrollIntoView({ behavior: "auto", block: "center" });
          return;
        }
        const maxScroll = Math.max(1, section.offsetHeight - window.innerHeight);
        const target = section.offsetTop + (i / Math.max(1, rooms.length - 1)) * maxScroll;
        if (window.__lenis) {
          window.__lenis.scrollTo(target, { duration: 0.9 });
        } else {
          window.scrollTo({ top: target, behavior: "smooth" });
        }
      });
      jumpWrap?.appendChild(chip);

      return { fig, chip, room };
    });

    function updateCorridor() {
      if (reducedMotion) return;
      const rect = section.getBoundingClientRect();
      const maxScroll = Math.max(1, section.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / maxScroll));
      const cam = p * (rooms.length - 1);
      const isNarrow = window.innerWidth < 768;
      const spacingZ = isNarrow ? 540 : 660;
      const sideX = isNarrow ? 18 : 230;
      let nearest = 0;
      let minDist = Infinity;

      cards.forEach(({ fig, chip }, i) => {
        const rel = i - cam; // 0 = right in front of camera, >0 = ahead, <0 = behind
        const abs = Math.abs(rel);
        if (abs < minDist) {
          minDist = abs;
          nearest = i;
        }
        const sideSign = i % 2 === 0 ? -1 : 1;
        // Curved corridor sweep along X and slight Y arc
        const tx = sideSign * (isNarrow ? 0 : sideX * Math.min(1.15, abs * 0.72 + 0.12)) + Math.sin(rel * 0.75) * (isNarrow ? 18 : 44);
        const ty = Math.pow(Math.min(2, abs), 1.4) * (isNarrow ? -10 : 12);
        const tz = -rel * spacingZ;
        const ry = isNarrow ? 0 : -sideSign * Math.min(26, 6 + abs * 12);
        const scale = Math.max(0.42, 1.0 - Math.max(0, rel) * 0.24 + (rel < 0 ? -rel * 0.22 : 0));
        const opacity = rel < -0.55 ? Math.max(0, 1 - (-rel - 0.55) * 2.2) : Math.max(0.16, 1 - Math.max(0, rel - 0.15) * 0.42);

        fig.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        fig.style.opacity = opacity.toFixed(3);
        fig.style.zIndex = String(100 - Math.round(abs * 16));
        fig.classList.toggle("is-focus", abs < 0.45);
        chip.classList.toggle("is-active", i === nearest);
      });

      if (roomLabel) {
        roomLabel.textContent = `${rooms[nearest].index} / ${rooms[nearest].name}`;
      }
    }

    window.addEventListener("scroll", updateCorridor, { passive: true });
    window.addEventListener("resize", updateCorridor, { passive: true });
    updateCorridor();
  }

  /* ----------------------------------------------------------------------
     Section 08: Doctor Parallax / Placeholder
     ---------------------------------------------------------------------- */
  function initDoctor() {
    const d = cfg.doctor;
    const frame = document.getElementById("doctorFrame");
    const nameEl = document.getElementById("doctorName");
    const degEl = document.getElementById("doctorDegree");
    const expEl = document.getElementById("doctorExperience");
    const bioEl = document.getElementById("doctorBio");

    if (nameEl) nameEl.textContent = d.name;
    if (degEl) degEl.textContent = d.degree;
    if (expEl) expEl.textContent = d.experience;
    if (bioEl) bioEl.textContent = d.bio;

    if (frame && d.photo) {
      frame.innerHTML = `<img src="${d.photo}" alt="Portrait of ${d.name}" class="doctor-img" loading="lazy">`;
      if (!reducedMotion) {
        const img = frame.querySelector("img");
        const onScroll = () => {
          const r = frame.getBoundingClientRect();
          const mid = (r.top + r.height * 0.5 - window.innerHeight * 0.5) / window.innerHeight;
          img.style.transform = `scale(1.12) translate3d(0, ${(mid * -34).toFixed(1)}px, 0)`;
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      }
    }
  }

  /* ----------------------------------------------------------------------
     Section 09: Opt-In Reviews & Before/After (only rendered if real data supplied)
     ---------------------------------------------------------------------- */
  function initReviewsOptIn() {
    const sec = document.getElementById("reviews");
    if (!sec) return;
    const hasReviews = cfg.showReviews && Array.isArray(cfg.reviews) && cfg.reviews.length > 0;
    const hasBA = cfg.showBeforeAfter && Array.isArray(cfg.beforeAfter) && cfg.beforeAfter.length > 0;
    if (!hasReviews && !hasBA) {
      sec.hidden = true;
      return;
    }

    sec.hidden = false;
    const rGrid = document.getElementById("reviewsGrid");
    if (hasReviews && rGrid) {
      rGrid.innerHTML = cfg.reviews
        .map(
          (r) => `
        <blockquote class="review-card">
          <p>“${r.quote}”</p>
          <footer><strong>${r.author}</strong>${r.treatment ? ` · ${r.treatment}` : ""}</footer>
        </blockquote>`
        )
        .join("");
    }

    const baWrap = document.getElementById("beforeAfterWrap");
    if (hasBA && baWrap) {
      const item = cfg.beforeAfter[0];
      baWrap.hidden = false;
      baWrap.innerHTML = `
        <div class="ba-slider" id="baSlider">
          <img src="${item.after}" alt="${item.afterAlt || "After treatment"}" class="ba-after">
          <div class="ba-before-clip" id="baClip">
            <img src="${item.before}" alt="${item.beforeAlt || "Before treatment"}" class="ba-before">
          </div>
          <input type="range" min="0" max="100" value="50" class="ba-range" id="baRange" aria-label="Compare before and after">
          <span class="ba-tag ba-tag-l">Before</span>
          <span class="ba-tag ba-tag-r">After</span>
        </div>
      `;
      const range = document.getElementById("baRange");
      const clip = document.getElementById("baClip");
      range?.addEventListener("input", () => {
        if (clip) clip.style.clipPath = `inset(0 ${100 - Number(range.value)}% 0 0)`;
      });
    }
  }

  /* ----------------------------------------------------------------------
     Section 10: FAQ Accordion + Contact / Map Hydration
     ---------------------------------------------------------------------- */
  function initFaqAndContact() {
    const faqList = document.getElementById("faqList");
    if (faqList) {
      faqList.innerHTML = "";
      (cfg.faqs || []).forEach((item, i) => {
        const wrap = document.createElement("div");
        wrap.className = "faq-item" + (i === 0 ? " is-open" : "");
        const panelId = `faqPanel_${i}`;
        wrap.innerHTML = `
          <button type="button" class="faq-trigger" aria-expanded="${i === 0 ? "true" : "false"}" aria-controls="${panelId}">
            <span>${item.q}</span>
            <span class="faq-plus" aria-hidden="true">+</span>
          </button>
          <div class="faq-panel" id="${panelId}" role="region">
            <div class="faq-panel-inner"><p>${item.a}</p></div>
          </div>
        `;
        const trigger = wrap.querySelector(".faq-trigger");
        trigger.addEventListener("click", () => {
          const open = wrap.classList.toggle("is-open");
          trigger.setAttribute("aria-expanded", String(open));
        });
        faqList.appendChild(wrap);
      });
    }

    document.querySelectorAll("[data-city]").forEach((el) => (el.textContent = cfg.city));
    document.querySelectorAll("[data-address]").forEach((el) => (el.textContent = cfg.address));
    document.querySelectorAll("[data-hours]").forEach((el) => (el.textContent = cfg.hours));
    document.querySelectorAll("[data-phone-display]").forEach((el) => (el.textContent = cfg.phoneDisplay));
    document.querySelectorAll("[data-whatsapp-display]").forEach((el) => (el.textContent = cfg.whatsappDisplay));

    const mapSlot = document.getElementById("contactMapSlot");
    if (mapSlot && cfg.mapEmbedUrl) {
      mapSlot.innerHTML = `<iframe src="${cfg.mapEmbedUrl}" title="Map to ${cfg.clinicName}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" class="map-iframe"></iframe>`;
    }
  }

  /* ----------------------------------------------------------------------
     Public Entry
     ---------------------------------------------------------------------- */
  window.Stage2Sections = {
    init(options = {}) {
      if (typeof options.onToast === "function") toastFn = options.onToast;
      initVisitSteps();
      initTreatmentCards();
      initCarePlanAndDrawer();
      initClinicTour();
      initDoctor();
      initReviewsOptIn();
      initFaqAndContact();
    },
  };
})();
