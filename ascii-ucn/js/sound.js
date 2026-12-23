/* =====================================================================
   sound.js: every sound effect, made from scratch in code.

   There are no sound files. The browser's Web Audio API lets us build
   sounds out of two raw ingredients:
     tone()   a pure note from an "oscillator" (like a synthesizer key)
     noise()  random hiss, filtered to sound like thuds, static or rumble
   Each effect below (door slam, laugh, scream...) is a recipe that
   mixes a few tones and noises. None of them copies a sound or song
   from the real games: they're all made up here.

   The sounds every night uses are below. Each character's own sounds
   are made in its chars-...js file with sfx.tone() and sfx.noise().

   Two volume knobs:
     master  the mute button (and SP Ballora's silent night)
     cues    every sound except Phone Guy's call. While his call plays
             unmuted, this knob is turned way down, so the call drowns
             out everything else (footsteps, laughs, music boxes...).
   ===================================================================== */

const sfx = (() => {
  // This whole file is wrapped in (() => { ... })(), a function that runs
  // once straight away. Variables inside it (ctx, master...) are private:
  // other files can only use what we `return` at the bottom.

  let ctx = null;       // the audio engine; browsers only allow it after a click or key press
  let master = null;    // the master volume knob
  let cues = null;      // the knob for everything except Phone Guy's call
  let hum = null;       // the background electrical hum while you play
  let noiseBuf = null;  // 2 seconds of random hiss, made once and reused
  let muted = store.get('muted', false);
  let silent = false;   // SP Ballora: no sound at all tonight
  const VOL = 0.6;      // master volume when not muted

  const masterVol = () => muted || silent ? 0 : VOL;

  // Start the audio engine. Called on the first click or key press.
  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = masterVol();
      master.connect(ctx.destination);   // destination = your speakers
      cues = ctx.createGain();
      cues.gain.value = 1;
      cues.connect(master);
    } catch {
      ctx = null;                        // no audio support: the game simply stays silent
    }
  }

  // Send a sound to the speakers, optionally panned left (-1) or right (+1). `phone` sounds skip the
  // cues knob (see the top of this file).
  function out(node, pan, phone) {
    const to = phone ? master : cues;
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(pan, -1, 1);
      node.connect(panner).connect(to);
    } else {
      node.connect(to);
    }
  }

  // Play one note.
  //   freq   pitch in Hz (higher = higher note; 440 is the A above middle C)
  //   dur    seconds
  //   type   the wave shape: 'sine' is smooth, 'square' and 'sawtooth' are buzzy
  //   vol    loudness, 0 to 1
  //   slide  how far the pitch bends during the note (negative = down)
  //   delay  seconds to wait before playing
  //   pan    -1 left ... 0 middle ... +1 right
  function tone(freq, dur, { type = 'square', vol = 0.2, slide = 0, delay = 0, pan = 0, phone = false } = {}) {
    if (!ctx || vol <= 0) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    // Start loud and fade to (almost) silence: that fade is what makes it sound like a "hit".
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    out(gain, pan, phone);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // Play a burst of filtered hiss.
  //   freq + type choose the filter: 'lowpass' keeps the deep part (thuds, rumble),
  //   'highpass' keeps the sharp part (static, crackle).
  function noise(dur, { vol = 0.2, freq = 1000, type = 'lowpass', delay = 0, pan = 0, phone = false } = {}) {
    if (!ctx || vol <= 0) return;
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noiseBuf;
    filter.type = type;
    filter.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain);
    out(gain, pan, phone);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  // Which speaker a door's sounds come from.
  const panOf = side => side === 'L' ? -0.8 : side === 'R' ? 0.8 : 0;

  // Everything below is what other files can use: sfx.init(), sfx.door('L'), ...
  return {
    init,
    tone,
    noise,
    panOf,
    get muted() { return muted; },
    // Put the audio engine to sleep while the page is hidden (another tab or window is in front),
    // and wake it when you come back. A sleeping engine uses no computer power.
    sleep() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    wake() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() {
      muted = !muted;
      store.set('muted', muted);
      if (master) master.gain.value = masterVol();
    },
    // SP Ballora: switch every sound off for the night (true), or back on (false).
    silence(on) {
      silent = on;
      if (master) master.gain.value = masterVol();
    },
    // Phone Guy's call: true turns every other sound way down, false brings it back.
    duck(on) {
      if (cues) cues.gain.setTargetAtTime(on ? 0.12 : 1, ctx.currentTime, 0.1);
    },

    // ----- menus and controls -----
    click() { tone(900, 0.03, { vol: 0.05 }); },
    deny() { tone(120, 0.15, { type: 'sawtooth', vol: 0.12 }); },          // "can't do that"
    door(side) {
      noise(0.25, { vol: 0.55, freq: 420, pan: panOf(side) });
      tone(75, 0.25, { type: 'sine', vol: 0.5, slide: -35, pan: panOf(side) });
    },
    // The vent door: a lighter metal slide.
    ventDoor() { noise(0.2, { vol: 0.35, freq: 1800, pan: 0.6 }); tone(220, 0.18, { type: 'square', vol: 0.08, slide: -80, pan: 0.6 }); },
    cam() { tone(1500, 0.04, { vol: 0.07 }); noise(0.14, { vol: 0.1, freq: 3200, type: 'highpass' }); },
    stat() { noise(0.3, { vol: 0.09, freq: 2600, type: 'highpass' }); },   // camera static
    flash() { tone(2600, 0.03, { vol: 0.05 }); noise(0.05, { vol: 0.05, freq: 4000, type: 'highpass' }); },
    fan(on) { tone(on ? 180 : 140, 0.25, { type: 'sawtooth', vol: 0.07, slide: on ? 120 : -100 }); },
    heater(on) { tone(on ? 90 : 120, 0.35, { type: 'sawtooth', vol: 0.08, slide: on ? 60 : -60 }); },
    // Putting the mask on (muffled thump) or taking it off (lighter click).
    mask(on) { on ? noise(0.15, { vol: 0.35, freq: 300 }) : tone(600, 0.05, { vol: 0.08 }); },

    // ----- the controlled shock -----
    // The cameras' shock: a sharp electric crack.
    shock() {
      noise(0.25, { vol: 0.45, freq: 5000, type: 'highpass' });
      tone(1800, 0.2, { type: 'sawtooth', vol: 0.12, slide: -1500 });
    },
    // The vent shock winding up (one tick each call, rising), and then going off.
    shockWind(progress) { tone(300 + progress * 900, 0.08, { type: 'square', vol: 0.06, pan: 0.5 }); },
    ventZap() {
      noise(0.4, { vol: 0.5, freq: 4500, type: 'highpass', pan: 0.5 });
      tone(1200, 0.35, { type: 'sawtooth', vol: 0.15, slide: -1000, pan: 0.5 });
    },

    // ----- someone at a door -----
    // Something ran into a shut door and gave up: a cartoon BONK, high and bright, a moment after the
    // slam so you hear it clearly.
    bonk(side) {
      const pan = panOf(side), d = 0.15;
      tone(660, 0.16, { type: 'square', vol: 0.22, slide: -380, pan, delay: d });
      noise(0.08, { vol: 0.3, freq: 2500, pan, delay: d });
    },
    // Something heavy hit a shut door (Foxy, Jackie's mimic...): a deep bang.
    bang(side) {
      noise(0.35, { vol: 0.7, freq: 300, pan: panOf(side) });
      tone(60, 0.4, { type: 'sine', vol: 0.6, slide: -20, pan: panOf(side) });
    },
    // A footstep. `progress` (0 to 1) is how close the walker is: louder and further to that side
    // the closer it gets. `pitch` gives each walker its own step.
    step(progress, side, pitch = 90) {
      const pan = side ? panOf(side) * (0.3 + 0.7 * progress) : 0;
      noise(0.12, { vol: 0.15 + 0.4 * progress, freq: 350, pan });
      tone(pitch, 0.12, { type: 'sine', vol: 0.1 + 0.3 * progress, slide: -20, pan });
    },
    // Arriving in a doorway: a thud and a creak.
    arrive(side, pitch = 110) {
      const pan = panOf(side);
      noise(0.3, { vol: 0.5, freq: 260, pan });
      tone(pitch, 0.6, { type: 'sawtooth', vol: 0.14, slide: pitch * 0.6, pan, delay: 0.15 });
    },
    // Running feet (Foxy, Jackie's mimic): one call per step.
    runStep(side, progress, freq = 600) {
      noise(0.07, { vol: 0.2 + 0.4 * progress, freq, pan: panOf(side) * (0.4 + 0.6 * progress) });
    },

    // ----- the vents and ducts -----
    // A crawler moved: a clank, louder the closer (dist = moves from the end).
    ventMove(dist, pan = 0.6) {
      const near = 1 - Math.min(dist, 6) / 6;
      noise(0.1, { vol: 0.08 + 0.3 * near, freq: 1500, type: 'highpass', pan });
      tone(400 + 200 * near, 0.06, { type: 'square', vol: 0.03 + 0.06 * near, pan });
    },
    // Someone reached the very end: a loud bang in the metal.
    ventBang(pan = 0.6) {
      noise(0.4, { vol: 0.6, freq: 800, pan });
      tone(150, 0.4, { type: 'square', vol: 0.15, slide: -80, pan });
    },
    lure() { tone(660, 0.15, { type: 'triangle', vol: 0.15, pan: -0.5 }); tone(880, 0.2, { type: 'triangle', vol: 0.15, slide: 120, delay: 0.16, pan: -0.5 }); },

    // ----- coins and the shop -----
    coin() { tone(1319, 0.06, { type: 'square', vol: 0.08 }); tone(1976, 0.18, { type: 'square', vol: 0.08, delay: 0.06 }); },
    buy() { [784, 988, 1319].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.15, delay: i * 0.07 })); },
    beartrap() { noise(0.3, { vol: 0.6, freq: 2000 }); tone(300, 0.4, { type: 'square', vol: 0.2, slide: -250 }); },

    // ----- captions -----
    // A little blip when someone says something (there are no voices: the words are captions).
    speak(pitch = 500) { for (let i = 0; i < 3; i++) tone(pitch * (1 + 0.1 * (i % 2)), 0.05, { type: 'square', vol: 0.05, delay: i * 0.07 }); },

    // ----- heat -----
    hot() { noise(1.0, { vol: 0.25, freq: 600 }); tone(140, 1.0, { type: 'sine', vol: 0.1, slide: -60 }); },
    faint() {
      tone(330, 1.6, { type: 'sine', vol: 0.18, slide: -250 });
      tone(165, 1.6, { type: 'sine', vol: 0.12, slide: -120 });
      noise(1.4, { vol: 0.2, freq: 400 });
    },

    // ----- big moments -----
    powerDown() { tone(440, 1.8, { type: 'sawtooth', vol: 0.14, slide: -400 }); },
    scream() {
      tone(880, 1.3, { type: 'sawtooth', vol: 0.32, slide: -520 });
      tone(935, 1.3, { type: 'square', vol: 0.18, slide: -610 });
      noise(1.3, { vol: 0.45, freq: 5000 });
    },
    // A jumpscare that doesn't end the night (Phantom Freddy, Phantom Chica, Helpy...).
    miniScream() {
      tone(990, 0.6, { type: 'sawtooth', vol: 0.25, slide: -500 });
      noise(0.6, { vol: 0.35, freq: 5000 });
    },
    chime() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, { type: 'triangle', vol: 0.2, delay: i * 0.22 })); },

    // ----- background hum (the office lights) -----
    humOn() {
      if (!ctx || hum) return;
      const osc = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 60;     // 60 Hz: the buzz of mains electricity
      filter.type = 'lowpass';
      filter.frequency.value = 170;
      gain.gain.value = 0.035;
      osc.connect(filter).connect(gain).connect(cues);
      osc.start();
      hum = osc;
    },
    humOff() {
      if (hum) { try { hum.stop(); } catch {} hum = null; }
    },
  };
})();
