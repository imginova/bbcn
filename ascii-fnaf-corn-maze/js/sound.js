/* =====================================================================
   sound.js: every sound effect, made from scratch in code.

   There are no sound files. The browser's Web Audio API lets us build
   sounds out of two raw ingredients:
     tone()   a pure note from an "oscillator" (like a synthesizer key)
     noise()  random hiss, filtered to sound like thuds, static or rumble
   Each effect below (door, whistle, giggle, scream...) is a recipe that
   mixes a few tones and noises. None of them copies a sound or song
   from the real games: they're all made up here.

   Most sounds come from the side they happen on ("panned" left or
   right), so with headphones you can tell which door something is at.
   Everything goes through one "master" volume knob, which is how the
   mute button works.

   Other files just call things like sfx.door('L') or sfx.scream().
   ===================================================================== */

const sfx = (() => {
  // This whole file is wrapped in (() => { ... })(), a function that runs
  // once straight away. Variables inside it (ctx, master...) are private:
  // other files can only use what we `return` at the bottom.

  let ctx = null;       // the audio engine; browsers only allow it after a click or key press
  let master = null;    // the master volume knob
  let hum = null;       // the low night hum while you play
  let fanLoop = null;   // the fan's whirr while it runs
  let noiseBuf = null;  // 2 seconds of random hiss, made once and reused
  let muted = store.get('muted', false);
  const VOL = 0.6;      // master volume when not muted

  // Start the audio engine. Called on the first click or key press.
  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : VOL;
      master.connect(ctx.destination);   // destination = your speakers
    } catch {
      ctx = null;                        // no audio support: the game simply stays silent
    }
  }

  // Send a sound to the speakers, optionally panned left (-1) or right (+1).
  function out(node, pan) {
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner).connect(master);
    } else {
      node.connect(master);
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
  function tone(freq, dur, { type = 'square', vol = 0.2, slide = 0, delay = 0, pan = 0 } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    // Start loud and fade to (almost) silence: that fade is what makes it sound like a "hit".
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    out(gain, pan);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // Make the 2 seconds of hiss the first time it's needed.
  function hiss() {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }
  // Play a burst of filtered hiss.
  //   freq + type choose the filter: 'lowpass' keeps the deep part (thuds, rumble),
  //   'highpass' keeps the sharp part (static, crackle), 'bandpass' a narrow middle (whirring).
  function noise(dur, { vol = 0.2, freq = 1000, type = 'lowpass', delay = 0, pan = 0 } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = hiss();
    filter.type = type;
    filter.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain);
    out(gain, pan);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  // Which speaker a side's sounds come from. Anything else comes from straight ahead.
  const panOf = side => side === 'L' ? -0.8 : side === 'R' ? 0.8 : 0;

  // Everything below is what other files can use: sfx.init(), sfx.door('L'), ...
  return {
    init,
    get muted() { return muted; },
    // Put the audio engine to sleep while the page is hidden (another tab or window is in front),
    // and wake it when you come back. A sleeping engine uses no computer power.
    sleep() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    wake() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() {
      muted = !muted;
      store.set('muted', muted);
      if (master) master.gain.value = muted ? 0 : VOL;
    },

    // ----- menus and controls -----
    click() { tone(900, 0.03, { vol: 0.05 }); },
    deny() { tone(120, 0.15, { type: 'sawtooth', vol: 0.12 }); },          // "can't do that"
    door(side) {
      noise(0.25, { vol: 0.55, freq: 420, pan: panOf(side) });
      tone(75, 0.25, { type: 'sine', vol: 0.5, slide: -35, pan: panOf(side) });
    },
    turn() { noise(0.12, { vol: 0.05, freq: 600 }); },                      // your chair turning
    cam() { tone(1500, 0.04, { vol: 0.07 }); noise(0.14, { vol: 0.1, freq: 3200, type: 'highpass' }); },
    stat() { noise(0.3, { vol: 0.09, freq: 2600, type: 'highpass' }); },   // camera static
    // The fan: a click as it starts or stops, and a soft whirr while it runs (a looping hiss through a
    // filter, so it keeps going until fanOff stops it).
    fanOn() {
      if (!ctx || fanLoop) return;
      tone(180, 0.2, { type: 'sawtooth', vol: 0.06, slide: 120 });
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      src.buffer = hiss();
      src.loop = true;
      filter.type = 'bandpass';
      filter.frequency.value = 500;
      gain.gain.value = 0.05;
      src.connect(filter).connect(gain);
      out(gain, 0.2);
      src.start();
      fanLoop = src;
    },
    fanOff() {
      if (!fanLoop) return;
      try { fanLoop.stop(); } catch {}
      fanLoop = null;
      tone(160, 0.25, { type: 'sawtooth', vol: 0.05, slide: -100 });
    },
    // The thermostat: a short double beep when it's getting too hot.
    hot() { tone(1250, 0.08, { type: 'square', vol: 0.06 }); tone(1250, 0.08, { type: 'square', vol: 0.06, delay: 0.14 }); },
    // Something gone (lit up, clicked): a soft puff.
    poof() { noise(0.25, { vol: 0.15, freq: 1200 }); tone(600, 0.2, { type: 'sine', vol: 0.08, slide: -350 }); },

    // ----- the entrance -----
    // Devil Freddy's whistle as someone comes into the maze (owner): two sharp blasts.
    whistle() {
      tone(2300, 0.22, { type: 'sine', vol: 0.12, slide: 80 });
      tone(2300, 0.35, { type: 'sine', vol: 0.12, slide: -60, delay: 0.28 });
      noise(0.5, { vol: 0.04, freq: 4000, type: 'highpass' });
    },

    // ----- the doors -----
    // Someone slamming into a shut door and giving up.
    bang(side) {
      const pan = panOf(side), d = 0.05;
      noise(0.15, { vol: 0.6, freq: 500, delay: d, pan });
      tone(90, 0.3, { type: 'sine', vol: 0.5, slide: -40, delay: d, pan });
      noise(0.12, { vol: 0.4, freq: 500, delay: d + 0.2, pan });
    },
    knock(side) { for (let i = 0; i < 3; i++) noise(0.06, { vol: 0.35, freq: 700, delay: i * 0.16, pan: panOf(side) }); },
    // Grimm Foxy: a quick scamper each move (louder as he nears the door), and running at the door.
    foxyStep(progress) { noise(0.06, { vol: 0.05 + 0.25 * progress, freq: 900 }); noise(0.06, { vol: 0.05 + 0.25 * progress, freq: 900, delay: 0.1 }); },
    foxyRun(side) {
      for (let i = 0; i < 8; i++) noise(0.06, { vol: 0.15 + i * 0.05, freq: 800, delay: i * 0.11, pan: panOf(side) });
      tone(120, 0.8, { type: 'sawtooth', vol: 0.12, slide: 60, pan: panOf(side) });
    },
    // A footstep somewhere in the maze (louder the closer, from that side).
    step(progress, pan) { noise(0.1, { vol: 0.05 + 0.3 * progress, freq: 500, pan }); },
    // Dreadbear: a heavy stomp each move, and a big thud and growl when he reaches a door.
    stomp(progress) { tone(55, 0.3, { type: 'sine', vol: 0.1 + 0.4 * progress, slide: -15 }); noise(0.15, { vol: 0.05 + 0.3 * progress, freq: 300 }); },
    drbArrive(side) {
      tone(50, 0.5, { type: 'sine', vol: 0.6, slide: -20, pan: panOf(side) });
      noise(0.3, { vol: 0.4, freq: 300, pan: panOf(side) });
      tone(85, 0.9, { type: 'sawtooth', vol: 0.15, slide: -20, delay: 0.3, pan: panOf(side) });
    },
    // Jack-O Bonnie: a whoosh of flame as he arrives, and crackling fire while he stands there.
    jackoArrive(side) { noise(0.7, { vol: 0.35, freq: 900, pan: panOf(side) }); tone(140, 0.6, { type: 'sawtooth', vol: 0.1, slide: 80, pan: panOf(side) }); },
    crackle(side) { for (let i = 0; i < 5; i++) noise(0.03, { vol: 0.12 + Math.random() * 0.1, freq: 3000, type: 'highpass', delay: Math.random() * 0.8, pan: panOf(side) }); },
    // The Scrap Plushbabies: a squeaky toy for each new one (louder as the pile grows), and a crunch when
    // the door shuts on them.
    scrapSqueak(side, fill) { tone(1400 + fill * 600, 0.08, { type: 'square', vol: 0.05 + 0.15 * fill, slide: 300, pan: panOf(side) }); },
    scrapCrush(side) { noise(0.3, { vol: 0.4, freq: 1800, pan: panOf(side) }); for (let i = 0; i < 4; i++) tone(1600 - i * 200, 0.05, { type: 'square', vol: 0.05, delay: 0.05 + i * 0.05, pan: panOf(side) }); },
    // Drawkill Freddy charging up: a scratchy buzz, rising and louder as the charge fills (progress 0-1).
    chargeBuzz(side, progress) {
      tone(110 + 300 * progress, 0.35, { type: 'sawtooth', vol: 0.05 + 0.15 * progress, slide: 40, pan: panOf(side) });
      noise(0.3, { vol: 0.04 + 0.1 * progress, freq: 2500, type: 'highpass', pan: panOf(side) });
    },
    crash(side) { noise(0.4, { vol: 0.6, freq: 800, pan: panOf(side) }); tone(70, 0.5, { type: 'square', vol: 0.2, slide: -30, pan: panOf(side) }); },
    // Purple Grimm Foxy reaching a window: one soft step from that side, easy to miss.
    pgfStep(side) { noise(0.12, { vol: 0.12, freq: 600, pan: panOf(side) }); },

    // ----- the windows -----
    // Golden Ignited Freddy: a low, burning hum from that window, and a fizzle when you flash him away.
    gifIn(side) { tone(48, 1.4, { type: 'sawtooth', vol: 0.25, slide: 8, pan: panOf(side) }); noise(1.2, { vol: 0.12, freq: 1500, type: 'highpass', pan: panOf(side) }); },
    gifOut(side) { noise(0.5, { vol: 0.15, freq: 2500, type: 'highpass', pan: panOf(side) }); },

    // ----- the maze -----
    // Catrina Toy Chica: a little maraca shake as she moves, a guitar strum when she's outside a door
    // (time to keep quiet), and a few notes walking away.
    maraca() { for (let i = 0; i < 3; i++) noise(0.04, { vol: 0.05, freq: 5000, type: 'highpass', delay: i * 0.07 }); },
    ctcStrum(side) { [196, 247, 294, 392].forEach((f, i) => tone(f, 0.9, { type: 'triangle', vol: 0.13, delay: i * 0.04, pan: panOf(side) })); },
    ctcLeave(side) { [392, 330, 294].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.07, delay: i * 0.18, pan: panOf(side) * 0.6 })); },
    // Pumpkin Bonnie: a rustle when his pumpkin moves, a twang of his bone guitar when he's about to burst
    // out, and the pumpkin splitting open.
    rustle() { noise(0.6, { vol: 0.08, freq: 1800 }); },
    boneGuitar() { tone(82, 0.8, { type: 'sawtooth', vol: 0.16, slide: -6 }); tone(123, 0.8, { type: 'sawtooth', vol: 0.1, slide: -8, delay: 0.02 }); },
    pumpkinBurst() { noise(0.5, { vol: 0.5, freq: 600 }); tone(200, 0.6, { type: 'sawtooth', vol: 0.15, slide: -150 }); },
    // A Masked Plush Baby shaking: a dry rattle.
    rattle() { for (let i = 0; i < 6; i++) noise(0.03, { vol: 0.14, freq: 3500, type: 'highpass', delay: i * 0.06 }); },

    // ----- in the office -----
    // The Plush Babies' giggle, from where one popped up.
    giggle(pan) { for (let i = 0; i < 4; i++) tone(1100 + i * 110, 0.07, { type: 'triangle', vol: 0.12, delay: i * 0.09, pan }); },
    // Vampire Helpy's bat squeak, from the poster he's on.
    squeak(pan) { tone(3200, 0.06, { type: 'sine', vol: 0.12, slide: 600, pan }); tone(3400, 0.06, { type: 'sine', vol: 0.1, slide: 600, delay: 0.1, pan }); },
    // The Jack in the Box: the crank turning, a warning jingle when it's low, and the tune as it runs out.
    crank() { tone(900, 0.03, { type: 'square', vol: 0.05 }); },
    jibWarn() { tone(1568, 0.2, { type: 'triangle', vol: 0.12 }); tone(1319, 0.25, { type: 'triangle', vol: 0.12, delay: 0.18 }); },
    jibTune() {
      const notes = [523, 523, 587, 659, 523, 659, 587, 392, 523, 523, 587, 659, 523, 494];
      notes.forEach((freq, i) => tone(freq, 0.18, { type: 'triangle', vol: 0.1 + i * 0.01, delay: i * 0.2 }));
      tone(880, 0.3, { type: 'square', vol: 0.25, slide: 400, delay: notes.length * 0.2 });   // POP
    },

    // ----- on the cameras -----
    // Hard Mode Glitchtrap switching your camera: a burst of glitchy beeps.
    glitch() {
      for (let i = 0; i < 6; i++) tone(200 + Math.random() * 1800, 0.05, { type: 'square', vol: 0.08, delay: i * 0.05 });
      noise(0.35, { vol: 0.15, freq: 3000, type: 'highpass' });
    },
    // Glitchtrap Handpuppet: a soft tick when only a few camera flips are left, and a laugh when they're gone.
    lastFlips() { tone(700, 0.05, { type: 'square', vol: 0.06 }); },
    puppetLaugh() { [520, 470, 430, 390].forEach((f, i) => tone(f, 0.12, { type: 'square', vol: 0.07, delay: i * 0.13 })); },
    // 8-bit Grimm Foxy: a fast chiptune run at the screen, and a falling blip when the light sends him off.
    bitRun() { [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.08, { type: 'square', vol: 0.09, delay: i * 0.06 })); },
    bitBye() { [784, 523, 392, 262].forEach((f, i) => tone(f, 0.06, { type: 'square', vol: 0.08, delay: i * 0.05 })); },

    // ----- the corn maze itself -----
    // Now and then: crickets, wind in the corn, a far-off crow.
    ambient() {
      const kind = Math.floor(Math.random() * 3), pan = Math.random() * 1.6 - 0.8;
      if (kind === 0) for (let i = 0; i < 4; i++) tone(4200, 0.04, { type: 'sine', vol: 0.025, delay: i * 0.09, pan });
      else if (kind === 1) noise(1.6, { vol: 0.05, freq: 700, pan });
      else { tone(600, 0.25, { type: 'sawtooth', vol: 0.03, slide: -200, pan }); tone(560, 0.25, { type: 'sawtooth', vol: 0.03, slide: -200, delay: 0.35, pan }); }
    },

    // ----- big moments -----
    scream() {
      tone(880, 1.3, { type: 'sawtooth', vol: 0.32, slide: -520 });
      tone(935, 1.3, { type: 'square', vol: 0.18, slide: -610 });
      noise(1.3, { vol: 0.45, freq: 5000 });
    },
    chime() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, { type: 'triangle', vol: 0.2, delay: i * 0.22 })); },
    // The power going out: everything winding down.
    powerDown() { tone(300, 1.5, { type: 'sawtooth', vol: 0.15, slide: -260 }); noise(0.4, { vol: 0.2, freq: 400 }); },

    // ----- background hum (the office lights) -----
    humOn() {
      if (!ctx || hum) return;
      const osc = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 60;     // 60 Hz: the buzz of mains electricity
      filter.type = 'lowpass';
      filter.frequency.value = 160;
      gain.gain.value = 0.03;
      osc.connect(filter).connect(gain);
      out(gain, 0);
      osc.start();
      hum = osc;
    },
    humOff() {
      if (hum) { try { hum.stop(); } catch {} hum = null; }
    },
    // Stop every sound that keeps going by itself (the hum and the fan), at the end of a night.
    quiet() {
      this.humOff();
      this.fanOff();
    },
  };
})();
