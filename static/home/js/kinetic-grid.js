(function () {
  "use strict";

  var canvas = document.getElementById("kinetic-grid-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var CELL_SIZE = 55;
  var INFLUENCE_RADIUS = 260;
  var MAX_WARP = 24;
  var DOT_SPACING = 28;
  var LERP_SPEED = 0.08;
  var NODE_BASE_RADIUS = 1.8;
  var NODE_ACTIVE_RADIUS = 3.2;

  var THEMES = {
    dark: {
      bg: "#0e1014",
      dotColor: "rgba(255,255,255,0.045)",
      lineBase: { r: 255, g: 255, b: 255, a: 0.09 },
      lineActive: { r: 74, g: 158, b: 255, a: 0.85 },
      nodeBase: { r: 255, g: 255, b: 255, a: 0.16 },
      nodeActive: { r: 74, g: 158, b: 255, a: 1.0 },
      glow: "74,158,255",
      ripple: "100,180,255"
    },
    light: {
      bg: "#f4f6f7",
      dotColor: "rgba(17,22,24,0.055)",
      lineBase: { r: 17, g: 22, b: 24, a: 0.085 },
      lineActive: { r: 37, g: 99, b: 235, a: 0.72 },
      nodeBase: { r: 17, g: 22, b: 24, a: 0.16 },
      nodeActive: { r: 37, g: 99, b: 235, a: 0.9 },
      glow: "37,99,235",
      ripple: "37,99,235"
    }
  };

  var mouse = { x: -9999, y: -9999 };
  var targetMouse = { x: -9999, y: -9999 };
  var ripples = [];
  var rafId = 0;
  var size = { w: 0, h: 0, dpr: 1 };
  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function lerpN(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(base, active, t) {
    var r = Math.round(lerpN(base.r, active.r, t));
    var g = Math.round(lerpN(base.g, active.g, t));
    var b = Math.round(lerpN(base.b, active.b, t));
    var a = lerpN(base.a, active.a, t);
    return "rgba(" + r + "," + g + "," + b + "," + a.toFixed(3) + ")";
  }

  function currentTheme() {
    var mode = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    return THEMES[mode];
  }

  function getWarpedPoint(gx, gy, col, row, cols, rows) {
    var edgeMargin = 1.5;
    var colPin = Math.min(col / edgeMargin, (cols - 1 - col) / edgeMargin, 1);
    var rowPin = Math.min(row / edgeMargin, (rows - 1 - row) / edgeMargin, 1);
    var pinFactor = colPin * colPin * rowPin * rowPin;

    var dx = gx - mouse.x;
    var dy = gy - mouse.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var proximity = Math.max(0, 1 - dist / INFLUENCE_RADIUS) * pinFactor;

    var rx = 0;
    var ry = 0;
    for (var i = 0; i < ripples.length; i++) {
      var r = ripples[i];
      var rdx = gx - r.x;
      var rdy = gy - r.y;
      var rdist = Math.sqrt(rdx * rdx + rdy * rdy);
      var waveWidth = 55;
      var diff = rdist - r.radius;
      if (Math.abs(diff) < waveWidth) {
        var strength = (1 - Math.abs(diff) / waveWidth) * r.opacity * 18 * pinFactor;
        var angleR = Math.atan2(rdy, rdx);
        var sign = diff < 0 ? -1 : 1;
        rx += Math.cos(angleR) * strength * sign * -1;
        ry += Math.sin(angleR) * strength * sign * -1;
      }
    }

    if (dist < INFLUENCE_RADIUS && dist > 0 && pinFactor > 0) {
      var t = dist / INFLUENCE_RADIUS;
      var eased = t < 0.01 ? 0 : (1 - t) * (1 - t) * Math.min(1, dist / 60);
      var warpAmt = eased * MAX_WARP * pinFactor;
      var angleM = Math.atan2(dy, dx);
      return {
        pt: {
          x: gx - Math.cos(angleM) * warpAmt + rx,
          y: gy - Math.sin(angleM) * warpAmt + ry
        },
        proximity: proximity
      };
    }

    return {
      pt: { x: gx + rx, y: gy + ry },
      proximity: proximity
    };
  }

  function draw(now) {
    var W = size.w;
    var H = size.h;
    if (!W || !H) return;

    var theme = currentTheme();
    ctx.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Base fill
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle dot texture
    ctx.fillStyle = theme.dotColor;
    for (var x = DOT_SPACING / 2; x < W; x += DOT_SPACING) {
      for (var y = DOT_SPACING / 2; y < H; y += DOT_SPACING) {
        ctx.beginPath();
        ctx.arc(x, y, 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Advance click ripples
    for (var i = ripples.length - 1; i >= 0; i--) {
      var rp = ripples[i];
      var age = (now - rp.born) / 1000;
      rp.radius = Math.max(0, age * 400);
      rp.opacity = Math.max(0, 1 - age * 1.2);
      if (rp.opacity <= 0) ripples.splice(i, 1);
    }

    var cols = Math.max(2, Math.ceil(W / CELL_SIZE)) + 1;
    var rows = Math.max(2, Math.ceil(H / CELL_SIZE)) + 1;
    var cellW = W / (cols - 1);
    var cellH = H / (rows - 1);

    var pts = new Array(rows);
    var prox = new Array(rows);

    for (var row = 0; row < rows; row++) {
      pts[row] = new Array(cols);
      prox[row] = new Array(cols);
      for (var col = 0; col < cols; col++) {
        var warped = getWarpedPoint(col * cellW, row * cellH, col, row, cols, rows);
        pts[row][col] = warped.pt;
        prox[row][col] = warped.proximity;
      }
    }

    function drawSeg(p1, p2, pr1, pr2) {
      var avg = (pr1 + pr2) / 2;
      var t = avg * avg * (3 - 2 * avg);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = lerpColor(theme.lineBase, theme.lineActive, t);
      ctx.lineWidth = lerpN(0.8, 1.5, t);
      ctx.stroke();
    }

    ctx.lineCap = "butt";

    for (var rIdx = 0; rIdx < rows; rIdx++) {
      for (var cIdx = 0; cIdx < cols - 1; cIdx++) {
        drawSeg(pts[rIdx][cIdx], pts[rIdx][cIdx + 1], prox[rIdx][cIdx], prox[rIdx][cIdx + 1]);
      }
    }

    for (var cCol = 0; cCol < cols; cCol++) {
      for (var rRow = 0; rRow < rows - 1; rRow++) {
        drawSeg(pts[rRow][cCol], pts[rRow + 1][cCol], prox[rRow][cCol], prox[rRow + 1][cCol]);
      }
    }

    // Intersection nodes + active glow
    for (var nr = 0; nr < rows; nr++) {
      for (var nc = 0; nc < cols; nc++) {
        var p = pts[nr][nc];
        var pr = prox[nr][nc];
        var t = pr * pr * (3 - 2 * pr);
        var radius = lerpN(NODE_BASE_RADIUS, NODE_ACTIVE_RADIUS, t);

        if (t > 0.3) {
          var glowR = radius + lerpN(0, 6, (t - 0.3) / 0.7);
          var grd = ctx.createRadialGradient(p.x, p.y, radius * 0.5, p.x, p.y, glowR);
          grd.addColorStop(0, "rgba(" + theme.glow + "," + (t * 0.3).toFixed(3) + ")");
          grd.addColorStop(1, "rgba(" + theme.glow + ",0)");
          ctx.beginPath();
          ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
          ctx.fillStyle = grd;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = lerpColor(theme.nodeBase, theme.nodeActive, t);
        ctx.fill();
      }
    }

    // Ripple rings
    for (var ri = 0; ri < ripples.length; ri++) {
      var ring = ripples[ri];
      var safeRadius = Math.max(0, ring.radius);
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, safeRadius, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(" + theme.ripple + "," + (ring.opacity * 0.28).toFixed(3) + ")";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function animate(now) {
    mouse.x = lerpN(mouse.x, targetMouse.x, LERP_SPEED);
    mouse.y = lerpN(mouse.y, targetMouse.y, LERP_SPEED);
    draw(now);
    rafId = requestAnimationFrame(animate);
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    if (reducedMotionQuery && reducedMotionQuery.matches) {
      mouse.x = -9999;
      mouse.y = -9999;
      targetMouse.x = -9999;
      targetMouse.y = -9999;
      ripples.length = 0;
      draw(performance.now());
      rafId = 0;
      return;
    }
    if (!document.hidden) {
      rafId = requestAnimationFrame(animate);
    }
  }

  function setSize() {
    var w = window.innerWidth;
    var h = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    size = { w: w, h: h, dpr: dpr };
    if (reducedMotionQuery && reducedMotionQuery.matches) {
      draw(performance.now());
    }
  }

  setSize();
  window.addEventListener("resize", setSize);

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    targetMouse.x = e.clientX;
    targetMouse.y = e.clientY;
    if (mouse.x <= -9000) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }
  });

  document.addEventListener("mouseleave", function () {
    targetMouse.x = -9999;
    targetMouse.y = -9999;
  });

  window.addEventListener("click", function (e) {
    if (reducedMotionQuery && reducedMotionQuery.matches) return;
    ripples.push({
      x: e.clientX,
      y: e.clientY,
      radius: 0,
      opacity: 1,
      born: performance.now()
    });
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      startLoop();
    }
  });

  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (reducedMotionQuery && reducedMotionQuery.matches) {
        draw(performance.now());
      }
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });
  }

  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener("change", startLoop);
  }

  startLoop();
})();
