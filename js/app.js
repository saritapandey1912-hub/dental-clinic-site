/**
 * Main application bootstrap (Stage 1: Loader + Hero + 3D Arc Carousel)
 * Integrates Lenis smooth scroll, GSAP + ScrollTrigger, magnetic buttons,
 * adaptive navbar contrast, editable placeholders, and accessible fallback behavior.
 */
(function () {
  const cfg = window.CLINIC_CONFIG;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-open");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("is-open"), 2800);
  }

  function hydrateClinicConfig() {
    document.querySelectorAll("[data-clinic-name]").forEach((el) => {
      el.textContent = cfg.clinicName;
    });
    document.querySelectorAll("[data-phone-link]").forEach((el) => {
      el.setAttribute("href", cfg.phoneHref);
    });
    document.querySelectorAll("[data-whatsapp-link]").forEach((el) => {
      if (cfg.whatsappNumber) {
        const msg = encodeURIComponent(`Hello ${cfg.clinicName}, I would like to book an appointment.`);
        el.setAttribute("href", `https://wa.me/${cfg.whatsappNumber}?text=${msg}`);
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      } else {
        el.setAttribute("href", "#contact");
        el.addEventListener("click", (e) => {
          e.preventDefault();
          if (window.openCarePlanDrawer) {
            window.openCarePlanDrawer();
          } else {
            showToast("Add your WhatsApp number in js/config.js to enable direct chat.");
          }
        });
      }
    });

    // Update Local SEO Dentist JSON-LD dynamically from config
    const ld = document.getElementById("dentistSchema");
    if (ld) {
      ld.textContent = JSON.stringify(
        {
          "@context": "https://schema.org",
          "@type": "Dentist",
          name: cfg.clinicName,
          description: cfg.tagline,
          address: {
            "@type": "PostalAddress",
            streetAddress: cfg.address,
            addressLocality: cfg.city,
          },
          telephone: cfg.phoneDisplay,
          openingHours: cfg.hours,
        },
        null,
        2
      );
    }
  }

  function updatePlanBadge(plan, max) {
    const badge = document.getElementById("navPlanBadge");
    if (badge) {
      badge.innerHTML = `<span class="nav-plan-dot"></span><span>Plan ${plan.length}/${max}</span>`;
    }
  }

  // Magnetic button effect on fine-pointer desktops
  function initMagneticButtons() {
    if (reducedMotion || !window.matchMedia("(pointer: fine)").matches) return;
    document.querySelectorAll("[data-magnetic]").forEach((btn) => {
      const inner = btn.querySelector(".btn-inner");
      const strength = 0.24;

      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) * strength;
        const y = (e.clientY - (r.top + r.height / 2)) * strength;
        btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        if (inner) {
          inner.style.transform = `translate3d(${(x * 0.35).toFixed(1)}px, ${(y * 0.35).toFixed(1)}px, 0)`;
        }
      });

      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "translate3d(0, 0, 0)";
        if (inner) inner.style.transform = "translate3d(0, 0, 0)";
      });
    });
  }

  // Smooth hero headline & anatomy callout choreography based on scroll progress [0..1]
  function updateHeroStory(p) {
    const fill = document.getElementById("heroProgressFill");
    const stepLabel = document.getElementById("heroStepLabel");
    const cue = document.getElementById("heroScrollCue");
    const callouts = document.getElementById("heroCallouts");
    const slides = document.querySelectorAll(".hero-slide-copy");

    if (fill) fill.style.transform = `scaleX(${Math.max(0.02, p).toFixed(3)})`;
    if (cue) cue.style.opacity = p > 0.08 ? "0" : "1";

    // Subtle anatomy callouts peak during exploded middle phase
    if (callouts) {
      const show = Math.max(0, Math.min(1, (p - 0.3) / 0.16)) * Math.max(0, Math.min(1, (0.94 - p) / 0.14));
      callouts.style.opacity = show.toFixed(3);
    }

    if (reducedMotion) return;

    // Three sequential headlines with crisp overlapping cross-fades
    const windows = [
      { inA: -0.05, inB: 0.0, outA: 0.25, outB: 0.35, label: "01 / Form" },
      { inA: 0.31, inB: 0.42, outA: 0.62, outB: 0.72, label: "02 / Anatomy" },
      { inA: 0.68, inB: 0.79, outA: 1.2, outB: 1.3, label: "03 / Care" },
    ];

    slides.forEach((slide, i) => {
      const w = windows[i];
      let alpha = 0;
      let y = 28;
      if (p >= w.inA && p <= w.outB) {
        if (p < w.inB) {
          const t = w.inB === w.inA ? 1 : (p - w.inA) / (w.inB - w.inA);
          alpha = t;
          y = (1 - t) * 28;
        } else if (p > w.outA) {
          const t = (p - w.outA) / (w.outB - w.outA);
          alpha = 1 - t;
          y = -t * 22;
        } else {
          alpha = 1;
          y = 0;
        }
      }
      slide.style.opacity = alpha.toFixed(3);
      slide.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      if (alpha > 0.5 && stepLabel) stepLabel.textContent = w.label;
    });
  }

  // Loader animation synced to real asset loading
  function createLoaderUI() {
    const loader = document.getElementById("loader");
    const stroke = document.getElementById("loaderToothStroke");
    const pctEl = document.getElementById("loaderPctNum");
    const barFill = document.getElementById("loaderBarFill");
    const spark = document.getElementById("loaderToothSpark");
    const pathLen = stroke ? stroke.getTotalLength() : 460;
    if (stroke) {
      stroke.style.strokeDasharray = String(pathLen);
      stroke.style.strokeDashoffset = String(pathLen);
    }

    let displayed = 0;
    let target = 0;
    let finished = false;

    function paint(val) {
      const clamped = Math.max(0, Math.min(100, Math.round(val)));
      if (pctEl) pctEl.textContent = String(clamped);
      if (barFill) barFill.style.transform = `scaleX(${(clamped / 100).toFixed(3)})`;
      if (stroke) stroke.style.strokeDashoffset = String((pathLen * (1 - clamped / 100)).toFixed(1));
      if (spark && clamped >= 85) spark.classList.add("is-lit");
    }

    function loop() {
      if (finished) return;
      displayed += (target - displayed) * 0.22;
      if (Math.abs(target - displayed) < 0.4) displayed = target;
      paint(displayed);
      if (displayed < 100 || target < 100) {
        rafId = requestAnimationFrame(loop);
      }
    }
    let rafId = requestAnimationFrame(loop);

    return {
      set(fraction) {
        target = Math.max(target, Math.min(98, fraction * 100));
        // Ensure visible progress even if rAF is throttled (e.g., background tab)
        paint(Math.max(displayed, target));
      },
      complete() {
        target = 100;
        return new Promise((resolve) => {
          let resolved = false;
          const finishNow = () => {
            if (resolved) return;
            resolved = true;
            finished = true;
            cancelAnimationFrame(rafId);
            paint(100);
            setTimeout(() => {
              loader?.classList.add("is-done");
              document.documentElement.classList.remove("is-loading");
              document.body.classList.remove("is-loading");
              resolve();
            }, 220);
          };
          const timer = setInterval(() => {
            displayed += (100 - displayed) * 0.36;
            paint(displayed);
            if (displayed >= 97) {
              clearInterval(timer);
              finishNow();
            }
          }, 30);
          setTimeout(() => {
            clearInterval(timer);
            finishNow();
          }, 650);
        });
      },
    };
  }

  function initHeroEntrance() {
    if (reducedMotion || !window.gsap) return;
    gsap.from(".hero-eyebrow, .hero-ctas, .hero-meta-bar", {
      y: 18,
      opacity: 0,
      duration: 0.78,
      stagger: 0.08,
      ease: "power3.out",
      clearProps: "transform,opacity",
    });
  }

  function initNavbarTheme(carouselApi) {
    const navbar = document.getElementById("navbar");
    const treatments = document.getElementById("treatments");
    const navLinks = [...document.querySelectorAll(".nav-link[data-section]")];
    const trackedIds = ["hero", "treatments", "visit", "care-plan", "clinic", "faq"];
    const lightSections = new Set(["care-plan", "doctor", "faq"]);
    if (!navbar || !treatments) return;

    let currentCarouselLight = false;

    function sync() {
      const probeY = 96;
      let activeId = "hero";
      for (const id of trackedIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= probeY && r.bottom > probeY) {
          activeId = id;
          break;
        }
      }

      const inLight =
        (activeId === "treatments" && currentCarouselLight) ||
        lightSections.has(activeId);

      // Check doctor section between clinic and faq too
      const docEl = document.getElementById("doctor");
      const docLight = docEl && docEl.getBoundingClientRect().top <= probeY && docEl.getBoundingClientRect().bottom > probeY;
      navbar.classList.toggle("is-light", inLight || Boolean(docLight));

      navLinks.forEach((lnk) => {
        lnk.classList.toggle("is-active", lnk.dataset.section === activeId);
      });
    }

    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync, { passive: true });
    sync();

    return {
      setCarouselLight(isLight) {
        currentCarouselLight = isLight;
        sync();
      },
    };
  }

  function initScrollEngine() {
    const heroSection = document.getElementById("hero");
    const updateProgressFromScroll = () => {
      if (!heroSection) return;
      const rect = heroSection.getBoundingClientRect();
      const maxScroll = Math.max(1, heroSection.offsetHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / maxScroll));
      window.HeroSequence.setProgress(p);
      updateHeroStory(p);
    };

    // Smooth scrolling via Lenis when available & motion allowed
    let lenis = null;
    if (!reducedMotion && window.Lenis) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.2,
      });
      window.__lenis = lenis;

      if (window.gsap && window.ScrollTrigger) {
        gsap.registerPlugin(ScrollTrigger);
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
      } else {
        function raf(t) {
          lenis.raf(t);
          requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
      }
      lenis.on("scroll", updateProgressFromScroll);
    }

    // Native fallback / extra sync
    window.addEventListener("scroll", updateProgressFromScroll, { passive: true });
    window.addEventListener("resize", updateProgressFromScroll, { passive: true });

    // Smooth anchor navigation
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;
        const target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        if (lenis) {
          lenis.scrollTo(target, { offset: 0, duration: 1.0 });
        } else {
          target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
        }
      });
    });

    // Subtle scroll reveals across sections
    if (!reducedMotion && window.gsap && window.ScrollTrigger) {
      gsap.from(".carousel-top", {
        y: 28,
        opacity: 0,
        duration: 0.75,
        ease: "power3.out",
        scrollTrigger: {
          trigger: "#treatments",
          start: "top 82%",
          once: true,
        },
      });
      document.querySelectorAll(".reveal-up").forEach((el) => {
        gsap.from(el, {
          y: 30,
          opacity: 0,
          duration: 0.78,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });
    }

    updateProgressFromScroll();
  }

  async function boot() {
    hydrateClinicConfig();
    const loader = createLoaderUI();

    let navTheme = null;
    const carouselApi = window.TreatmentCarousel.init({
      onThemeChange: (isLight) => navTheme?.setCarouselLight(isLight),
      onPlanChange: updatePlanBadge,
      onToast: showToast,
    });
    navTheme = initNavbarTheme(carouselApi);
    if (carouselApi) navTheme?.setCarouselLight(carouselApi.getActiveIsLight());

    // Wait for fonts + hero canvas images (capped softly so slow networks never stall loader)
    const canvas = document.getElementById("heroCanvas");
    const heroPromise = window.HeroSequence.init(canvas, (f) => loader.set(f * 0.85));
    const fontsPromise = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    const timeoutGuard = new Promise((res) => setTimeout(res, 4500));

    const mode = await Promise.race([
      Promise.all([heroPromise, fontsPromise]).then(([m]) => m),
      timeoutGuard.then(() => window.HeroSequence.getMode()),
    ]);

    const modeChip = document.getElementById("heroModeChip");
    if (modeChip) {
      modeChip.textContent = mode === "sequence" ? "Sequence Scrub" : "Interactive Layers";
    }

    if (window.Stage2Sections) {
      window.Stage2Sections.init({ onToast: showToast });
    }
    window.addEventListener("careplan:change", (e) => {
      updatePlanBadge(e.detail.items, e.detail.max);
    });
    if (window.CarePlanStore) {
      updatePlanBadge(window.CarePlanStore.get(), window.CarePlanStore.max);
    }

    initScrollEngine();
    initMagneticButtons();
    await loader.complete();
    initHeroEntrance();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
