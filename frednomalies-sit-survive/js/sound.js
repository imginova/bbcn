/* =====================================================================
   sound.js: every SOUND, made by code with the Web Audio API.

   There are no sound files. Each sound is built from two ingredients:
     tone()   a note: a wave at some frequency (how high it is)
     noise()  a hiss of random static, shaped by a filter
   Browsers only allow sound after the player clicks or presses a key,
   so sfx.init() is called on the first click or key press.
   ===================================================================== */

const sfx = {
  ctx: null,       // the audio engine (an AudioContext), made on the first click
  out: null,       // everything plays into this, so mute is one switch
  muted: store.get('muted', false),

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;   // a very old browser: the game still works, just silently
    this.ctx = new AC();
    this.out = this.ctx.createGain();
    this.out.gain.value = this.muted ? 0 : 0.7;
    this.out.connect(this.ctx.destination);
  },
  setMuted(m) {
    this.muted = m;
    store.set('muted', m);
    if (this.out) this.out.gain.value = m ? 0 : 0.7;
  },
  // A hidden tab puts the engine to sleep (a running engine keeps working even when silent).
  sleep() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); },
  wake() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },

  // ---------- the two ingredients ----------
  // A note. `type` is the wave's shape: 'sine' (soft), 'square' (buzzy), 'sawtooth' (harsh),
  // 'triangle' (in between). `slide` makes the note bend to another frequency by its end.
  // `pan` is -1 (left speaker) to 1 (right). `delay` starts it a little later.
  tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, pan = 0, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), amp = this.ctx.createGain(), p = this.ctx.createStereoPanner();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + dur);
    // The volume jumps up fast and fades out, so notes don't click.
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    p.pan.value = pan;
    osc.connect(amp).connect(p).connect(this.out);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  },
  // A hiss. `freq` is where the filter lets the noise through ("bandpass"), so low = rumble, high = hiss.
  noise(dur, { vol = 0.2, freq = 1000, q = 1, pan = 0, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.ceil(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(), filt = this.ctx.createBiquadFilter();
    const amp = this.ctx.createGain(), p = this.ctx.createStereoPanner();
    src.buffer = buf;
    filt.type = 'bandpass'; filt.frequency.value = freq; filt.Q.value = q;
    amp.gain.setValueAtTime(vol, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    p.pan.value = pan;
    src.connect(filt).connect(amp).connect(p).connect(this.out);
    src.start(t);
  },


  // ---------- the game's sounds ----------
  cam() { this.tone(1400, 0.05, { type: 'square', vol: 0.05 }); this.noise(0.12, { vol: 0.05, freq: 3000 }); },   // switching cameras
  monitor(up) { this.tone(up ? 500 : 700, 0.12, { type: 'triangle', vol: 0.08, slide: up ? 900 : 300 }); },
  gogglesOn() { this.tone(300, 0.4, { type: 'sine', vol: 0.12, slide: 2200 }); },     // a rising whine
  gogglesOff() { this.tone(1800, 0.25, { type: 'sine', vol: 0.08, slide: 200 }); },
  gogglesDead() { this.tone(400, 0.5, { type: 'square', vol: 0.06, slide: 60 }); },    // the battery ran out
  // The camera's infrared setting clicking on (a low buzz rising) or off.
  infrared(on) { this.tone(on ? 200 : 900, 0.2, { type: 'square', vol: 0.04, slide: on ? 900 : 200 }); },
  // A correct report: a happy little "ding-ding!" and the hiss of the anomaly going back in.
  reported() {
    this.tone(880, 0.15, { type: 'triangle', vol: 0.15 });
    this.tone(1320, 0.3, { type: 'triangle', vol: 0.15, delay: 0.12 });
    this.noise(0.6, { vol: 0.08, freq: 600, delay: 0.05 });
  },
  wrong() { this.tone(140, 0.45, { type: 'sawtooth', vol: 0.14 }); this.tone(147, 0.45, { type: 'sawtooth', vol: 0.1 }); },   // a buzzer
  refuse() { this.tone(300, 0.1, { type: 'square', vol: 0.05 }); },                     // "can't do that"
  hour() { [660, 880].forEach((f, i) => this.tone(f, 0.5, { type: 'sine', vol: 0.08, delay: i * 0.3 })); },   // the clock chime
  // The low, uneasy hum of an OBVIOUS anomaly on the camera you're watching.
  hum() { this.tone(55, 1.6, { type: 'sawtooth', vol: 0.06 }); this.tone(58, 1.6, { type: 'sine', vol: 0.08 }); },
  // A new anomaly somewhere: a faint wobble you might not even notice.
  spawn() { this.tone(220, 0.8, { type: 'sine', vol: 0.03, slide: 207 }); },
  // An anomalee coming out Backstage: a deep groan of metal.
  emerge() { this.tone(80, 1.4, { type: 'sawtooth', vol: 0.08, slide: 50 }); this.noise(1.0, { vol: 0.05, freq: 250, q: 3 }); },
  // A heavy footstep: a deep thud and a metal clank. `vol` 0 to 1, `pan` -1 left to 1 right.
  stomp(vol, pan = 0) {
    this.tone(70, 0.3, { type: 'sine', vol: 0.35 * vol, slide: 45, pan });
    this.noise(0.15, { vol: 0.25 * vol, freq: 180, pan });
    this.tone(900, 0.08, { type: 'square', vol: 0.03 * vol, delay: 0.05, pan });
  },
  // The Freddy anomalee coming for you: a metal rattle (loose parts shaking), louder as he gets closer,
  // from the right.
  rattle(vol, pan = 0.8) {
    for (let i = 0; i < 6; i++) {
      this.noise(0.05, { vol: 0.18 * vol, freq: rand(1800, 3200), q: 10, pan, delay: i * 0.06 });
      this.tone(rand(500, 800), 0.05, { type: 'square', vol: 0.025 * vol, pan, delay: i * 0.06 });
    }
  },
  // Freddy: a deep, slow "ho, ho, ho" laugh (he's out).
  laugh() { [0, 0.35, 0.7].forEach(d => this.tone(110, 0.3, { type: 'sawtooth', vol: 0.12, slide: 80, delay: d })); },
  // Bonnie: one out-of-tune guitar twang (he's out).
  twang() { this.tone(196, 0.9, { type: 'sawtooth', vol: 0.1, slide: 185 }); this.tone(294, 0.7, { type: 'square', vol: 0.04, slide: 280 }); },
  // Chica: pots and pans clattering (she's out). `pan` -1 left to 1 right.
  clatter(vol = 1, pan = 0) {
    for (let i = 0; i < 4; i++) {
      this.noise(0.1, { vol: 0.2 * vol, freq: rand(2500, 5000), q: 8, pan, delay: i * 0.09 });
      this.tone(rand(1200, 2400), 0.12, { type: 'square', vol: 0.03 * vol, pan, delay: i * 0.09 });
    }
  },
  // The Foxy anomalee charging down a hall: fast running footsteps, getting louder, from that side.
  dash(pan) {
    for (let i = 0; i < 12; i++) {
      const vol = 0.25 + 0.06 * i, delay = i * 0.22;
      this.tone(80, 0.15, { type: 'sine', vol: 0.3 * vol, slide: 50, pan, delay });
      this.noise(0.08, { vol: 0.2 * vol, freq: 220, pan, delay });
    }
  },
  // ...and banging on a shut door: three heavy metal bangs.
  bang(pan) {
    [0, 0.25, 0.5].forEach(d => {
      this.noise(0.25, { vol: 0.45, freq: 220, pan, delay: d });
      this.tone(95, 0.3, { type: 'square', vol: 0.12, slide: 60, pan, delay: d });
    });
  },
  // The BB anomalee: a high, bouncy "ha-ha-ha-ha!" kid's laugh (he's out, and every laugh after that).
  giggle() { [0, 0.13, 0.26, 0.39, 0.52].forEach((d, i) => this.tone(620 + 40 * (i % 2), 0.11, { type: 'triangle', vol: 0.13, slide: 520, delay: d })); },
  // Something stepping into a doorway: a thud and a creak, from that side.
  arrive(pan) { this.noise(0.2, { vol: 0.35, freq: 140, pan }); this.tone(160, 0.6, { type: 'sawtooth', vol: 0.06, slide: 230, pan, delay: 0.15 }); },
  // Bonnie cutting the cameras: a crackle and everything powering down.
  camsCut() { this.noise(0.6, { vol: 0.15, freq: 3500, q: 0.6 }); this.tone(600, 0.8, { type: 'square', vol: 0.05, slide: 80 }); },
  camsBack() { this.tone(200, 0.4, { type: 'square', vol: 0.04, slide: 900 }); },
  // The doorway shock: a sharp electric crack and a buzz.
  zap(pan) {
    this.noise(0.08, { vol: 0.4, freq: 5000, q: 0.5, pan });
    this.tone(120, 0.5, { type: 'sawtooth', vol: 0.12, slide: 60, pan });
    this.tone(3000, 0.2, { type: 'square', vol: 0.04, slide: 1500, pan, delay: 0.05 });
  },
  // The PA: a "ding-dong" and a garbled voice ("please clear the area").
  pa() {
    this.tone(784, 0.4, { type: 'sine', vol: 0.12 });
    this.tone(523, 0.6, { type: 'sine', vol: 0.12, delay: 0.35 });
    for (let i = 0; i < 7; i++) this.tone(rand(220, 380), 0.12, { type: 'sawtooth', vol: 0.03, delay: 1 + i * 0.14 });
  },
  // The Chica anomalee weakened by the infrared: a falling, tired groan.
  weakened() { this.tone(330, 0.9, { type: 'triangle', vol: 0.1, slide: 110 }); },
  // It gave up at the door: footsteps walking away, quieter each time.
  giveUp() { [0, 0.4, 0.8].forEach((d, i) => this.noise(0.12, { vol: 0.15 / (i + 1), freq: 200, delay: d })); },
  // A door sliding shut (or open).
  door(shut, pan = 0) { this.noise(0.3, { vol: 0.2, freq: shut ? 300 : 500, pan }); this.tone(shut ? 90 : 140, 0.25, { type: 'square', vol: 0.08, pan }); },
  // Office power ran out: everything winding down.
  powerOut() { this.tone(400, 1.2, { type: 'sawtooth', vol: 0.1, slide: 40 }); },
  // The jumpscare: a screech that slides down, a crash of noise and a deep thump.
  scream() {
    this.tone(1200, 1.2, { type: 'sawtooth', vol: 0.3, slide: 200 });
    this.tone(1250, 1.2, { type: 'square', vol: 0.15, slide: 180 });
    this.noise(1.2, { vol: 0.4, freq: 1500, q: 0.5 });
    this.tone(60, 0.6, { type: 'sine', vol: 0.4 });
  },
  // FIRED: a rubber stamp coming down, then a sad trombone.
  fired() {
    this.noise(0.15, { vol: 0.4, freq: 200 });
    [392, 370, 349, 330].forEach((f, i) => this.tone(f, i === 3 ? 0.9 : 0.35, { type: 'sawtooth', vol: 0.08, delay: 0.3 + i * 0.35 }));
  },
  // 5 PM, the shift's over: a cheerful closing-time tune.
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', vol: 0.12, delay: i * 0.15 })); },
};
