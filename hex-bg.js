/* Red honeycomb backdrop for the hero. Original 2D-canvas work, no libraries.
   Desktop fine pointers also light the edges nearest the cursor. */
(function () {
  var root = document.querySelector("[data-hex-hero]");
  if (!root) return;
  var canvas = root.querySelector("canvas");
  var cursorCanvas = root.querySelector(".hero-hex-cursor");
  if (!canvas) return;

  var ctx = canvas.getContext("2d", { alpha: true });
  var cursorCtx = cursorCanvas ? cursorCanvas.getContext("2d", { alpha: true }) : ctx;
  if (!ctx || !cursorCtx) return;

  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var dpr = 1;
  var cssW = 0;
  var cssH = 0;
  var radius = 40;
  var base = document.createElement("canvas");
  var baseCtx = base.getContext("2d");
  var cells = [];
  var edges = [];
  var raf = 0;
  var visible = true;
  var resizeTimer = 0;
  var t0 = 0;

  /* Cursor glow: brighter red on edges within ~150–200px, gaussian falloff. */
  var CURSOR_RADIUS = 200;
  var CURSOR_RADIUS_SQ = CURSOR_RADIUS * CURSOR_RADIUS;
  var CURSOR_SIGMA = 82;
  var CURSOR_DENOM = 2 * CURSOR_SIGMA * CURSOR_SIGMA;
  var pointerInside = false;
  var pointerX = 0;
  var pointerY = 0;
  var originX = 0;
  var originY = 0;
  var originValid = false;

  function viewRadius() {
    var w = window.innerWidth;
    if (w < 700) return 56;
    if (w < 1100) return 46;
    return 40;
  }

  function shouldAnimate() {
    return visible && !motion.matches && window.innerWidth >= 700;
  }

  function cursorAllowed() {
    return finePointer.matches && !motion.matches;
  }

  function refreshOrigin() {
    var box = root.getBoundingClientRect();
    originX = box.left;
    originY = box.top;
    originValid = true;
  }

  function buildGrid(width, height, r) {
    var dx = Math.sqrt(3) * r;
    var dy = r * 1.5;
    var cols = Math.ceil(width / dx) + 3;
    var rows = Math.ceil(height / dy) + 3;
    var ox = -dx;
    var oy = -r;
    var list = [];
    var seen = Object.create(null);
    var seam = [];
    var inset = r - 2;
    var row, col, cx, cy, i, a0, a1, x0, y0, x1, y1, key, mx, my;

    for (row = 0; row < rows; row++) {
      for (col = 0; col < cols; col++) {
        cx = Math.round(ox + col * dx + (row % 2 ? dx / 2 : 0));
        cy = Math.round(oy + row * dy);
        list.push(cx, cy);
        for (i = 0; i < 6; i++) {
          a0 = (Math.PI / 3) * i - Math.PI / 6;
          a1 = (Math.PI / 3) * ((i + 1) % 6) - Math.PI / 6;
          x0 = Math.round(cx + inset * Math.cos(a0));
          y0 = Math.round(cy + inset * Math.sin(a0));
          x1 = Math.round(cx + inset * Math.cos(a1));
          y1 = Math.round(cy + inset * Math.sin(a1));
          key = x0 < x1 || (x0 === x1 && y0 < y1)
            ? x0 + "," + y0 + ":" + x1 + "," + y1
            : x1 + "," + y1 + ":" + x0 + "," + y0;
          if (seen[key]) continue;
          seen[key] = 1;
          mx = (x0 + x1) / 2;
          my = (y0 + y1) / 2;
          seam.push(x0, y0, x1, y1, mx, my);
        }
      }
    }
    return { cells: list, edges: seam };
  }

  function paintBase(width, height, r, cellXY) {
    var scale = dpr;
    base.width = Math.round(width * scale);
    base.height = Math.round(height * scale);
    baseCtx.setTransform(scale, 0, 0, scale, 0, 0);
    baseCtx.clearRect(0, 0, width, height);

    var inset = r - 2;
    var i, cx, cy, p, a;
    baseCtx.beginPath();
    for (i = 0; i < cellXY.length; i += 2) {
      cx = cellXY[i];
      cy = cellXY[i + 1];
      a = -Math.PI / 6;
      baseCtx.moveTo(cx + inset * Math.cos(a), cy + inset * Math.sin(a));
      for (p = 1; p < 6; p++) {
        a = (Math.PI / 3) * p - Math.PI / 6;
        baseCtx.lineTo(cx + inset * Math.cos(a), cy + inset * Math.sin(a));
      }
      baseCtx.closePath();
    }
    /* Darker than the slate so the channels read as a thin grid. */
    baseCtx.fillStyle = "rgba(16, 20, 28, 0.72)";
    baseCtx.fill();
    baseCtx.strokeStyle = "rgba(239, 32, 32, 0.09)";
    baseCtx.lineWidth = 1;
    baseCtx.stroke();
  }

  function layout() {
    var box = root.getBoundingClientRect();
    cssW = Math.max(1, Math.round(box.width));
    cssH = Math.max(1, Math.round(box.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    radius = viewRadius();
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (cursorCanvas && cursorCanvas !== canvas) {
      cursorCanvas.width = canvas.width;
      cursorCanvas.height = canvas.height;
      cursorCanvas.style.width = cssW + "px";
      cursorCanvas.style.height = cssH + "px";
      cursorCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    var grid = buildGrid(cssW, cssH, radius);
    cells = grid.cells;
    edges = grid.edges;
    paintBase(cssW, cssH, radius, cells);
    originX = box.left;
    originY = box.top;
    originValid = true;
    t0 = performance.now();
    frame(t0, true);
  }

  function glowAt(mx, my, now) {
    /* Two slow-moving embers plus a global breathe. Original motion, not a port. */
    var t = now / 1000;
    var a = 0.06 * (0.88 + 0.12 * Math.sin(t * 0.45));
    var i, ex, ey, sig, dx, dy, d2;
    for (i = 0; i < 2; i++) {
      ex = cssW * (0.5 + 0.36 * Math.sin(t * (0.21 + i * 0.07) + i * 2.1));
      ey = cssH * (0.46 + 0.30 * Math.cos(t * (0.16 + i * 0.05) + i * 1.4));
      sig = 110 + i * 30;
      dx = mx - ex;
      dy = my - ey;
      d2 = dx * dx + dy * dy;
      a += 0.18 * Math.exp(-d2 / (2 * sig * sig));
    }
    return a > 0.26 ? 0.26 : a;
  }

  function paintGlows(now, animate) {
    var i, x0, y0, x1, y1, mx, my, alpha, wide;
    ctx.beginPath();
    for (i = 0; i < edges.length; i += 6) {
      x0 = edges[i];
      y0 = edges[i + 1];
      x1 = edges[i + 2];
      y1 = edges[i + 3];
      mx = edges[i + 4];
      my = edges[i + 5];
      alpha = animate ? glowAt(mx, my, now) : 0.06;
      if (alpha < 0.04) continue;
      ctx.strokeStyle = "rgba(239, 32, 32, " + alpha + ")";
      ctx.lineWidth = 1;
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      if (alpha > 0.09) {
        wide = (alpha - 0.09) * 10;
        ctx.strokeStyle = "rgba(239, 32, 32, " + (alpha * 0.28) + ")";
        ctx.lineWidth = 2.5 + wide;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }
  }

  /* Batched glow: one path per similar-enough alpha is more work than it's worth;
     the per-edge strokes above stay well under budget for a hero-sized grid. */

  function paintCursorGlow() {
    /* Drawn on a layer above the dark veil so the light actually reads,
       and still underneath the hero text. */
    cursorCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cursorCtx.clearRect(0, 0, cssW, cssH);
    if (!pointerInside || !cursorAllowed()) return;
    var i, x0, y0, x1, y1, mx, my, dx, dy, d2, alpha;
    cursorCtx.lineCap = "round";
    for (i = 0; i < edges.length; i += 6) {
      mx = edges[i + 4];
      my = edges[i + 5];
      dx = mx - pointerX;
      dy = my - pointerY;
      d2 = dx * dx + dy * dy;
      if (d2 > CURSOR_RADIUS_SQ) continue;
      alpha = 0.9 * Math.exp(-d2 / CURSOR_DENOM);
      if (alpha < 0.04) continue;
      x0 = edges[i];
      y0 = edges[i + 1];
      x1 = edges[i + 2];
      y1 = edges[i + 3];
      cursorCtx.strokeStyle = "rgba(255, 72, 64, " + (alpha * 0.55) + ")";
      cursorCtx.lineWidth = 7;
      cursorCtx.beginPath();
      cursorCtx.moveTo(x0, y0);
      cursorCtx.lineTo(x1, y1);
      cursorCtx.stroke();
      cursorCtx.strokeStyle = "rgba(255, 48, 40, " + alpha + ")";
      cursorCtx.lineWidth = 2;
      cursorCtx.beginPath();
      cursorCtx.moveTo(x0, y0);
      cursorCtx.lineTo(x1, y1);
      cursorCtx.stroke();
    }
  }

  function frame(now, once) {
    if (pointerInside && !originValid) refreshOrigin();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.drawImage(base, 0, 0, cssW, cssH);
    paintGlows(now, !once && shouldAnimate() ? true : (once && !shouldAnimate()));
    /* For a static pass (reduced motion / mobile), still drop a soft fixed highlight. */
    if (once && !shouldAnimate()) {
      paintStaticHighlight();
    }
    paintCursorGlow();
  }

  function paintStaticHighlight() {
    var i, x0, y0, x1, y1, mx, my, dx, dy, d2, alpha;
    var ex = cssW * 0.32;
    var ey = cssH * 0.38;
    var sig = 130;
    for (i = 0; i < edges.length; i += 6) {
      x0 = edges[i];
      y0 = edges[i + 1];
      x1 = edges[i + 2];
      y1 = edges[i + 3];
      mx = edges[i + 4];
      my = edges[i + 5];
      dx = mx - ex;
      dy = my - ey;
      d2 = dx * dx + dy * dy;
      alpha = 0.12 * Math.exp(-d2 / (2 * sig * sig));
      if (alpha < 0.03) continue;
      ctx.strokeStyle = "rgba(239, 32, 32, " + alpha + ")";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }

  function loop(now) {
    raf = 0;
    if (!shouldAnimate()) {
      frame(now, true);
      return;
    }
    frame(now, false);
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (shouldAnimate()) raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function poke() {
    if (raf || document.hidden || !visible) return;
    raf = requestAnimationFrame(loop);
  }

  function onResize() {
    originValid = false;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      stop();
      layout();
      start();
    }, 120);
  }

  function onPointerMove(e) {
    if (!cursorAllowed() || e.pointerType === "touch") return;
    if (!originValid) refreshOrigin();
    pointerX = e.clientX - originX;
    pointerY = e.clientY - originY;
    pointerInside = true;
    poke();
  }

  function onPointerLeave() {
    if (!pointerInside) return;
    pointerInside = false;
    poke();
  }

  layout();

  var hero = root.closest(".hero") || root.parentElement;
  if (hero) {
    hero.addEventListener("pointerenter", function () { originValid = false; }, { passive: true });
    hero.addEventListener("pointermove", onPointerMove, { passive: true });
    hero.addEventListener("pointerleave", onPointerLeave, { passive: true });
  }
  window.addEventListener("scroll", function () { originValid = false; }, { passive: true, capture: true });

  var io = new IntersectionObserver(function (entries) {
    visible = !!(entries[0] && entries[0].isIntersecting);
    if (visible) start();
    else { pointerInside = false; stop(); }
  }, { threshold: 0.05 });
  io.observe(root);

  var ro = new ResizeObserver(onResize);
  ro.observe(root);

  window.addEventListener("resize", onResize, { passive: true });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });
  if (typeof motion.addEventListener === "function") {
    motion.addEventListener("change", function () {
      if (motion.matches) pointerInside = false;
      stop();
      layout();
      start();
    });
  }
  if (typeof finePointer.addEventListener === "function") {
    finePointer.addEventListener("change", function () {
      if (!finePointer.matches) pointerInside = false;
      poke();
    });
  }

  start();
})();
