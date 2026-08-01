'use strict';
/* ============================================================
   Rose — procedural SVG rose & bouquet builder
   A single rose grows, leaves appear, petals unfold layer by
   layer, golden sparkles pop, then a full bouquet forms.
   ============================================================ */
const Rose = (function () {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.getElementById('roseSvg');
  const bouquet = document.getElementById('bouquet');
  const rand = (a, b) => a + Math.random() * (b - a);

  const LAYERS = [
    { grad: 'gOuter', r: 78, n: 7, s: 1.18, rot: 0, stagger: 0.16, dur: 1.5 },
    { grad: 'gMid', r: 55, n: 7, s: 0.94, rot: 25.7, stagger: 0.14, dur: 1.4 },
    { grad: 'gInner', r: 34, n: 6, s: 0.74, rot: 30, stagger: 0.13, dur: 1.3 },
    { grad: 'gCore', r: 18, n: 6, s: 0.53, rot: 60, stagger: 0.11, dur: 1.2 }
  ];

  function el(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  function useE(href, attrs) {
    return el('use', Object.assign({ href: href, 'xlink:href': href }, attrs));
  }

  /* ---------------- rose builder ---------------- */
  function buildRose(cx, cy, scale, opts) {
    opts = opts || {};
    const root = el('g', { transform: 'translate(' + cx + ' ' + cy + ') scale(' + scale + ')' });

    const stemPath = opts.stemD || 'M0,6 C-7,90 7,170 0,252 C-3,300 3,340 0,382';
    const stem = el('path', {
      d: stemPath, fill: 'none', stroke: 'url(#gStem)',
      'stroke-width': 9.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    });
    root.appendChild(stem);

    const leaves = [];
    (opts.leaves !== undefined ? opts.leaves : [
      { dx: 0, dy: 128, rot: -152, s: 1 },
      { dx: 4, dy: 203, rot: -26, s: 0.92 },
      { dx: -4, dy: 274, rot: -158, s: 0.8 }
    ]).forEach(function (L) {
      const w = el('g', { transform: 'translate(' + L.dx + ' ' + L.dy + ') rotate(' + L.rot + ') scale(' + L.s + ')' });
      const u = useE('#leafShape', { class: 'svg-anim leaf' });
      w.appendChild(u);
      root.appendChild(w);
      leaves.push(u);
    });

    const sepals = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 72 + 11;
      const w = el('g', { transform: 'rotate(' + a + ') translate(0,-86) scale(0.72)' });
      const u = useE('#sepalShape', { fill: 'url(#gSepal)', class: 'svg-anim sepal' });
      w.appendChild(u);
      root.appendChild(w);
      sepals.push({ elm: u, angle: a });
    }

    const petals = [];
    (opts.petalLayers || LAYERS).forEach(function (L) {
      const arr = [];
      for (let i = 0; i < L.n; i++) {
        const a = i * (360 / L.n) + L.rot;
        const w = el('g', { transform: 'rotate(' + a + ') translate(0,-' + L.r + ') scale(' + L.s + ')' });
        const u = useE('#petalShape', { fill: 'url(#' + L.grad + ')', class: 'svg-anim petal' });
        w.appendChild(u);
        root.appendChild(w);
        arr.push({ elm: u, angle: a, lay: L });
      }
      petals.push(arr);
    });

    return { root: root, stem: stem, leaves: leaves, sepals: sepals, petals: petals };
  }

  /* ---------------- bouquet assembly ---------------- */
  const glow = el('ellipse', {
    cx: 300, cy: 520, rx: 295, ry: 282,
    fill: 'url(#gGlow)', filter: 'url(#softBlur)'
  });
  gsap.set(glow, { opacity: 0, transformOrigin: '50% 50%' });
  bouquet.appendChild(glow);

  const ferns = [];
  [
    { x: 300, y: 470, rot: -156, s: 1.5 },
    { x: 300, y: 470, rot: -24, s: 1.5 },
    { x: 300, y: 470, rot: 156, s: 1.5 },
    { x: 300, y: 470, rot: 24, s: 1.5 },
    { x: 300, y: 520, rot: -104, s: 1.25 },
    { x: 300, y: 520, rot: 104, s: 1.25 },
    { x: 300, y: 520, rot: -158, s: 1.1 },
    { x: 300, y: 520, rot: 158, s: 1.1 }
  ].forEach(function (sp) {
    const w = el('g', { transform: 'translate(' + sp.x + ' ' + sp.y + ') rotate(' + sp.rot + ') scale(' + sp.s + ')' });
    const u = useE('#leafShape', { class: 'svg-anim fern' });
    w.appendChild(u);
    bouquet.appendChild(w);
    ferns.push(u);
  });

  const sideL = buildRose(188, 505, 0.74);
  const sideR = buildRose(412, 505, 0.74);
  const budL = buildRose(118, 572, 0.46, {
    petalLayers: [LAYERS[2], LAYERS[3]],
    stemD: 'M0,4 C-3,44 3,84 0,128',
    leaves: []
  });
  const budR = buildRose(482, 572, 0.46, {
    petalLayers: [LAYERS[2], LAYERS[3]],
    stemD: 'M0,4 C-3,44 3,84 0,128',
    leaves: []
  });
  const main = buildRose(300, 450, 1.12);
  main.root.setAttribute('id', 'mainRose');

  bouquet.appendChild(sideL.root);
  bouquet.appendChild(sideR.root);
  bouquet.appendChild(budL.root);
  bouquet.appendChild(budR.root);
  bouquet.appendChild(main.root);

  /* ribbon bow */
  const ribbon = el('g', { class: 'svg-anim' });
  [
    'M300,716 C236,678 194,730 226,774 C246,806 292,802 300,756 Z',
    'M300,716 C364,678 406,730 374,774 C354,806 308,802 300,756 Z'
  ].forEach(function (d) {
    ribbon.appendChild(el('path', { d: d, fill: 'url(#gRibbon)' }));
  });
  [
    'M300,752 C282,800 272,850 290,888',
    'M300,752 C318,800 328,850 310,888'
  ].forEach(function (d) {
    ribbon.appendChild(el('path', {
      d: d, fill: 'none', stroke: 'url(#gRibbon)',
      'stroke-width': 13, 'stroke-linecap': 'round'
    }));
  });
  ribbon.appendChild(el('circle', { cx: 300, cy: 740, r: 17, fill: 'url(#gRibbon)' }));
  gsap.set(ribbon, { opacity: 0, scale: 0.7, transformOrigin: '50% 100%' });
  bouquet.appendChild(ribbon);

  /* golden sparkles */
  const sparkles = [];
  function addSparkles(cx, cy, n, rMin, rMax) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 360);
      const r = rand(rMin, rMax);
      const s = rand(0.5, 1);
      const w = el('g', { transform: 'rotate(' + a + ') translate(0,-' + r + ') scale(' + s + ')' });
      const u = useE('#starSparkle', { fill: 'url(#gGold)', class: 'svg-anim sparkle' });
      w.appendChild(u);
      bouquet.appendChild(w);
      sparkles.push(u);
    }
  }
  addSparkles(300, 470, 12, 215, 305);
  addSparkles(188, 505, 5, 130, 190);
  addSparkles(412, 505, 5, 130, 190);

  gsap.set(sparkles, { opacity: 0, scale: 0.4, transformOrigin: '50% 50%' });
  gsap.set(bouquet, { opacity: 0 });

  /* ---------------- bloom timelines ---------------- */
  function buildRoseBloom(rose, off, speed) {
    speed = speed || 1;
    const tl = gsap.timeline();

    const len = rose.stem.getTotalLength();
    gsap.set(rose.stem, { attr: { strokeDasharray: len, strokeDashoffset: len } });
    tl.to(rose.stem, { attr: { strokeDashoffset: 0 }, duration: 1.9 / speed, ease: 'power1.inOut' }, off);

    rose.leaves.forEach(function (lf, i) {
      gsap.set(lf, { scale: 0.12, opacity: 0, transformOrigin: '0% 100%' });
      tl.to(lf, {
        scale: 1, opacity: 1, duration: 0.9 / speed,
        ease: 'back.out(1.6)', transformOrigin: '0% 100%'
      }, off + 0.35 + i * 0.3);
    });

    rose.sepals.forEach(function (sp) {
      gsap.set(sp.elm, { rotation: -sp.angle, scale: 0.3, transformOrigin: '50% 100%' });
      tl.to(sp.elm, {
        rotation: 0, scale: 1, duration: 1.1 / speed,
        ease: 'power3.out', transformOrigin: '50% 100%'
      }, off + 1.35);
    });

    let t = off + 1.35;
    rose.petals.forEach(function (layer) {
      layer.forEach(function (p, i) {
        gsap.set(p.elm, { rotation: -p.angle, scale: 0.14, opacity: 0.95, transformOrigin: '50% 100%' });
        tl.to(p.elm, {
          rotation: 0, scale: 1, opacity: 1,
          duration: p.lay.dur / speed,
          ease: 'back.out(1.5)', transformOrigin: '50% 100%'
        }, t + i * p.lay.stagger);
      });
      t += 0.75;
    });

    return tl;
  }

  const masterTL = gsap.timeline({ paused: true });
  masterTL.to(bouquet, { opacity: 1, duration: 1.2, ease: 'power2.out' }, 0.05);
  masterTL.add(buildRoseBloom(main, 0), 0);
  masterTL.add(buildRoseBloom(sideL, 1.5), 0);
  masterTL.add(buildRoseBloom(sideR, 1.9), 0);
  masterTL.add(buildRoseBloom(budL, 3.3, 1.4), 0);
  masterTL.add(buildRoseBloom(budR, 3.6, 1.4), 0);
  masterTL.to(sparkles, {
    opacity: 1, scale: 1, duration: 1.2, stagger: 0.07,
    ease: 'back.out(1.7)', transformOrigin: '50% 50%'
  }, 5.0);
  masterTL.to(glow, { opacity: 0.8, duration: 1.6, ease: 'sine.inOut' }, 4.8);
  masterTL.to(ribbon, {
    opacity: 1, scale: 1, duration: 1, ease: 'back.out(1.5)', transformOrigin: '50% 100%'
  }, 5.9);

  /* ---------------- ambient loops (after bloom) ---------------- */
  function afterBloom() {
    gsap.to(bouquet, {
      rotation: 2.2, yoyo: true, repeat: -1, duration: 3.4,
      ease: 'sine.inOut', transformOrigin: '50% 100%'
    });
    gsap.to(glow, {
      scale: 1.07, yoyo: true, repeat: -1, duration: 3.2,
      ease: 'sine.inOut', transformOrigin: '50% 50%'
    });
    anime({
      targets: sparkles,
      keyframes: [
        { scale: 1, opacity: 1 },
        { scale: 0.55, opacity: 0.4 },
        { scale: 1, opacity: 1 }
      ],
      duration: function (el, i) { return 1600 + (i % 5) * 380; },
      delay: anime.stagger(140),
      loop: true,
      easing: 'easeInOutSine'
    });
    anime({
      targets: '#roseSvg .leaf, #roseSvg .fern',
      rotate: [0, 0],
      opacity: [1, 0.85, 1],
      duration: 4200,
      delay: anime.stagger(300),
      loop: true,
      easing: 'easeInOutSine'
    });
  }

  return {
    bloomTimeline: function () { return masterTL; },
    afterBloom: afterBloom,
    elements: {
      bouquet: bouquet,
      glow: glow,
      mainRose: main.root
    }
  };
})();
