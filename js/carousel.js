/**
 * 3D Arc Treatment Carousel
 * Features:
 * - Center object huge & crisp, side objects scaled down, tilted, blurred in 3D arc
 * - Giant condensed treatment name behind the stage
 * - Smooth whole-section background colour morphing
 * - Drag, touch swipe, arrows, dots, click-side-to-focus, keyboard arrows
 * - Shared care-plan selection (up to 3 treatments) saved in localStorage for Stage 2
 */
(function () {
  const MAX_PLAN_ITEMS = 3;
  const PLAN_KEY = "dental_care_plan_v1";

  function loadPlan() {
    try {
      const raw = localStorage.getItem(PLAN_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, MAX_PLAN_ITEMS) : [];
    } catch {
      return [];
    }
  }

  function savePlan(items) {
    try {
      localStorage.setItem(PLAN_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors in private mode
    }
  }

  function shortestDelta(i, active, total) {
    let d = i - active;
    if (d > total / 2) d -= total;
    if (d < -total / 2) d += total;
    return d;
  }

  function isLightHex(hex) {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 155;
  }

  window.TreatmentCarousel = {
    init(options = {}) {
      const section = document.getElementById("treatments");
      const stage = document.getElementById("carouselStage");
      const track = document.getElementById("carouselTrack");
      const bgWord = document.getElementById("carouselBgWord");
      const counter = document.getElementById("carouselCounter");
      const info = document.getElementById("carouselInfo");
      const titleEl = document.getElementById("carouselItemTitle");
      const descEl = document.getElementById("carouselItemDesc");
      const addBtn = document.getElementById("carouselAddBtn");
      const dotsWrap = document.getElementById("carouselDots");
      const prevBtn = document.getElementById("carouselPrev");
      const nextBtn = document.getElementById("carouselNext");

      if (!section || !track) return null;

      const items = window.CLINIC_CONFIG.treatments;
      const total = items.length;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let activeIndex = 0;
      let selectedPlan = loadPlan();
      let swapTimer = null;

      // Render arc item buttons
      const itemNodes = items.map((item, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "arc-item";
        btn.setAttribute("role", "group");
        btn.setAttribute("aria-roledescription", "slide");
        btn.setAttribute("aria-label", `${item.index} of ${String(total).padStart(2, "0")}: ${item.name}`);

        const inner = document.createElement("div");
        inner.className = "arc-item-inner";

        const img = document.createElement("img");
        img.src = item.image;
        img.alt = item.alt;
        img.loading = idx <= 1 || idx === total - 1 ? "eager" : "lazy";
        img.decoding = "async";
        img.draggable = false;
        img.onerror = () => {
          if (img.src !== new URL(item.fallbackImage, location.href).href) {
            img.src = item.fallbackImage;
          }
        };

        inner.appendChild(img);
        btn.appendChild(inner);
        btn.addEventListener("click", () => {
          if (dragMoved) return;
          if (idx !== activeIndex) goTo(idx);
        });
        track.appendChild(btn);
        return btn;
      });

      // Render pagination dots
      const dotNodes = items.map((item, idx) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "carousel-dot";
        dot.setAttribute("aria-label", `Show ${item.name}`);
        dot.addEventListener("click", () => goTo(idx));
        dotsWrap.appendChild(dot);
        return dot;
      });

      function updatePlanUI() {
        const current = items[activeIndex];
        const store = window.CarePlanStore;
        const list = store ? store.get() : selectedPlan;
        const max = store ? store.max : MAX_PLAN_ITEMS;
        const added = list.includes(current.id);
        if (addBtn) {
          addBtn.classList.toggle("is-added", added);
          addBtn.setAttribute("aria-pressed", String(added));
          addBtn.innerHTML = added
            ? `<span>✓</span><span>Added (${list.length} / ${max})</span>`
            : `<span>+</span><span>Add to Care Plan (${list.length} / ${max})</span>`;
        }
        if (typeof options.onPlanChange === "function") {
          options.onPlanChange(list.slice(), max);
        }
      }

      function togglePlanItem(id) {
        if (window.CarePlanStore) {
          window.CarePlanStore.toggle(id);
          return;
        }
        const idx = selectedPlan.indexOf(id);
        const item = items.find((t) => t.id === id);
        if (idx >= 0) {
          selectedPlan.splice(idx, 1);
          savePlan(selectedPlan);
          updatePlanUI();
          options.onToast?.(`Removed ${item.name} from care plan`);
        } else {
          if (selectedPlan.length >= MAX_PLAN_ITEMS) {
            options.onToast?.(`Care plan holds up to ${MAX_PLAN_ITEMS} treatments — remove one first`);
            return;
          }
          selectedPlan.push(id);
          savePlan(selectedPlan);
          updatePlanUI();
          options.onToast?.(`Added ${item.name} (${selectedPlan.length} / ${MAX_PLAN_ITEMS} selected)`);
        }
      }

      window.addEventListener("careplan:change", updatePlanUI);

      if (addBtn) {
        addBtn.addEventListener("click", () => togglePlanItem(items[activeIndex].id));
      }

      function layoutArc(dragOffsetPx = 0, instant = false) {
        const vw = window.innerWidth;
        const spreadX = vw < 640 ? vw * 0.56 : vw < 1024 ? vw * 0.34 : Math.min(400, vw * 0.29);
        const arcDropY = vw < 640 ? 22 : 34;

        itemNodes.forEach((node, idx) => {
          const rawDelta = shortestDelta(idx, activeIndex, total);
          const shifted = rawDelta + dragOffsetPx / Math.max(200, spreadX);
          const abs = Math.abs(shifted);
          const isActive = idx === activeIndex && Math.abs(dragOffsetPx) < 12;

          // Smooth curved 3D arc coordinates
          const tx = shifted * spreadX;
          const ty = abs * abs * arcDropY - (isActive ? 10 : 0);
          const tz = -abs * 185;
          const ry = Math.max(-42, Math.min(42, -shifted * 18));
          const scale = Math.max(0.32, 1.08 - abs * 0.34);
          const blur = abs < 0.08 ? 0 : Math.min(9, abs * 3.4);
          const opacity = abs > 2.35 ? 0 : Math.max(0.18, 1 - abs * 0.38);

          node.classList.toggle("is-instant", instant);
          node.classList.toggle("is-active", isActive);
          node.style.zIndex = String(100 - Math.round(abs * 15));
          node.style.opacity = opacity.toFixed(3);
          node.style.filter = reducedMotion ? "none" : `blur(${blur.toFixed(2)}px)`;
          node.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
          node.setAttribute("aria-hidden", abs > 1.8 ? "true" : "false");
          node.tabIndex = abs <= 1.2 ? 0 : -1;
        });
      }

      function applySlideTheme(item) {
        section.style.setProperty("--slide-bg", item.bg);
        section.style.setProperty("--slide-accent", item.bgAccent);
        section.style.setProperty("--slide-fg", item.fg);
        section.style.setProperty("--slide-muted", item.fgMuted);
        section.style.setProperty("--slide-word", item.wordColor);
        section.style.setProperty("--slide-word-stroke", item.wordStroke);
        section.style.setProperty("--slide-pill-bg", item.pillBg);
        section.style.setProperty("--slide-pill-fg", item.pillFg);
        section.dataset.themeLight = String(isLightHex(item.bg));

        if (typeof options.onThemeChange === "function") {
          options.onThemeChange(isLightHex(item.bg), item);
        }
      }

      function updateText(item, animate = true) {
        if (counter) counter.textContent = `${item.index} / ${String(total).padStart(2, "0")}`;
        dotNodes.forEach((dot, i) => {
          dot.classList.toggle("is-active", i === activeIndex);
          dot.setAttribute("aria-current", i === activeIndex ? "true" : "false");
        });

        if (!animate || reducedMotion) {
          bgWord.textContent = item.displayWord;
          titleEl.textContent = item.name;
          descEl.textContent = item.shortBenefit;
          bgWord.classList.remove("is-swap");
          info.classList.remove("is-swap");
          updatePlanUI();
          return;
        }

        clearTimeout(swapTimer);
        bgWord.classList.add("is-swap");
        info.classList.add("is-swap");
        swapTimer = setTimeout(() => {
          bgWord.textContent = item.displayWord;
          titleEl.textContent = item.name;
          descEl.textContent = item.shortBenefit;
          updatePlanUI();
          requestAnimationFrame(() => {
            bgWord.classList.remove("is-swap");
            info.classList.remove("is-swap");
          });
        }, 170);
      }

      function goTo(index, animate = true) {
        activeIndex = (index + total) % total;
        const current = items[activeIndex];
        applySlideTheme(current);
        layoutArc(0, false);
        updateText(current, animate);
      }

      prevBtn?.addEventListener("click", () => goTo(activeIndex - 1));
      nextBtn?.addEventListener("click", () => goTo(activeIndex + 1));

      // Pointer drag + touch swipe (horizontal intent only)
      let dragging = false;
      let dragMoved = false;
      let startX = 0;
      let startY = 0;
      let dragDx = 0;
      let axisLocked = null;

      stage.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        dragging = true;
        dragMoved = false;
        dragDx = 0;
        axisLocked = null;
        startX = e.clientX;
        startY = e.clientY;
        stage.classList.add("is-dragging");
      });

      window.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        if (!axisLocked && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
          axisLocked = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        }
        if (axisLocked !== "x") return;

        dragMoved = Math.abs(dx) > 8;
        dragDx = dx;
        layoutArc(dx, true);
      });

      function endDrag() {
        if (!dragging) return;
        dragging = false;
        stage.classList.remove("is-dragging");
        if (axisLocked === "x" && Math.abs(dragDx) > 48) {
          goTo(activeIndex + (dragDx < 0 ? 1 : -1));
        } else if (axisLocked === "x") {
          layoutArc(0, false);
        }
        setTimeout(() => {
          dragMoved = false;
        }, 60);
      }

      window.addEventListener("pointerup", endDrag);
      window.addEventListener("pointercancel", endDrag);

      // Keyboard navigation when carousel is focused or currently in viewport
      let inView = false;
      const io = new IntersectionObserver(
        (entries) => {
          inView = entries[0].isIntersecting;
        },
        { threshold: 0.45 }
      );
      io.observe(section);

      window.addEventListener("keydown", (e) => {
        if (!inView && !section.contains(document.activeElement)) return;
        if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          goTo(activeIndex + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          goTo(activeIndex - 1);
        }
      });

      window.addEventListener("resize", () => layoutArc(0, true), { passive: true });

      // Initial render
      goTo(0, false);
      return {
        goTo,
        getActive: () => items[activeIndex],
        getActiveIsLight: () => isLightHex(items[activeIndex].bg),
      };
    },
  };
})();
