/* =====================================================================
   sound.js: every sound and the stage music, made with the Web Audio API.

   There are no sound files: each sound is built from simple waves
   (square, triangle, sawtooth, like a GBA's sound chip) and noise.
   The music is ORIGINAL little loops written as text in each stage file
   (no tunes are copied from the real games).

   Browsers only allow sound after the player clicks or presses a key,
   so the audio engine is created on the first input (sfx.unlock()).
   ===================================================================== */

const sfx = {
  ctx: null,
  master: null,
  musicBus: null,   // the music goes through its own volume and a softening filter
  muted: store.get('muted', false),
  musicOff: store.get('musicOff', false),

  // Creates the audio engine (called on the first click or key press).
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      // Music channel: quieter than the sound effects, and a "low-pass" filter
      // that cuts the harsh high buzz of square waves, so a loop is easier on
      // the ears when it plays for minutes.
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicOff ? 0 : MUSIC_VOLUME;
      const soft = this.ctx.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.value = 2600;
      this.musicBus.connect(soft);
      soft.connect(this.master);
    } catch (e) { this.ctx = null; }
  },
  setMuted(m) {
    this.muted = m;
    store.set('muted', m);
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  },
  setMusicOff(m) {
    this.musicOff = m;
    store.set('musicOff', m);
    if (this.musicBus) this.musicBus.gain.value = m ? 0 : MUSIC_VOLUME;
  },
  // Puts the audio engine to sleep while nothing plays (saves battery and CPU).
  sleep() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); },
  wake() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },

  /* tone(freq, dur, opts): one note.
     opts: { type: 'square' | 'triangle' | 'sawtooth' | 'sine', vol, slide (end frequency),
             delay (seconds before it starts), attack, music (true: send it to the music channel) } */
  tone(freq, dur, opts) {
    if (!this.ctx || this.muted) return;
    opts = opts || {};
    const t = this.ctx.currentTime + (opts.delay || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = opts.type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (opts.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slide), t + dur);
    const vol = (opts.vol === undefined ? 0.3 : opts.vol);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (opts.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(opts.music && this.musicBus ? this.musicBus : this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  },

  /* noise(dur, opts): a burst of hiss (hits, explosions, whooshes).
     opts: { vol, freq (filter center), q, slide (end filter freq), delay } */
  noise(dur, opts) {
    if (!this.ctx || this.muted) return;
    opts = opts || {};
    const t = this.ctx.currentTime + (opts.delay || 0);
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, Math.max(1, len), this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(opts.freq || 1200, t);
    if (opts.slide) filt.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
    filt.Q.value = opts.q || 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(opts.vol === undefined ? 0.4 : opts.vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt); filt.connect(g); g.connect(opts.music && this.musicBus ? this.musicBus : this.master);
    src.start(t); src.stop(t + dur + 0.02);
  },

  /* ----- Named sounds. Fighter files can play these with sfx.play('fire'),
     or make their own with sfx.tone / sfx.noise. ----- */
  play(name) {
    const s = SOUNDS[name];
    if (s && this.ctx && !this.muted) s();
  },

  // A hit; strength 0..1 makes it heavier.
  hit(strength) {
    if (!this.ctx || this.muted) return;
    const s = clamp(strength, 0, 1);
    this.noise(0.08 + s * 0.2, { vol: 0.35 + s * 0.3, freq: 2400 - s * 1700, slide: 300 });
    this.tone(220 - s * 120, 0.08 + s * 0.15, { type: 'square', vol: 0.18 + s * 0.15, slide: 60 });
    if (s > 0.7) this.noise(0.5, { vol: 0.35, freq: 200, slide: 60 });
  },
};

const SOUNDS = {
  jump:    () => sfx.tone(300, 0.12, { type: 'square', vol: 0.12, slide: 600 }),
  djump:   () => sfx.tone(420, 0.14, { type: 'square', vol: 0.12, slide: 900 }),
  land:    () => sfx.noise(0.05, { vol: 0.15, freq: 400 }),
  swing:   () => sfx.noise(0.09, { vol: 0.18, freq: 2500, slide: 800 }),
  swingBig:() => sfx.noise(0.18, { vol: 0.25, freq: 1800, slide: 300 }),
  charge:  () => sfx.tone(200, 0.3, { type: 'sawtooth', vol: 0.08, slide: 500 }),
  shield:  () => sfx.tone(700, 0.06, { type: 'triangle', vol: 0.2, slide: 500 }),
  shieldHit: () => { sfx.tone(900, 0.08, { type: 'triangle', vol: 0.2, slide: 600 }); sfx.noise(0.05, { vol: 0.12, freq: 3000 }); },
  shieldBreak: () => { sfx.tone(1200, 0.5, { type: 'square', vol: 0.2, slide: 100 }); sfx.noise(0.4, { vol: 0.3, freq: 3000, slide: 400 }); },
  dodge:   () => sfx.noise(0.12, { vol: 0.15, freq: 3500, slide: 1500 }),
  grab:    () => sfx.tone(160, 0.08, { type: 'square', vol: 0.18 }),
  throw:   () => sfx.noise(0.15, { vol: 0.25, freq: 1400, slide: 400 }),
  ledge:   () => sfx.tone(500, 0.05, { type: 'square', vol: 0.1 }),
  ko: () => {
    sfx.noise(1.0, { vol: 0.5, freq: 900, slide: 50 });
    sfx.tone(880, 0.6, { type: 'square', vol: 0.15, slide: 110 });
    sfx.tone(1320, 0.4, { type: 'triangle', vol: 0.12, slide: 220, delay: 0.05 });
  },
  fire:    () => { sfx.noise(0.25, { vol: 0.25, freq: 900, slide: 300 }); sfx.tone(180, 0.2, { type: 'sawtooth', vol: 0.08, slide: 90 }); },
  zap:     () => { sfx.tone(1400, 0.15, { type: 'sawtooth', vol: 0.12, slide: 200 }); sfx.noise(0.15, { vol: 0.2, freq: 4000 }); },
  coin:    () => { sfx.tone(988, 0.07, { type: 'square', vol: 0.15 }); sfx.tone(1319, 0.25, { type: 'square', vol: 0.15, delay: 0.07 }); },
  explode: () => { sfx.noise(0.6, { vol: 0.5, freq: 600, slide: 60 }); sfx.tone(90, 0.4, { type: 'square', vol: 0.2, slide: 40 }); },
  pop:     () => sfx.tone(600, 0.08, { type: 'square', vol: 0.15, slide: 1200 }),
  whoosh:  () => sfx.noise(0.3, { vol: 0.2, freq: 600, slide: 2500 }),
  ball:    () => { for (let i = 0; i < 4; i++) sfx.tone(660 + i * 220, 0.12, { type: 'triangle', vol: 0.12, delay: i * 0.06 }); },
  final:   () => { for (let i = 0; i < 6; i++) sfx.tone(330 * Math.pow(1.26, i), 0.18, { type: 'square', vol: 0.14, delay: i * 0.07 }); },
  menu:    () => sfx.tone(880, 0.05, { type: 'square', vol: 0.12 }),
  back:    () => sfx.tone(440, 0.07, { type: 'square', vol: 0.12, slide: 300 }),
  count:   () => sfx.tone(660, 0.2, { type: 'square', vol: 0.2 }),
  go:      () => { sfx.tone(880, 0.5, { type: 'square', vol: 0.22 }); sfx.tone(1320, 0.5, { type: 'triangle', vol: 0.15 }); },
  game:    () => { sfx.noise(0.6, { vol: 0.4, freq: 500, slide: 80 }); sfx.tone(523, 0.9, { type: 'square', vol: 0.18, delay: 0.1 }); },
  heal:    () => { sfx.tone(523, 0.1, { type: 'triangle', vol: 0.15 }); sfx.tone(784, 0.2, { type: 'triangle', vol: 0.15, delay: 0.1 }); },
};

/* =====================================================================
   music: plays a stage's loop while a fight runs.

   A stage gives { bpm, lead, bass, drums, leadWave, bassWave }. Each part is
   a string of "steps" separated by spaces; each step is an eighth note:
     'C5'  a note (letter, optional # or b, octave number)
     '.'   silence
     '-'   keep holding the previous note
   drums use 'k' (kick), 's' (snare), 'h' (hi-hat) and '.'.
   The parts loop; they can be different lengths.
   ===================================================================== */
const music = {
  song: null,
  timer: null,
  step: 0,
  nextTime: 0,

  play(song) {
    this.stop();
    if (!song || !sfx.ctx || sfx.musicOff) return;
    this.song = {
      bpm: song.bpm || 120,
      leadWave: song.leadWave || 'square',
      bassWave: song.bassWave || 'triangle',
      lead: (song.lead || '').trim().split(/\s+/).filter(Boolean),
      bass: (song.bass || '').trim().split(/\s+/).filter(Boolean),
      drums: (song.drums || '').trim().split(/\s+/).filter(Boolean),
      vol: song.vol || 1,
    };
    this.step = 0;
    this.nextTime = sfx.ctx.currentTime + 0.1;
    // Every 25 ms, schedule the notes due in the next 0.1 s (a "lookahead" scheduler;
    // it keeps the beat steady even if the game stutters).
    this.timer = setInterval(() => this.tick(), 25);
  },
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.song = null;
  },
  tick() {
    if (!this.song || !sfx.ctx || sfx.ctx.state !== 'running') return;
    const stepLen = 60 / this.song.bpm / 2;
    while (this.nextTime < sfx.ctx.currentTime + 0.1) {
      const delay = Math.max(0, this.nextTime - sfx.ctx.currentTime);
      this.playPart(this.song.lead, this.song.leadWave, 0.06, stepLen, delay);
      this.playPart(this.song.bass, this.song.bassWave, 0.10, stepLen, delay);
      this.playDrum(delay);
      this.step++;
      this.nextTime += stepLen;
    }
  },
  playPart(part, wave, vol, stepLen, delay) {
    if (!part.length) return;
    const tok = part[this.step % part.length];
    if (tok === '.' || tok === '-') return;
    // Count how many '-' follow, to hold the note longer.
    let len = 1;
    while (part[(this.step + len) % part.length] === '-' && len < part.length) len++;
    const f = noteFreq(tok);
    // A slightly slower start ("attack") than sound effects, so notes don't click.
    if (f) sfx.tone(f, stepLen * len * 0.95, { type: wave, vol: vol * this.song.vol, delay, attack: 0.012, music: true });
  },
  playDrum(delay) {
    const d = this.song.drums;
    if (!d.length) return;
    const tok = d[this.step % d.length];
    const v = this.song.vol;
    if (tok === 'k') sfx.tone(120, 0.12, { type: 'sine', vol: 0.25 * v, slide: 45, delay, music: true });
    else if (tok === 's') sfx.noise(0.1, { vol: 0.12 * v, freq: 1800, delay, music: true });
    else if (tok === 'h') sfx.noise(0.03, { vol: 0.05 * v, freq: 7000, delay, music: true });
  },
};

// 'A4' -> 440 Hz. Returns 0 for anything that isn't a note.
function noteFreq(name) {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  if (!m) return 0;
  const semis = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * Math.pow(2, (semis + (Number(m[3]) - 4) * 12) / 12);
}
