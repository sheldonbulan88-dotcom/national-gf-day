'use strict';
/* ============================================================
   main — experience orchestration
   ✨ Change HER_NAME below to her real name.
   ============================================================ */
const HER_NAME = 'My Love';

(function () {
  const $ = (id) => document.getElementById(id);

  const intro = $('stage-intro');
  const introCard = $('introCard');
  const clickMe = $('clickMe');
  const roseStage = $('stage-rose');
  const messageCard = $('messageCard');
  const typewriter = $('typewriter');
  const messageSign = document.querySelector('.message-sign');
  const ending = $('endingOverlay');
  const hugMe = $('hugMe');
  const finale = $('finaleOverlay');
  const musicBtn = $('musicBtn');
  const musicIcon = $('musicIcon');
  const flash = $('flash');
  const preloader = $('preloader');

  $('herName').textContent = HER_NAME;

  const rand = (a, b) => a + Math.random() * (b - a);

  gsap.set(roseStage, { opacity: 0 });

  let started = false;
  let hugged = false;
  let typing = false;
  let skipped = false;
  let typingDone = false;
  let userScrolled = false;
  let tid = null;

  /* ---------------- preloader ---------------- */
  function hidePreloader() {
    if (!preloader) return;
    preloader.classList.add('done');
    setTimeout(function () { preloader.style.display = 'none'; }, 900);
  }
  window.addEventListener('load', function () {
    setTimeout(hidePreloader, 900);
  });
  setTimeout(hidePreloader, 2800);

  /* ---------------- intro entrance ---------------- */
  gsap.timeline({ delay: 0.15 })
    .fromTo(introCard, { opacity: 0, y: 60, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 1.3, ease: 'power3.out' })
    .fromTo('.card-eyebrow', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, '-=0.9')
    .fromTo('.title', { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 1.1, ease: 'back.out(1.4)' }, '-=0.6')
    .fromTo('.subtitle', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8 }, '-=0.5')
    .fromTo('.for', { opacity: 0, letterSpacing: '0.6em' }, { opacity: 1, letterSpacing: '0.42em', duration: 0.9 }, '-=0.6')
    .fromTo('.hername', { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 1, ease: 'back.out(1.6)' }, '-=0.5')
    .fromTo('#clickMe', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.7)' }, '-=0.5')
    .fromTo('.card-hint', { opacity: 0 }, { opacity: 1, duration: 0.8 }, '-=0.4');

  anime({
    targets: '#introCard',
    translateY: [0, -9, 0],
    duration: 5200,
    loop: true,
    easing: 'easeInOutSine'
  });

  anime({
    targets: '#clickMe',
    scale: [1, 1.05, 1],
    duration: 2000,
    loop: true,
    easing: 'easeInOutSine'
  });

  gsap.set([ending, finale], { autoAlpha: 0 });

  /* ---------------- music button ---------------- */
  musicBtn.addEventListener('click', function () {
    if (!Music.isStarted()) {
      gsap.fromTo(musicBtn, { scale: 1 }, { scale: 1.15, duration: 0.3, yoyo: true, repeat: 1, ease: 'power2.out' });
      return;
    }
    Music.toggle();
    musicIcon.textContent = Music.isMuted() ? '🔇' : '🔊';
  });
  musicBtn.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') musicBtn.click();
  });

  /* ---------------- click me : ripple + journey ---------------- */
  clickMe.addEventListener('click', function (e) {
    if (started) return;
    const r = clickMe.getBoundingClientRect();
    const x = (e.clientX || r.left + r.width / 2) - r.left;
    const y = (e.clientY || r.top + r.height / 2) - r.top;
    const rip = document.createElement('span');
    rip.className = 'ripple';
    rip.style.left = x + 'px';
    rip.style.top = y + 'px';
    clickMe.appendChild(rip);
    gsap.fromTo(rip, { scale: 0, opacity: 0.6 }, {
      scale: 22, opacity: 0, duration: 0.9, ease: 'power2.out',
      onComplete: function () { rip.remove(); }
    });
    startExperience();
  });

  function startExperience() {
    started = true;
    Music.start();
    anime.remove('#introCard');
    anime.remove('#clickMe');

    const cw = window.innerWidth / 2;
    const ch = window.innerHeight / 2;

    gsap.timeline()
      .to(introCard, { y: -70, scale: 0.92, opacity: 0, duration: 0.8, ease: 'power2.in' }, 0)
      .to('.card-hint', { opacity: 0, duration: 0.3 }, 0)
      .to(flash, { opacity: 0.9, duration: 0.2, ease: 'power2.in' }, 0.5)
      .to(flash, { opacity: 0, duration: 1.0, ease: 'power2.out' }, 0.7)
      .add(function () { FX.sparkBurst(cw, ch, 150, 1.2); }, 0.8)
      .add(function () { FX.heartBurst(cw, ch, 42, 1); }, 0.95)
      .to(intro, { opacity: 0, duration: 0.5 }, 0)
      .add(function () {
        intro.style.display = 'none';
        window.scrollTo(0, 0);
      }, 0.62)
      .fromTo(roseStage, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power3.out' }, 0.7)
      .fromTo('.bloom-heading', { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out' }, 1.3)
      .add(function () {
        FX.setZoom(1.14, 3.5);
        const bt = Rose.bloomTimeline();
        bt.eventCallback('onComplete', afterBloom);
        bt.play();
        const p = rosePoint();
        FX.heartBurst(p.x, p.y, 26, 0.8, 0.8);
        FX.sparkBurst(p.x, p.y, 60, 0.9);
      }, 1.2);
  }

  function rosePoint() {
    const r = Rose.elements.mainRose.getBoundingClientRect();
    if (!r.width) return { x: window.innerWidth / 2, y: window.innerHeight * 0.5 };
    return {
      x: r.left + r.width * 0.5,
      y: r.top + r.height * 0.51
    };
  }

  /* ---------------- after the rose blooms ---------------- */
  function afterBloom() {
    Rose.afterBloom();
    const p = rosePoint();
    FX.heartBurst(p.x, p.y, 60, 0.9, 0.9);
    FX.sparkBurst(p.x, p.y, 90, 1.1);
    setTimeout(beginMessage, 1300);
  }

  /* ---------------- love message : typewriter ---------------- */
  const PARAS = [
    "Happy National Girlfriend's Day, My Love ❤️",
    'Every moment with you makes my life brighter. Your smile is my favorite view. Your voice is my favorite sound. Your love is my greatest blessing.',
    'Thank you for always staying beside me, for making ordinary days feel special, and for loving me in ways words can never fully explain.',
    'You are my happiness, my peace, my best friend, and the most beautiful part of my life.',
    'No matter where life takes us, I promise to always choose you, support you, care for you, and love you with all my heart.',
    'I hope this little surprise reminds you how incredibly important you are to me.',
    'I love you today, tomorrow, and forever.',
    "❤️ Happy National Girlfriend's Day, My Beautiful Love. ❤️"
  ];

  PARAS.forEach(function (txt, i) {
    const p = document.createElement('p');
    p.className = 'msg-p' + (i === 0 ? ' msg-greet' : '') + (i === PARAS.length - 1 ? ' msg-last' : '');
    typewriter.appendChild(p);
  });

  gsap.set(messageCard, { opacity: 0, y: 80 });
  gsap.set(messageSign, { opacity: 0 });

  function beginMessage() {
    gsap.to(messageCard, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' });
    messageCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(function () { startTyping(); }, 500);
  }

  let pi = 0;
  let ci = 0;
  const SPEED = 24;
  let typingStartedAt = 0;

  function startTyping() {
    typing = true;
    typingStartedAt = Date.now();
    tick();
  }

  function tick() {
    if (!typing || skipped) return;
    const p = typewriter.children[pi];
    const txt = PARAS[pi];

    if (ci === 0) {
      p.classList.add('active');
      ensureVisible(p);
    }

    if (ci < txt.length) {
      const ch = txt.charAt(ci);
      p.textContent = txt.slice(0, ci + 1);
      ci++;
      const pause = '.!?'.indexOf(ch) >= 0 ? 190 : (',;'.indexOf(ch) >= 0 ? 95 : 0);
      tid = setTimeout(tick, SPEED + pause);
    } else {
      ci = 0;
      pi++;
      if (pi >= PARAS.length) {
        finishTyping();
        return;
      }
      tid = setTimeout(tick, 560);
    }
  }

  function ensureVisible(p) {
    if (userScrolled) return;
    const r = p.getBoundingClientRect();
    if (r.top < 70 || r.bottom > window.innerHeight - 60) {
      p.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function skipTyping() {
    if (!typing || typingDone) return;
    if (Date.now() - typingStartedAt < 5000) return;
    skipped = true;
    clearTimeout(tid);
    for (let i = 0; i < PARAS.length; i++) {
      const p = typewriter.children[i];
      p.textContent = PARAS[i];
      p.classList.add('active');
    }
    finishTyping();
  }

  messageCard.addEventListener('click', skipTyping);
  messageCard.addEventListener('touchstart', function () { userScrolled = true; }, { passive: true });

  function finishTyping() {
    typing = false;
    typingDone = true;
    clearTimeout(tid);
    const last = typewriter.children[PARAS.length - 1];
    if (last) last.classList.add('active');
    gsap.to(messageSign, { opacity: 1, duration: 1, delay: 0.4 });
    setTimeout(showEnding, 1300);
  }

  window.addEventListener('wheel', function () { userScrolled = true; }, { passive: true });

  /* ---------------- ending : glowing heart + hug me ---------------- */
  function showEnding() {
    ending.classList.add('show');
    gsap.fromTo('#bigHeart', { scale: 0.6, opacity: 0 }, {
      scale: 1, opacity: 1, duration: 1.5, ease: 'back.out(1.6)'
    });
    gsap.fromTo('.ending-text', { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power2.out', delay: 0.4 });
    gsap.fromTo(hugMe, { opacity: 0, scale: 0.7 }, {
      opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.6)', delay: 0.5
    });

    anime({
      targets: '#bigHeart',
      keyframes: [
        { scale: 1 },
        { scale: 1.07 },
        { scale: 1 }
      ],
      duration: 1100,
      delay: 1600,
      loop: true,
      easing: 'easeInOutSine'
    });
    anime({
      targets: '#hugMe',
      scale: [1, 1.06, 1],
      duration: 1700,
      delay: 1500,
      loop: true,
      easing: 'easeInOutSine'
    });
  }

  /* ---------------- hug me : the finale ---------------- */
  hugMe.addEventListener('click', function () {
    if (hugged) return;
    hugged = true;
    hugFinale();
  });

  function hugFinale() {
    const cw = window.innerWidth / 2;
    const ch = window.innerHeight / 2;

    FX.confettiBurst(cw, ch, 240);
    FX.heartBurst(cw, ch, 160, 1.4);
    FX.petalBurst(cw, ch * 0.55, 260);
    FX.sparkBurst(cw, ch, 220, 1.3);
    FX.petalBurst(cw, window.innerHeight + 60, 120);

    for (let i = 0; i < 9; i++) {
      setTimeout(function () {
        FX.fireworks(rand(0.15, 0.85) * window.innerWidth, rand(0.15, 0.55) * window.innerHeight);
      }, 380 + i * 620);
    }

    gsap.to(Rose.elements.glow, {
      opacity: 1, scale: 1.18, duration: 1.1,
      yoyo: true, repeat: 3, ease: 'sine.inOut'
    });

    gsap.timeline()
      .to(ending, { autoAlpha: 0, duration: 0.7, ease: 'power2.in' })
      .to(finale, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' }, 0.25)
      .fromTo('.finale-roses', { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.9 }, 0.5)
      .fromTo('.finale-title', { opacity: 0, scale: 0.78, y: 30 }, {
        opacity: 1, scale: 1, y: 0, duration: 1.5, ease: 'back.out(1.5)'
      }, 0.6)
      .fromTo('.finale-sub', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1.1 }, 1.0)
      .fromTo('.finale-note', { opacity: 0 }, { opacity: 1, duration: 1.2 }, 1.3);

    FX.bump();

    const fw = window.setInterval(function () {
      if (document.hidden) return;
      FX.heartBurst(rand(0.12, 0.88) * window.innerWidth, rand(0.1, 0.5) * window.innerHeight, 16, 0.55, 0.7);
    }, 1500);
    const fs = window.setInterval(function () {
      if (document.hidden) return;
      FX.sparkBurst(rand(0.15, 0.85) * window.innerWidth, rand(0.12, 0.4) * window.innerHeight, 14, 0.8);
    }, 800);
    window.__finaleTimers = [fw, fs];
  }
})();
