'use strict';
/* ============================================================
   Music — procedural romantic music engine (Web Audio API)
   Soft piano-ish arpeggios, warm pads, gentle bass and a
   dreamy melody over Cmaj7 · Am7 · Fmaj7 · G7
   ============================================================ */
const Music = (function () {
  let ac = null;
  let master = null;
  let delayBus = null;
  let started = false;
  let muted = false;
  let scheduler = null;
  let nextT = 0;
  let barIdx = 0;

  const BPM = 74;
  const BEAT = 60 / BPM;
  const BAR = BEAT * 4;

  const prog = [0, 0, 1, 1, 2, 2, 3, 3];
  const chords = [
    { tones: [261.63, 329.63, 392.00, 493.88], bass: 130.81 }, // Cmaj7
    { tones: [220.00, 261.63, 329.63, 392.00], bass: 110.00 }, // Am7
    { tones: [174.61, 220.00, 261.63, 329.63], bass: 87.31 },  // Fmaj7
    { tones: [196.00, 246.94, 293.66, 349.23], bass: 98.00 }   // G7
  ];

  // [beat, midi note, duration in beats]
  const mel = [
    [0, 76, 2], [2, 79, 1], [3, 83, 1], [4, 84, 2], [6, 81, 2],
    [8, 79, 1.5], [9.5, 81, 0.5], [10, 77, 1], [11, 76, 1],
    [12, 74, 1.5], [13.5, 72, 0.5], [14, 74, 1], [15, 76, 1],
    [16, 79, 2], [18, 76, 2], [20, 77, 2], [22, 81, 2],
    [24, 74, 1], [25, 76, 1], [26, 79, 1], [27, 83, 1],
    [28, 84, 1], [29, 83, 1], [30, 81, 2]
  ];

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function build() {
    if (ac) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    ac = new Ctx();

    master = ac.createGain();
    master.gain.value = 0;

    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 24;
    comp.ratio.value = 8;
    master.connect(comp);
    comp.connect(ac.destination);

    const dly = ac.createDelay(1.5);
    dly.delayTime.value = BEAT * 1.5;
    const fb = ac.createGain();
    fb.gain.value = 0.32;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2100;
    const wet = ac.createGain();
    wet.gain.value = 0.2;
    dly.connect(fb);
    fb.connect(lp);
    lp.connect(dly);
    dly.connect(wet);
    wet.connect(master);
    delayBus = dly;
  }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  }

  function osc(type, f, t, det) {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = det || 0;
    o.start(t);
    return o;
  }

  /* soft plucked arpeggio — the "piano" */
  function arp(t, tones) {
    const pat = [0, 1, 2, 3, 2, 3, 2, 1];
    for (let i = 0; i < 8; i++) {
      const tt = t + i * BEAT / 2;
      const f = tones[pat[i]] * (pat[i] >= 2 ? 1 : 2);
      const g = ac.createGain();
      env(g, tt, 0.02, 0.055, 0.42);
      const o1 = osc('triangle', f, tt, i * 1.3 - 4);
      const o2 = osc('sine', f, tt, i * 1.3 - 4);
      o1.connect(g);
      o2.connect(g);
      g.connect(master);
      g.connect(delayBus);
    }
  }

  function bassNote(t, f) {
    [0, 2].forEach(function (b) {
      const tt = t + b * BEAT;
      const g = ac.createGain();
      env(g, tt, 0.03, 0.15, BEAT * 1.7);
      const o = osc('sine', f, tt);
      o.connect(g);
      g.connect(master);
    });
  }

  /* warm sustained pad */
  function pad(t, tones, dur) {
    tones.forEach(function (f, i) {
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 740;
      const g = ac.createGain();
      env(g, t, 0.9, 0.02, dur + 0.2);
      const o1 = osc('sawtooth', f, t, i % 2 ? 6 : -6);
      const o2 = osc('sawtooth', f, t, i % 2 ? -8 : 8);
      o1.connect(lp);
      o2.connect(lp);
      lp.connect(g);
      g.connect(master);
    });
  }

  /* gentle vibrato melody */
  function melodyNote(t, f, dur) {
    const vib = ac.createOscillator();
    vib.frequency.value = 5.4;
    const vg = ac.createGain();
    vg.gain.value = 7;
    vib.connect(vg);
    const o1 = osc('sine', f, t);
    const o2 = osc('triangle', f, t);
    vg.connect(o2.detune);
    vib.start(t);
    const g = ac.createGain();
    env(g, t, 0.05, 0.13, 0.4 + dur);
    o1.connect(g);
    o2.connect(g);
    g.connect(master);
    g.connect(delayBus);
    o1.stop(t + dur + 0.6);
    o2.stop(t + dur + 0.6);
    vib.stop(t + dur + 0.6);
  }

  function scheduleBar(t) {
    const ci = prog[barIdx % 8];
    const ch = chords[ci];
    const prev = prog[(barIdx + 7) % 8];

    if (ci !== prev) pad(t, ch.tones, BAR * 2);
    bassNote(t, ch.bass);
    arp(t, ch.tones);

    const barStart = barIdx * BAR;
    for (let i = 0; i < mel.length; i++) {
      const bt = mel[i][0] * BEAT;
      if (bt >= barStart && bt < barStart + BAR) {
        melodyNote(t + (bt - barStart), mtof(mel[i][1]), mel[i][2] * BEAT);
      }
    }
    barIdx++;
  }

  function tick() {
    if (!ac) return;
    while (nextT < ac.currentTime + 0.7) {
      scheduleBar(nextT);
      nextT += BAR;
    }
  }

  return {
    start: function () {
      build();
      if (started) return;
      started = true;
      if (ac.state === 'suspended') ac.resume();
      nextT = ac.currentTime + 0.12;
      barIdx = 0;
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setValueAtTime(master.gain.value, ac.currentTime);
      master.gain.linearRampToValueAtTime(muted ? 0 : 0.8, ac.currentTime + 4);
      scheduler = setInterval(tick, 250);
    },
    toggle: function () {
      if (!started) return;
      muted = !muted;
      const t = ac.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(muted ? 0 : 0.8, t + 0.6);
    },
    isMuted: function () { return muted; },
    isStarted: function () { return started; }
  };
})();
