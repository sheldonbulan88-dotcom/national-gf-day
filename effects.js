'use strict';
/* ============================================================
   FX — Canvas particle engine
   Twinkling starfield · falling rose petals · floating hearts ·
   golden sparkles · mouse sparkle trail · confetti & fireworks
   ============================================================ */
const FX = (function () {
  const bg = document.getElementById('bgCanvas');
  const fx = document.getElementById('fxCanvas');
  const bctx = bg.getContext('2d');
  const fctx = fx.getContext('2d');

  let W = 0, H = 0, DPR = 1;
  let dt = 0, tNow = 0, last = performance.now();

  const stars = [];
  const shooting = [];
  const petals = [];
  const hearts = [];
  const sparks = [];
  const confetti = [];

  let zoom = 1, zoomT = 1, zoomFrom = 1, zoomStart = 0, zoomDur = 1;
  let petalAcc = 0, heartAcc = 0, starAcc = 0, shootTimer = 6;
  let mouseX = -9999, mouseY = -9999, trailAcc = 0;
  let petalCap = 150, heartCap = 28;
  let rate = 1;

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  const PETAL_COLORS = ['#ff4d6d', '#e11d48', '#ff7096', '#ff8fb5', '#c9184a', '#ffb3c6'];
  const HEART_COLORS = ['#ff5c8a', '#ff85a8', '#ffb3c6', '#e11d48', '#ffd1dc'];
  const GOLD = '#ffd98a';
  const SPARK_COLORS = ['#ffd98a', '#fff3d6', '#ffffff', '#ffb3c6'];

  /* ---------------- sprite baking ---------------- */
  const sprCache = {};
  function sprite(key, size, draw) {
    if (!sprCache[key]) {
      const c = document.createElement('canvas');
      c.width = c.height = size * 2;
      const g = c.getContext('2d');
      g.translate(size, size);
      draw(g, size);
      sprCache[key] = c;
    }
    return sprCache[key];
  }

  function heartPath(g, s) {
    g.beginPath();
    g.moveTo(0, 0.3 * s);
    g.bezierCurveTo(-0.62 * s, -0.1 * s, -0.72 * s, -0.4 * s, -0.34 * s, -0.52 * s);
    g.bezierCurveTo(-0.1 * s, -0.58 * s, -0.02 * s, -0.38 * s, 0, -0.28 * s);
    g.bezierCurveTo(0.02 * s, -0.38 * s, 0.1 * s, -0.58 * s, 0.34 * s, -0.52 * s);
    g.bezierCurveTo(0.72 * s, -0.4 * s, 0.62 * s, -0.1 * s, 0, 0.3 * s);
    g.closePath();
  }

  function heartSprite(size, color) {
    return sprite('h' + size + color, size, function (g, s) {
      g.shadowColor = color; g.shadowBlur = s * 0.35;
      g.fillStyle = color; heartPath(g, s * 0.92); g.fill();
      g.shadowBlur = 0;
      g.globalAlpha = 0.4; g.fillStyle = '#fff'; heartPath(g, s * 0.4); g.fill();
      g.globalAlpha = 1;
    });
  }

  function petalSprite(size, color) {
    return sprite('p' + size + color, size, function (g, s) {
      g.shadowColor = color; g.shadowBlur = s * 0.22;
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-0.3 * s, -0.36 * s, -0.44 * s, -0.72 * s, -0.15 * s, -0.94 * s);
      g.bezierCurveTo(-0.03 * s, -1.02 * s, 0.15 * s, -1.02 * s, 0.27 * s, -0.94 * s);
      g.bezierCurveTo(0.58 * s, -0.72 * s, 0.44 * s, -0.36 * s, 0, 0);
      g.closePath(); g.fill();
      g.shadowBlur = 0;
      g.globalAlpha = 0.28; g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(0, -0.06 * s);
      g.bezierCurveTo(-0.14 * s, -0.4 * s, -0.12 * s, -0.7 * s, 0, -0.88 * s);
      g.bezierCurveTo(0.12 * s, -0.7 * s, 0.14 * s, -0.4 * s, 0, -0.06 * s);
      g.closePath(); g.fill();
      g.globalAlpha = 1;
    });
  }

  function starSprite(size, color) {
    return sprite('s' + size + color, size, function (g, s) {
      g.shadowColor = color; g.shadowBlur = s * 0.5;
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, -0.5 * s);
      g.bezierCurveTo(0.08 * s, -0.18 * s, 0.18 * s, -0.08 * s, 0.5 * s, 0);
      g.bezierCurveTo(0.18 * s, 0.08 * s, 0.08 * s, 0.18 * s, 0, 0.5 * s);
      g.bezierCurveTo(-0.08 * s, 0.18 * s, -0.18 * s, 0.08 * s, -0.5 * s, 0);
      g.bezierCurveTo(-0.18 * s, -0.08 * s, -0.08 * s, -0.18 * s, 0, -0.5 * s);
      g.closePath(); g.fill();
      g.shadowBlur = 0;
      g.globalAlpha = 0.7; g.fillStyle = '#fff';
      g.beginPath(); g.arc(0, 0, s * 0.1, 0, TAU); g.fill();
      g.globalAlpha = 1;
    });
  }

  function dotSprite(size, color) {
    return sprite('d' + size + color, size, function (g, s) {
      g.shadowColor = color; g.shadowBlur = s * 0.3;
      g.fillStyle = color;
      g.beginPath(); g.arc(0, 0, s * 0.4, 0, TAU); g.fill();
    });
  }

  function drawImg(img, x, y, rot, alpha, sc) {
    fctx.save();
    fctx.translate(x, y);
    if (rot) fctx.rotate(rot);
    fctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const w = img.width * (sc || 1);
    fctx.drawImage(img, -w / 2, -w / 2, w, w);
    fctx.restore();
  }

  /* ---------------- spawners ---------------- */
  function spawnPetal() {
    const s = rand(16, 30);
    petals.push({
      x: rand(-40, W + 40), y: rand(-H * 0.5, -30),
      vy: rand(26, 68), vx: rand(-14, 14),
      sway: rand(14, 40), swayPh: rand(0, TAU), swaySp: rand(0.6, 1.4),
      rot: rand(0, TAU), vr: rand(-1.6, 1.6),
      s: s, alpha: rand(0.5, 0.95),
      img: petalSprite(s, pick(PETAL_COLORS))
    });
  }

  function spawnHeart() {
    const s = rand(14, 30);
    hearts.push({
      x: rand(W * 0.05, W * 0.95), y: H + rand(20, 80),
      vy: rand(-52, -24), vx: rand(-7, 7),
      sway: rand(10, 26), swayPh: rand(0, TAU), swaySp: rand(0.5, 1.2),
      rot: rand(-0.3, 0.3), vr: rand(-0.4, 0.4),
      s: s, alpha: rand(0.35, 0.8),
      img: heartSprite(s, pick(HEART_COLORS))
    });
  }

  function spawnSpark(x, y, vx, vy, size, life, color) {
    if (sparks.length > 220) return;
    sparks.push({
      x: x, y: y, vx: vx, vy: vy,
      size: size, life: life, max: life,
      img: starSprite(size, color || GOLD)
    });
  }

  /* ---------------- bursts ---------------- */
  function heartBurst(x, y, n, pow, sizeMul) {
    n = n || 40; pow = pow || 1; sizeMul = sizeMul || 1;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(0.15, 1);
      const s = rand(12, 26) * sizeMul;
      hearts.push({
        x: x, y: y,
        vx: Math.cos(a) * v * 300 * pow,
        vy: Math.sin(a) * v * 300 * pow - 60,
        sway: rand(4, 14), swayPh: rand(0, TAU), swaySp: rand(1, 2),
        rot: rand(0, TAU), vr: rand(-2, 2),
        s: s, alpha: 1, gravity: 0.22 * pow, fade: 0.002,
        img: heartSprite(s, pick(HEART_COLORS))
      });
    }
  }

  function sparkBurst(x, y, n, power) {
    n = n || 60; power = power || 1;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(0.2, 1.1) * 260 * power;
      spawnSpark(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(8, 16), rand(0.6, 1.4), pick(SPARK_COLORS));
    }
  }

  function petalBurst(x, y, n) {
    n = n || 120;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(0.2, 1) * 320;
      const s = rand(14, 30);
      petals.push({
        x: x, y: y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
        sway: rand(8, 20), swayPh: rand(0, TAU), swaySp: rand(1, 2.2),
        rot: rand(0, TAU), vr: rand(-3, 3),
        s: s, alpha: rand(0.6, 1), gravity: 0.3, fade: 0.0015,
        img: petalSprite(s, pick(PETAL_COLORS))
      });
    }
  }

  function confettiBurst(x, y, n) {
    n = n || 220;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(0.3, 1.25) * 380;
      const s = rand(8, 18);
      const c = pick([GOLD, '#ff5c8a', '#ff85a8', '#ffffff', '#e11d48', '#ffb3c6']);
      const t = rand(0, 1);
      const piece = t < 0.5
        ? { img: heartSprite(s, c) }
        : t < 0.8
          ? { img: starSprite(s, GOLD) }
          : { img: dotSprite(s, c) };
      confetti.push({
        x: x, y: y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160,
        rot: rand(0, TAU), vr: rand(-4, 4),
        s: s, alpha: 1, gravity: rand(0.26, 0.34), fade: 0.0016,
        img: piece.img
      });
    }
  }

  function fireworks(x, y) {
    heartBurst(x, y, 44, 0.75, 0.8);
    sparkBurst(x, y, 70, 1.1);
  }

  /* ---------------- ambient update ---------------- */
  function updateAmbient() {
    petalAcc += dt; heartAcc += dt; starAcc += dt; shootTimer -= dt;

    if (petalAcc > 0.14 / rate) {
      petalAcc = 0;
      if (petals.length < petalCap) spawnPetal();
    }
    if (heartAcc > 0.9 / rate) {
      heartAcc = 0;
      if (hearts.length < heartCap) spawnHeart();
    }
    if (starAcc > 1.7) {
      starAcc = 0;
      if (sparks.length < 24) {
        spawnSpark(rand(0, W), rand(0, H * 0.7), rand(-4, 4), rand(-16, -6), rand(6, 12), rand(1.2, 2.8));
      }
    }
    if (shootTimer <= 0) {
      shootTimer = rand(5, 10);
      shooting.push({
        x: rand(W * 0.15, W * 0.85), y: rand(H * 0.04, H * 0.3),
        vx: rand(-420, -300), vy: rand(120, 170), life: 1.1
      });
    }
  }

  /* ---------------- draw background ---------------- */
  function drawBg() {
    bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    bctx.clearRect(0, 0, W, H);
    bctx.save();
    bctx.translate(W / 2, H / 2);
    bctx.scale(zoom, zoom);
    bctx.translate(-W / 2, -H / 2);

    const grad = bctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.52, Math.max(W, H) * 0.78);
    grad.addColorStop(0, '#2b0f3a');
    grad.addColorStop(0.55, '#1d0b30');
    grad.addColorStop(1, '#0d0618');
    bctx.fillStyle = grad;
    bctx.fillRect(-W, -H, W * 3, H * 3);

    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const a = (0.25 + 0.75 * Math.abs(Math.sin(tNow * st.tw + st.ph))) * st.a;
      bctx.globalAlpha = a;
      bctx.fillStyle = st.hot ? '#ffe9c9' : '#ffffff';
      bctx.fillRect(st.x, st.y, st.r, st.r);
    }
    bctx.globalAlpha = 1;

    for (let i = shooting.length - 1; i >= 0; i--) {
      const sh = shooting[i];
      sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.life -= dt;
      if (sh.life <= 0) { shooting.splice(i, 1); continue; }
      bctx.strokeStyle = 'rgba(255,240,215,' + Math.max(0, sh.life) * 0.9 + ')';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(sh.x, sh.y);
      bctx.lineTo(sh.x - sh.vx * 0.22, sh.y - sh.vy * 0.22);
      bctx.stroke();
    }
    bctx.restore();
  }

  /* ---------------- draw foreground ---------------- */
  function drawFx() {
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fctx.clearRect(0, 0, W, H);

    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.swayPh += p.swaySp * dt;
      p.rot += p.vr * dt;
      if (p.gravity) p.vy += p.gravity * dt * 60;
      p.x += p.vx * dt + Math.sin(p.swayPh) * p.sway * dt * 0.6;
      p.y += p.vy * dt;
      if (p.fade) p.alpha -= p.fade * dt;
      if (p.y > H + 50 || p.alpha <= 0) { petals.splice(i, 1); continue; }
      drawImg(p.img, p.x, p.y, p.rot, p.alpha, 1);
    }

    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i];
      h.swayPh += h.swaySp * dt;
      h.rot += h.vr * dt;
      if (h.gravity) h.vy += h.gravity * dt * 60;
      h.x += h.vx * dt + Math.sin(h.swayPh) * h.sway * dt * 0.5;
      h.y += h.vy * dt;
      if (h.fade) h.alpha -= h.fade * dt;
      if (h.y < -90 || h.y > H + 130 || h.alpha <= 0) { hearts.splice(i, 1); continue; }
      drawImg(h.img, h.x, h.y, h.rot, h.alpha, 1);
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.vx *= 0.98; s.vy *= 0.98;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      const tw = 0.5 + 0.5 * Math.sin(tNow * 10 + i);
      drawImg(s.img, s.x, s.y, 0, Math.max(0, s.life / s.max) * tw, 1);
    }

    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.rot += c.vr * dt;
      c.vy += (c.gravity || 0) * dt * 60;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.fade) c.alpha -= c.fade * dt;
      if (c.y > H + 60 || c.alpha <= 0) { confetti.splice(i, 1); continue; }
      drawImg(c.img, c.x, c.y, c.rot, c.alpha, 1);
    }

    if (mouseX > -9000) {
      trailAcc += dt;
      if (trailAcc > 0.045) {
        trailAcc = 0;
        spawnSpark(mouseX + rand(-6, 6), mouseY + rand(-6, 6), rand(-8, 8), rand(-8, 8), rand(7, 13), rand(0.5, 1), pick(SPARK_COLORS));
      }
    }
  }

  /* ---------------- main loop ---------------- */
  function frame(now) {
    dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tNow += dt;

    if (zoom !== zoomT) {
      const p = Math.min(1, (tNow - zoomStart) / zoomDur);
      const e = 1 - Math.pow(1 - p, 3);
      zoom = zoomFrom + (zoomT - zoomFrom) * e;
      if (p >= 1) zoom = zoomT;
    }

    updateAmbient();
    drawBg();
    drawFx();
    requestAnimationFrame(frame);
  }

  /* ---------------- lifecycle ---------------- */
  function initStars() {
    stars.length = 0;
    const n = Math.min(240, Math.round((W * H) / 6500));
    for (let i = 0; i < n; i++) {
      stars.push({
        x: rand(0, W), y: rand(0, H),
        r: rand(0.4, 1.9), tw: rand(0.6, 2),
        ph: rand(0, TAU), a: rand(0.35, 1),
        hot: Math.random() < 0.18
      });
    }
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.6);
    W = window.innerWidth; H = window.innerHeight;
    bg.width = Math.round(W * DPR);
    bg.height = Math.round(H * DPR);
    fx.width = Math.round(W * DPR);
    fx.height = Math.round(H * DPR);
    petalCap = W < 600 ? 80 : 150;
    heartCap = W < 600 ? 22 : 30;
    initStars();
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', function (e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });
  document.addEventListener('touchstart', function () {
    mouseX = -9999;
    mouseY = -9999;
  });

  resize();
  requestAnimationFrame(frame);

  /* ---------------- public API ---------------- */
  return {
    setZoom: function (t, dur) {
      zoomFrom = zoom;
      zoomT = t;
      zoomDur = dur || 3;
      zoomStart = tNow;
    },
    heartBurst: heartBurst,
    sparkBurst: sparkBurst,
    petalBurst: petalBurst,
    confettiBurst: confettiBurst,
    fireworks: fireworks,
    bump: function () {
      rate = 2.2;
      petalCap = Math.min(260, petalCap + 60);
      heartCap = Math.min(60, heartCap + 18);
    }
  };
})();
