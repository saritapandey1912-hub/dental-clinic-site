/**
 * Hero scroll-scrubbed canvas controller.
 *
 * Mode 1 ("sequence"): If exported WebP frames exist in assets/frames/
 *   (or assets/frames-mobile/ on mobile <= 768px), preloads and scrubs them.
 * Mode 2 ("exploded-layers"): Default mode using hero-start.jpg + the 4
 *   isolated anatomical layer cutouts (enamel, dentin, coral pulp, roots)
 *   over a real-time studio canvas with drifting mint/coral light particles.
 */
(function () {
  const cfg = window.CLINIC_CONFIG.heroSequence;
  const isMobile = () => window.innerWidth <= 768;

  const state = {
    canvas: null,
    ctx: null,
    dpr: 1,
    w: 0,
    h: 0,
    mode: "exploded-layers",
    progress: 0,
    targetProgress: 0,
    mouseX: 0,
    mouseY: 0,
    smoothMX: 0,
    smoothMY: 0,
    rafId: null,
    time: 0,
    frames: [],
    heroStart: null,
    heroEnd: null,
    layers: [],
    particles: [],
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    isHeroVisible: true,
  };

  function pad(num, size) {
    return String(num).padStart(size, "0");
  }

  function frameUrl(dir, index) {
    return `${dir}/${cfg.prefix}${pad(index, cfg.pad)}${cfg.ext}`;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function initParticles() {
    const count = isMobile() ? 22 : 42;
    state.particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.9 + Math.random() * 2.4,
      speed: 0.008 + Math.random() * 0.022,
      drift: (Math.random() - 0.5) * 0.015,
      alpha: 0.14 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      coral: i % 5 === 0,
    }));
  }

  function resize() {
    if (!state.canvas) return;
    const rect = state.canvas.parentElement.getBoundingClientRect();
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.w = Math.max(1, Math.round(rect.width));
    state.h = Math.max(1, Math.round(rect.height));
    state.canvas.width = Math.round(state.w * state.dpr);
    state.canvas.height = Math.round(state.h * state.dpr);
    state.canvas.style.width = `${state.w}px`;
    state.canvas.style.height = `${state.h}px`;
    if (state.reducedMotion) draw(state.progress);
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function computeDrawRect(imgW, imgH, zoom, offsetX, offsetY) {
    // Frame the tooth generously on both desktop widescreen and 390px mobile portrait
    const aspect = imgW / imgH;
    const portrait = state.w < state.h;
    const targetH = portrait ? state.h * 0.72 * zoom : state.h * 0.94 * zoom;
    const targetW = targetH * aspect;
    const maxW = portrait ? state.w * 1.85 * zoom : state.w * 1.15 * zoom;
    const scale = targetW > maxW ? maxW / targetW : 1;
    const drawW = targetW * scale;
    const drawH = targetH * scale;
    const x = (state.w - drawW) * 0.5 + offsetX;
    // Slight upward nudge on mobile so bottom headlines have breathing room
    const baseY = portrait ? state.h * 0.37 : state.h * 0.5;
    const y = baseY - drawH * 0.5 + offsetY;
    return { x, y, w: drawW, h: drawH };
  }

  function drawStudioBackdrop(ctx, p) {
    const { w, h } = state;
    const cx = w * 0.5 + state.smoothMX * 18;
    const cy = (w < h ? h * 0.39 : h * 0.48) + state.smoothMY * 14;
    const outerR = Math.max(w, h) * 0.78;

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerR);
    grad.addColorStop(0, p > 0.4 ? "#105561" : "#0D4A55");
    grad.addColorStop(0.38, "#06343D");
    grad.addColorStop(1, "#031C21");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle warm coral halo that intensifies around the pulp reveal phase
    const coralPulse = smoothstep(0.28, 0.58, p) * (1 - 0.32 * smoothstep(0.82, 1.0, p));
    if (coralPulse > 0.01) {
      const cGrad = ctx.createRadialGradient(cx, cy + h * 0.02, 0, cx, cy + h * 0.02, Math.min(w, h) * 0.42);
      cGrad.addColorStop(0, `rgba(255, 122, 89, ${0.2 * coralPulse})`);
      cGrad.addColorStop(0.5, `rgba(255, 122, 89, ${0.06 * coralPulse})`);
      cGrad.addColorStop(1, "rgba(255, 122, 89, 0)");
      ctx.fillStyle = cGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle luminous mint halo ring behind the molar
    const ringR = Math.min(w, h) * lerp(0.28, 0.37, easeOutCubic(p));
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(127, 224, 201, ${lerp(0.08, 0.16, p)})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles(ctx, p, dt) {
    const { w, h } = state;
    ctx.save();
    for (const pt of state.particles) {
      if (!state.reducedMotion) {
        pt.y -= pt.speed * dt * (1 + p * 0.9);
        pt.x += Math.sin(state.time * 0.6 + pt.phase) * pt.drift * dt;
        if (pt.y < -0.04) {
          pt.y = 1.04;
          pt.x = Math.random();
        }
        if (pt.x < -0.04) pt.x = 1.04;
        if (pt.x > 1.04) pt.x = -0.04;
      }
      const px = pt.x * w + state.smoothMX * (10 + pt.r * 9);
      const py = pt.y * h + state.smoothMY * (8 + pt.r * 7) - p * 36;
      const twinkle = 0.65 + 0.35 * Math.sin(state.time * 1.9 + pt.phase);
      const alpha = pt.alpha * twinkle;
      ctx.beginPath();
      ctx.arc(px, py, pt.r, 0, Math.PI * 2);
      ctx.fillStyle = pt.coral
        ? `rgba(255, 146, 118, ${alpha})`
        : `rgba(167, 240, 222, ${alpha})`;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSequenceFrame(ctx, p) {
    const valid = state.frames.filter(Boolean);
    if (!valid.length) return;
    const idx = Math.min(valid.length - 1, Math.round(p * (valid.length - 1)));
    const img = valid[idx];
    const scale = Math.max(state.w / img.naturalWidth, state.h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (state.w - dw) * 0.5, (state.h - dh) * 0.5, dw, dh);
  }

  function drawFeatheredImage(ctx, img, rect, alpha) {
    if (!img || alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Soft blend of studio photo edges into deep teal radial backdrop
    ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }

  function drawEdgeVignette(ctx, rect) {
    // Seamless dark-teal fade on all 4 edges to erase any photo boundary against #06343D
    const { w, h } = state;
    const edgeL = ctx.createLinearGradient(rect.x, 0, rect.x + rect.w * 0.22, 0);
    edgeL.addColorStop(0, "rgba(4, 34, 41, 1)");
    edgeL.addColorStop(1, "rgba(4, 34, 41, 0)");
    ctx.fillStyle = edgeL;
    ctx.fillRect(0, 0, Math.max(0, rect.x + rect.w * 0.22), h);

    const edgeR = ctx.createLinearGradient(rect.x + rect.w, 0, rect.x + rect.w * 0.78, 0);
    edgeR.addColorStop(0, "rgba(4, 34, 41, 1)");
    edgeR.addColorStop(1, "rgba(4, 34, 41, 0)");
    ctx.fillStyle = edgeR;
    ctx.fillRect(rect.x + rect.w * 0.78, 0, Math.max(0, w - (rect.x + rect.w * 0.78)), h);

    const edgeT = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h * 0.14);
    edgeT.addColorStop(0, "rgba(4, 34, 41, 1)");
    edgeT.addColorStop(1, "rgba(4, 34, 41, 0)");
    ctx.fillStyle = edgeT;
    ctx.fillRect(0, 0, w, Math.max(0, rect.y + rect.h * 0.14));

    const edgeB = ctx.createLinearGradient(0, rect.y + rect.h, 0, rect.y + rect.h * 0.86);
    edgeB.addColorStop(0, "rgba(4, 34, 41, 1)");
    edgeB.addColorStop(1, "rgba(4, 34, 41, 0)");
    ctx.fillStyle = edgeB;
    ctx.fillRect(0, Math.max(0, rect.y + rect.h * 0.86), w, h);
  }

  function makeFeatheredHeroStart(img) {
    // Pre-feather hero-start.jpg with an elliptical alpha mask so its studio backdrop
    // blends invisibly into the real-time radial teal canvas at every aspect ratio.
    const oc = document.createElement("canvas");
    oc.width = img.naturalWidth;
    oc.height = img.naturalHeight;
    const octx = oc.getContext("2d");
    octx.drawImage(img, 0, 0);
    octx.globalCompositeOperation = "destination-in";
    const cx = oc.width * 0.5;
    const cy = oc.height * 0.5;
    const rx = oc.width * 0.36;
    const ry = oc.height * 0.52;
    octx.save();
    octx.translate(cx, cy);
    octx.scale(rx, ry);
    const rg = octx.createRadialGradient(0, 0, 0.52, 0, 0, 1.0);
    rg.addColorStop(0, "rgba(0,0,0,1)");
    rg.addColorStop(0.72, "rgba(0,0,0,0.88)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    octx.fillStyle = rg;
    octx.beginPath();
    octx.arc(0, 0, 1, 0, Math.PI * 2);
    octx.fill();
    octx.restore();
    return oc;
  }

  function drawExplodedMolar(ctx, p) {
    const floatY = state.reducedMotion ? 0 : Math.sin(state.time * 1.15) * 6;
    const baseZoom = lerp(1.0, 1.07, smoothstep(0.0, 0.4, p)) * lerp(1.0, 0.96, smoothstep(0.65, 1.0, p));
    const px = state.smoothMX * 14;
    const py = state.smoothMY * 10 + floatY;

    // 1. Intact molar (0.0 -> 0.40)
    const startAlpha = 1 - smoothstep(0.18, 0.42, p);
    if (state.heroStart && startAlpha > 0.005) {
      const startZoom = baseZoom * lerp(1.0, 1.05, smoothstep(0.0, 0.38, p));
      const rect = computeDrawRect(state.heroStart.width, state.heroStart.height, startZoom, px, py);
      drawFeatheredImage(ctx, state.heroStart, rect, startAlpha);
    }

    // 2. Subtle mint horizontal scan line sweeping down during opening (0.08 -> 0.36)
    const scanT = smoothstep(0.08, 0.36, p);
    const scanAlpha = Math.sin(scanT * Math.PI) * 0.55;
    if (scanAlpha > 0.01 && !state.reducedMotion) {
      const scanY = lerp(state.h * 0.16, state.h * 0.78, scanT);
      const sg = ctx.createLinearGradient(0, scanY - 18, 0, scanY + 18);
      sg.addColorStop(0, "rgba(127, 224, 201, 0)");
      sg.addColorStop(0.5, `rgba(127, 224, 201, ${scanAlpha})`);
      sg.addColorStop(1, "rgba(127, 224, 201, 0)");
      ctx.fillStyle = sg;
      ctx.fillRect(state.w * 0.22, scanY - 18, state.w * 0.56, 36);
    }

    // 3. Separated 4 anatomical layers (0.20 -> 1.0)
    const layersAlpha = smoothstep(0.18, 0.46, p);
    const hasLayers = state.layers.length === 4 && state.layers.every(Boolean);

    if (hasLayers && layersAlpha > 0.005) {
      // Explosion progress: starts tucked closely together, opens dramatically to full exploded alignment
      const exp = easeOutCubic(smoothstep(0.22, 0.76, p));
      const settle = smoothstep(0.76, 1.0, p);
      // Individual vertical offsets relative to layer height (in % of drawH)
      const layerOffsets = [
        lerp(0.11, -0.045, exp) - settle * 0.012, // Enamel cap lifts upward
        lerp(0.035, -0.012, exp),                 // Dentin gently separates
        lerp(-0.025, 0.012, exp),                 // Glowing coral pulp opens in center
        lerp(-0.105, 0.048, exp) + settle * 0.01, // Sculpted roots descend cleanly
      ];
      // Subtle differential parallax depth per layer on mouse move
      const parallaxScale = [1.35, 1.05, 0.85, 1.2];
      // Gentle breathing wobble when fully opened
      const breathe = [1.0, -0.6, 0.4, -0.9];

      // Draw from bottom (roots) to top (enamel cap) for crisp anatomical layering
      const order = [3, 2, 1, 0];
      for (const i of order) {
        const img = state.layers[i];
        const dyPx = layerOffsets[i] * (state.w < state.h ? state.h * 0.7 : state.h * 0.92);
        const microFloat = state.reducedMotion ? 0 : Math.sin(state.time * 1.25 + i * 0.85) * 3.5 * exp * breathe[i];
        const rect = computeDrawRect(
          img.naturalWidth,
          img.naturalHeight,
          baseZoom * lerp(0.95, 1.0, exp),
          px * parallaxScale[i],
          py * (0.7 + 0.3 * parallaxScale[i]) + dyPx + microFloat
        );

        // Add subtle glowing aura right behind Layer 3 (coral pulp chamber)
        if (i === 2) {
          const glow = smoothstep(0.32, 0.65, p) * (0.78 + 0.22 * Math.sin(state.time * 2.2));
          ctx.save();
          const gx = rect.x + rect.w * 0.5;
          const gy = rect.y + rect.h * 0.55;
          const pg = ctx.createRadialGradient(gx, gy, 0, gx, gy, rect.h * 0.22);
          pg.addColorStop(0, `rgba(255, 122, 89, ${0.34 * glow})`);
          pg.addColorStop(1, "rgba(255, 122, 89, 0)");
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(gx, gy, rect.h * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = layersAlpha;
        ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
        ctx.restore();
      }
    } else if (state.heroEnd && layersAlpha > 0.005) {
      // Fallback straight cross-fade to hero-end.jpg if layers aren't present
      const rect = computeDrawRect(state.heroEnd.naturalWidth, state.heroEnd.naturalHeight, baseZoom, px, py);
      drawFeatheredImage(ctx, state.heroEnd, rect, layersAlpha);
    }
  }

  function draw(p, dt = 0.016) {
    const ctx = state.ctx;
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    if (state.mode === "sequence") {
      drawSequenceFrame(ctx, p);
    } else {
      drawStudioBackdrop(ctx, p);
      drawParticles(ctx, p, dt);
      drawExplodedMolar(ctx, p);
    }

    ctx.restore();
  }

  function tick(now) {
    const dt = Math.min(0.05, ((now - (tick.last || now)) / 1000) || 0.016);
    tick.last = now;
    state.time += dt;

    if (state.isHeroVisible) {
      // Smooth exponential damping for silky scroll scrubbing
      state.progress = lerp(state.progress, state.targetProgress, 0.14);
      state.smoothMX = lerp(state.smoothMX, state.mouseX, 0.07);
      state.smoothMY = lerp(state.smoothMY, state.mouseY, 0.07);
      draw(state.progress, dt);
    }

    state.rafId = requestAnimationFrame(tick);
  }

  async function probeFrameSequence() {
    if (!cfg.enabled) return false;
    const dir = isMobile() ? cfg.mobileDir : cfg.desktopDir;
    const count = isMobile() ? cfg.mobileCount : cfg.desktopCount;
    const firstUrl = frameUrl(dir, 1);
    try {
      const res = await fetch(firstUrl, { method: "HEAD" });
      if (!res.ok) return false;
      const type = res.headers.get("content-type") || "";
      if (!type.includes("image")) return false;
      return { dir, count };
    } catch {
      return false;
    }
  }

  async function init(canvas, onProgress) {
    state.canvas = canvas;
    state.ctx = canvas.getContext("2d", { alpha: false });
    initParticles();
    resize();

    // Check if an optional Step 2 video WebP sequence has been dropped in
    const seq = await probeFrameSequence();
    if (seq) {
      state.mode = "sequence";
      const firstBatch = [];
      for (let i = 1; i <= seq.count; i++) {
        firstBatch.push(i);
      }
      let loaded = 0;
      const promises = firstBatch.map((idx) =>
        loadImage(frameUrl(seq.dir, idx)).then((img) => {
          state.frames[idx - 1] = img;
          loaded += 1;
          if (onProgress) onProgress(loaded / seq.count);
        })
      );
      await Promise.all(promises);
    } else {
      state.mode = "exploded-layers";
      const urls = [
        "assets/images/hero-start.jpg",
        "assets/images/hero-end.jpg",
        "assets/images/hero-layers/layer-1.webp",
        "assets/images/hero-layers/layer-2.webp",
        "assets/images/hero-layers/layer-3.webp",
        "assets/images/hero-layers/layer-4.webp",
      ];
      let loaded = 0;
      const imgs = await Promise.all(
        urls.map((u) =>
          loadImage(u).then((img) => {
            loaded += 1;
            if (onProgress) onProgress(loaded / urls.length);
            return img;
          })
        )
      );
      state.heroStart = imgs[0] ? makeFeatheredHeroStart(imgs[0]) : null;
      state.heroEnd = imgs[1];
      state.layers = imgs.slice(2);
    }

    // Track visibility so canvas sleeps when scrolled far below hero
    const observer = new IntersectionObserver(
      (entries) => {
        state.isHeroVisible = entries[0].isIntersecting;
      },
      { threshold: 0 }
    );
    observer.observe(canvas.parentElement);

    // Subtle pointer parallax on non-touch desktops
    if (!state.reducedMotion && window.matchMedia("(pointer: fine)").matches) {
      window.addEventListener(
        "pointermove",
        (e) => {
          state.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
          state.mouseY = (e.clientY / window.innerHeight) * 2 - 1;
        },
        { passive: true }
      );
    }

    window.addEventListener("resize", resize, { passive: true });
    draw(state.reducedMotion ? 0.56 : 0, 0.016);
    if (!state.reducedMotion) {
      state.rafId = requestAnimationFrame(tick);
    }
    return state.mode;
  }

  function setProgress(p) {
    state.targetProgress = clamp01(p);
    // Immediate redraw if reduced motion OR if rAF is throttled (e.g., background WebView)
    const rafStale = !tick.last || performance.now() - tick.last > 120;
    if (state.reducedMotion || rafStale) {
      state.progress = state.targetProgress;
      draw(state.progress, 0.016);
    }
  }

  window.HeroSequence = {
    init,
    setProgress,
    getMode: () => state.mode,
    renderOnce: () => draw(state.progress, 0.016),
  };
})();
