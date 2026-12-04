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
  step() { this.noise(0.07, { vol: 0.08, freq: 300, q: 2 }); },                         // a footstep
  cam() { this.tone(1400, 0.05, { type: 'square', vol: 0.05 }); this.noise(0.12, { vol: 0.05, freq: 3000 }); },   // switching cameras
  monitor(up) { this.tone(up ? 500 : 700, 0.12, { type: 'triangle', vol: 0.08, slide: up ? 900 : 300 }); },
  gogglesOn() { this.tone(300, 0.4, { type: 'sine', vol: 0.12, slide: 2200 }); },     // a rising whine
  gogglesOff() { this.tone(1800, 0.25, { type: 'sine', vol: 0.08, slide: 200 }); },
  gogglesDead() { this.tone(400, 0.5, { type: 'square', vol: 0.06, slide: 60 }); },    // the battery ran out
  // A correct report: a happy little "ding-ding!" and the hiss of the anomalee going back in.
  reported() {
    this.tone(880, 0.15, { type: 'triangle', vol: 0.15 });
    this.tone(1320, 0.3, { type: 'triangle', vol: 0.15, delay: 0.12 });
    this.noise(0.6, { vol: 0.08, freq: 600, delay: 0.05 });
  },
  wrong() { this.tone(140, 0.45, { type: 'sawtooth', vol: 0.14 }); this.tone(147, 0.45, { type: 'sawtooth', vol: 0.1 }); },   // a buzzer
  refuse() { this.tone(300, 0.1, { type: 'square', vol: 0.05 }); },                     // "can't do that"
  hour() { [660, 880].forEach((f, i) => this.tone(f, 0.5, { type: 'sine', vol: 0.08, delay: i * 0.3 })); },   // the clock chime
  // The low, uneasy hum of an OBVIOUS anomalee in the room you're in.
  hum() { this.tone(55, 1.6, { type: 'sawtooth', vol: 0.06 }); this.tone(58, 1.6, { type: 'sine', vol: 0.08 }); },
  // A phantom's whisper: breathy noise, louder the closer it is (`near` from 0 to 1).
  whisper(near, pan = 0) { this.noise(0.9, { vol: 0.02 + 0.12 * near, freq: 2500, q: 6, pan }); },
  // A hunter's heavy footstep: a deep thud and a metal clank. `vol` is 1 when it's in your room.
  stomp(vol) {
    this.tone(70, 0.3, { type: 'sine', vol: 0.35 * vol, slide: 45 });
    this.noise(0.15, { vol: 0.25 * vol, freq: 180 });
    this.tone(900, 0.08, { type: 'square', vol: 0.03 * vol, delay: 0.05 });
  },
  // Each character's sound when it sets off after you:
  // Freddy: a deep, slow "ho, ho, ho" laugh.
  laugh() { [0, 0.35, 0.7].forEach(d => this.tone(110, 0.3, { type: 'sawtooth', vol: 0.12, slide: 80, delay: d })); },
  // Bonnie: one out-of-tune guitar twang.
  twang() { this.tone(196, 0.9, { type: 'sawtooth', vol: 0.1, slide: 185 }); this.tone(294, 0.7, { type: 'square', vol: 0.04, slide: 280 }); },
  // Chica: pots and pans clattering. `pan` -1 left to 1 right.
  clatter(vol = 1, pan = 0) {
    for (let i = 0; i < 4; i++) {
      this.noise(0.1, { vol: 0.2 * vol, freq: rand(2500, 5000), q: 8, pan, delay: i * 0.09 });
      this.tone(rand(1200, 2400), 0.12, { type: 'square', vol: 0.03 * vol, pan, delay: i * 0.09 });
    }
  },
  // Foxy: fast running footsteps getting closer.
  run() { for (let i = 0; i < 8; i++) this.noise(0.06, { vol: 0.08 + i * 0.03, freq: 250, q: 2, delay: i * 0.13 }); },
  // Room controls: a big switch clunking the lights off (or on), and a heavy lock bolting.
  lights(on) { this.noise(0.08, { vol: 0.2, freq: 900 }); this.tone(on ? 120 : 240, 0.4, { type: 'sawtooth', vol: 0.05, slide: on ? 240 : 60 }); },
  lock() { this.noise(0.1, { vol: 0.3, freq: 400 }); this.tone(180, 0.12, { type: 'square', vol: 0.08, delay: 0.1 }); this.noise(0.1, { vol: 0.25, freq: 300, delay: 0.2 }); },
  // Banging on the shut office door.
  bang() { this.noise(0.25, { vol: 0.45, freq: 120, q: 0.8 }); this.tone(55, 0.3, { type: 'square', vol: 0.12 }); },
  // It gave up at the door: footsteps walking away, quieter each time.
  giveUp() { [0, 0.4, 0.8].forEach((d, i) => this.noise(0.12, { vol: 0.15 / (i + 1), freq: 200, delay: d })); },
  // The office door sliding shut (or open).
  door(shut) { this.noise(0.3, { vol: 0.2, freq: shut ? 300 : 500 }); this.tone(shut ? 90 : 140, 0.25, { type: 'square', vol: 0.08 }); },
  // The camera flash: a whine charging up, then a pop.
  flash() { this.tone(2000, 0.15, { type: 'sine', vol: 0.06, slide: 6000 }); this.noise(0.12, { vol: 0.3, freq: 4000, delay: 0.12 }); },
  // The speaker: a "ding-dong" and a garbled cheerful voice.
  speaker() {
    this.tone(784, 0.4, { type: 'sine', vol: 0.12 });
    this.tone(523, 0.6, { type: 'sine', vol: 0.12, delay: 0.35 });
    for (let i = 0; i < 6; i++) this.tone(rand(250, 420), 0.12, { type: 'sawtooth', vol: 0.03, delay: 1 + i * 0.15 });
  },
  // Something just got into your office, by the wall on that side (-1 left, 1 right): a floor creak.
  creak(side) { this.tone(180, 0.5, { type: 'sawtooth', vol: 0.06, slide: 120, pan: side }); this.noise(0.4, { vol: 0.05, freq: 600, q: 4, pan: side }); },
  // You turn to look at a sharp sting... (played when you find one waiting in the office).
  sting() { this.tone(1500, 0.6, { type: 'sawtooth', vol: 0.12, slide: 700 }); this.tone(1580, 0.6, { type: 'square', vol: 0.06, slide: 740 }); },
  // Turning in your chair: a little squeak.
  turn() { this.tone(900, 0.07, { type: 'triangle', vol: 0.03, slide: 1200 }); },
  // Putting the goggles on the charger (a click and a rising beep) or taking them off.
  charger(on) { this.tone(on ? 600 : 900, 0.12, { type: 'square', vol: 0.05, slide: on ? 1200 : 400 }); },
  // A camera dropping out: a burst of static.
  camDown() { this.noise(0.5, { vol: 0.08, freq: 3500, q: 0.6 }); },
  // Something fixed at the fuse box: a clunk and a hum coming back on.
  fixed() { this.noise(0.12, { vol: 0.25, freq: 150 }); this.tone(120, 0.6, { type: 'sawtooth', vol: 0.06, slide: 240, delay: 0.1 }); },
  // Office power ran out: everything winding down.
  powerOut() { this.tone(400, 1.2, { type: 'sawtooth', vol: 0.1, slide: 40 }); },
  // A new anomalee somewhere: a faint wobble you might not even notice.
  spawn() { this.tone(220, 0.8, { type: 'sine', vol: 0.03, slide: 207 }); },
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
  // 6 PM, the shift's over: a cheerful closing-time tune.
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.4, { type: 'triangle', vol: 0.12, delay: i * 0.15 })); },
  // One note of the band's song from the stage. `vol` comes from how far you are from the stage.
  bandNote(freq, vol, wrong) {
    this.tone(wrong ? freq * 0.94 : freq, 0.32, { type: 'square', vol: vol * 0.5 });
    this.tone(freq / 2, 0.32, { type: 'triangle', vol });
  },
};

// The band's song: a cheerful little loop the band plays all day (one note every BAND_BEAT seconds).
// 0 means a rest. When something on the stage is wrong, the song plays slightly out of tune.
const BAND_SONG = [523, 659, 784, 659, 698, 0, 659, 0, 587, 698, 880, 698, 659, 0, 523, 0];
const BAND_BEAT = 0.3;
