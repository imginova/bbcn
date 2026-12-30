/* =====================================================================
   sound.js: every sound effect, made from scratch in code.

   There are no sound files. The browser's Web Audio API lets us build
   sounds out of two raw ingredients:
     tone()   a pure note from an "oscillator" (like a synthesizer key)
     noise()  random hiss, filtered to sound like thuds, static or rumble
   Each effect below (door slam, footstep, meow, scream...) is a recipe
   that mixes a few tones and noises. None of them copies a sound or
   song from the real games: they're all made up here.

   Two volume knobs (like ASCII Custom Night: Expanded):
     master  everything, which is how the mute button works
     cues    every sound except Phone Guy's call. While his call plays
             unmuted, duck(true) turns this knob way down, so his voice
             drowns out everything else (on request: he works like he
             does in ASCII UCN).

   Other files just call things like sfx.door('L') or sfx.scream().
   ===================================================================== */

const sfx = (() => {
  // This whole file is wrapped in (() => { ... })(), a function that runs
  // once straight away. Variables inside it (ctx, master...) are private:
  // other files can only use what we `return` at the bottom.

  let ctx = null;       // the audio engine; browsers only allow it after a click or key press
  let master = null;    // the master volume knob
  let cues = null;      // the knob for everything except Phone Guy's call
  let hum = null;       // the background hum of the office lights while you play
  let fanLoop = null;   // the fan's whirr while it's on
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
      cues = ctx.createGain();
      cues.connect(master);
    } catch {
      ctx = null;                        // no audio support: the game simply stays silent
    }
  }

  // Send a sound to the speakers, optionally panned left (-1) or right (+1). `phone` sounds (Phone Guy's
  // ring and voice) skip the cues knob, so ducking never turns him down.
  function out(node, pan, phone) {
    const to = phone ? master : cues;
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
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
  //   phone  true for Phone Guy's sounds (see out above)
  function tone(freq, dur, { type = 'square', vol = 0.2, slide = 0, delay = 0, pan = 0, phone = false } = {}) {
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
    out(gain, pan, phone);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // Play a burst of filtered hiss.
  //   freq + type choose the filter: 'lowpass' keeps the deep part (thuds, rumble),
  //   'highpass' keeps the sharp part (static, crackle).
  function noise(dur, { vol = 0.2, freq = 1000, type = 'lowpass', delay = 0, pan = 0, phone = false } = {}) {
    if (!ctx) return;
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

  // Which speaker a door's sounds come from. Anything else comes from straight ahead.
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
    // Phone Guy's call: true turns every other sound way down, false brings it back.
    duck(on) {
      if (cues) cues.gain.setTargetAtTime(on ? PHONE_DUCK : 1, ctx.currentTime, 0.1);
    },

    // ----- menus and controls -----
    click() { tone(900, 0.03, { vol: 0.05 }); },
    deny() { tone(120, 0.15, { type: 'sawtooth', vol: 0.12 }); },          // "can't do that"
    door(side) {
      noise(0.25, { vol: 0.55, freq: 420, pan: panOf(side) });
      tone(75, 0.25, { type: 'sine', vol: 0.5, slide: -35, pan: panOf(side) });
    },
    cam() { tone(1500, 0.04, { vol: 0.07 }); noise(0.14, { vol: 0.1, freq: 3200, type: 'highpass' }); },
    stat() { noise(0.3, { vol: 0.09, freq: 2600, type: 'highpass' }); },   // camera static
    // The controlled shock (Sparky): a sharp electric crack.
    shock() {
      noise(0.12, { vol: 0.6, freq: 4000, type: 'highpass' });
      tone(1800, 0.25, { type: 'sawtooth', vol: 0.15, slide: -1500 });
      tone(60, 0.3, { type: 'square', vol: 0.15 });
    },
    // The fan: a click as it starts or stops, and a soft whirr while it runs (a looping hiss through a
    // filter, so it keeps going until fanOff stops it).
    fanOn() {
      if (!ctx || fanLoop) return;
      tone(180, 0.2, { type: 'sawtooth', vol: 0.06, slide: 120 });
      if (!noiseBuf) noise(0.01, { vol: 0 });   // makes the hiss buffer if it doesn't exist yet
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      src.buffer = noiseBuf;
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
    // The office getting too hot: a short double beep from the thermostat.
    hot() { tone(1250, 0.08, { type: 'square', vol: 0.06 }); tone(1250, 0.08, { type: 'square', vol: 0.06, delay: 0.14 }); },

    // ----- doors -----
    // Something ran into a shut door and gave up: a cartoon BONK, starting a moment after the door slam
    // (delay), so you hear it clearly even when you shut the door right as it arrives.
    bonk(side) {
      const pan = panOf(side), d = 0.15;
      noise(0.04, { vol: 0.5, freq: 3000, type: 'highpass', delay: d, pan });       // the hit
      tone(700, 0.12, { type: 'sine', vol: 0.6, slide: -380, delay: d, pan });       // "bo-"
      tone(350, 0.3, { type: 'triangle', vol: 0.5, slide: -150, delay: d + 0.03, pan });   // "-onk"
    },
    // Something in a doorway, trying to get in: a thud, a rattling handle and a creak.
    arrive(side, pitch = 110) {
      const pan = panOf(side);
      tone(60, 0.22, { type: 'sine', vol: 0.8, pan });
      for (let i = 0; i < 4; i++) noise(0.05, { vol: 0.45, freq: 2500, type: 'highpass', delay: 0.12 + i * 0.07, pan });
      tone(pitch * 2, 0.5, { type: 'sawtooth', vol: 0.18, slide: pitch * 2, delay: 0.1, pan });
    },
    // Walking a room closer (Bonnie and Chica). progress goes from 0 (at the stage) to 1 (right outside
    // your door): quiet and centered far away, loud and to one side when close.
    step(progress, side, pitch = 90) {
      const vol = Math.min(1, 0.06 + 0.55 * progress * progress);
      const pan = panOf(side) * progress;
      tone(pitch, 0.18, { type: 'sine', vol, slide: -pitch * 0.3, pan });
      noise(0.08, { vol: vol * 0.6, freq: 250 + 600 * progress, pan });
    },

    // ----- Freddy -----
    // A deep "ho-ho-ho" laugh each time he moves. n = 1 to 4: louder and further right each time.
    laugh(n) {
      const vol = 0.08 + n * 0.09, pan = 0.2 * n;
      for (let i = 0; i < 3; i++) {
        tone(150 - i * 12, 0.2, { type: 'sawtooth', vol, slide: -50, delay: i * 0.22, pan });
        tone(75 - i * 6, 0.2, { type: 'sine', vol: vol * 0.8, delay: i * 0.22, pan });
      }
    },
    // The power is out and Freddy is coming: a slow, wobbly music-box tune (made up here, not the real one).
    powerTune() {
      const notes = [392, 440, 392, 330, 349, 392, 330, 294, 330, 262];
      notes.forEach((f, i) => tone(f, 0.45, { type: 'triangle', vol: 0.12, delay: i * 0.55, slide: (i % 2 ? -8 : 8) }));
    },

    // ----- Foxy and Dark Foxy -----
    // Leaving the cove: fast, heavy running steps toward the left door.
    run() { for (let i = 0; i < 8; i++) noise(0.07, { vol: 0.15 + i * 0.06, freq: 600, delay: i * 0.3, pan: -0.3 - i * 0.07 }); },
    // Slamming into the shut left door.
    bang() {
      noise(0.4, { vol: 0.9, freq: 300, pan: -0.8 });
      tone(55, 0.4, { type: 'sine', vol: 0.7, slide: -20, pan: -0.8 });
      for (let i = 0; i < 3; i++) noise(0.08, { vol: 0.5, freq: 1500, type: 'highpass', delay: 0.15 + i * 0.12, pan: -0.8 });
    },
    // Watched back behind the curtain: a quick swish.
    foxyBack() { noise(0.25, { vol: 0.2, freq: 1800, type: 'highpass' }); tone(500, 0.2, { type: 'triangle', vol: 0.08, slide: -250 }); },
    // Dark Foxy getting angry while you stare at him: a low growl that gets louder.
    growl(anger) { tone(70 + 30 * anger, 0.3, { type: 'sawtooth', vol: 0.04 + 0.16 * anger, slide: -20 }); },

    // ----- Endo-01 -----
    // A burst of crackling static from the doorway he's in.
    endoIn(side) {
      for (let i = 0; i < 4; i++) noise(0.18, { vol: 0.35, freq: 2500 + i * 400, type: 'highpass', delay: i * 0.15, pan: panOf(side) });
      tone(95, 0.7, { type: 'square', vol: 0.06, pan: panOf(side) });
    },
    endoOut(side) { noise(0.4, { vol: 0.15, freq: 3000, type: 'highpass', pan: panOf(side) }); },

    // ----- Golden Freddy -----
    // A low, wobbling whisper that seems to come from right in front of you.
    goldenIn() {
      noise(1.0, { vol: 0.3, freq: 700 });
      tone(55, 1.0, { type: 'sawtooth', vol: 0.25, slide: -15 });
      tone(58, 1.0, { type: 'sine', vol: 0.25, slide: 20 });
    },
    goldenOut() { tone(220, 0.5, { type: 'sine', vol: 0.15, slide: -180 }); },

    // ----- Hallucination Bonnie and Purple Freddy -----
    // The hallucinations flickering: a glitchy stutter of static and a sour tone.
    glitch() {
      for (let i = 0; i < 3; i++) noise(0.05, { vol: 0.25, freq: 3500, type: 'highpass', delay: i * 0.09 });
      tone(233 + Math.random() * 40, 0.2, { type: 'sawtooth', vol: 0.06 });
    },
    // The fan clears your head: a soft, rising breath.
    clear() { noise(0.5, { vol: 0.12, freq: 900 }); tone(300, 0.4, { type: 'sine', vol: 0.08, slide: 300 }); },
    // Their jumpscare: shorter than a real one, because it doesn't end the night.
    miniScream() {
      tone(990, 0.6, { type: 'sawtooth', vol: 0.25, slide: -500 });
      noise(0.6, { vol: 0.35, freq: 5000 });
    },
    // Purple Freddy noticing you on his camera: a quiet, low hum that rises the longer you look.
    stare(fear) { tone(110 + 120 * fear, 0.25, { type: 'sine', vol: 0.03 + 0.12 * fear }); },

    // ----- Sugar -----
    // A soft paw step somewhere in the building.
    paw() { noise(0.05, { vol: 0.06, freq: 900 }); },
    // In a hall corner, one move from your office: a meow from that side.
    meow(side) {
      tone(700, 0.35, { type: 'triangle', vol: 0.2, slide: 300, pan: panOf(side) });
      tone(1000, 0.3, { type: 'triangle', vol: 0.14, slide: -500, delay: 0.3, pan: panOf(side) });
    },

    // ----- Cupcake -----
    // Showing up: a bright little "ta-da" chirp, then a soft chirp now and then while he waits.
    cupIn() { [1047, 1319, 1568].forEach((f, i) => tone(f, 0.1, { type: 'square', vol: 0.1, delay: i * 0.09 })); },
    cupChirp() { tone(1760, 0.06, { type: 'square', vol: 0.06 }); },
    pop() { tone(500, 0.08, { type: 'sine', vol: 0.3, slide: 700 }); },

    // ----- Phone Guy -----
    // The phone ringing, and his voice: a mumble of short tinny notes (the words are in the captions).
    ring() {
      tone(880, 0.35, { type: 'square', vol: 0.08, phone: true });
      tone(1100, 0.35, { type: 'square', vol: 0.06, delay: 0.4, phone: true });
    },
    talk() {
      noise(0.3, { vol: 0.05, freq: 2000, type: 'highpass', phone: true });
      for (let i = 0; i < 6; i++) tone(180 + Math.random() * 90, 0.09, { type: 'square', vol: 0.05, delay: i * 0.13, phone: true });
    },
    hangUp() { tone(440, 0.1, { type: 'square', vol: 0.06, phone: true }); tone(330, 0.15, { type: 'square', vol: 0.06, delay: 0.12, phone: true }); },

    // ----- Sparky -----
    // Banging around in the kitchen: pots and pans, from a little to the right.
    clang() {
      noise(0.15, { vol: 0.4, freq: 2200, type: 'highpass', pan: 0.3 });
      tone(400 + Math.random() * 500, 0.25, { type: 'triangle', vol: 0.15, slide: -100, pan: 0.3 });
    },
    // Shocked: a yelp, and he runs off.
    yelp() { tone(1200, 0.25, { type: 'triangle', vol: 0.18, slide: 600 }); tone(900, 0.3, { type: 'triangle', vol: 0.1, slide: -500, delay: 0.25 }); },

    // ----- the building itself -----
    // Now and then something far away: a chair scraping, a drip, a distant door.
    ambient() {
      const kind = Math.floor(Math.random() * 3), pan = Math.random() * 1.6 - 0.8;
      if (kind === 0) { tone(110 + Math.random() * 60, 0.6, { type: 'triangle', vol: 0.04, slide: -30, pan }); noise(0.3, { vol: 0.04, freq: 900, pan }); }
      else if (kind === 1) tone(1800 + Math.random() * 600, 0.05, { type: 'sine', vol: 0.04, slide: -900, pan });
      else noise(0.8, { vol: 0.05, freq: 200, pan });
    },

    // ----- big moments -----
    powerDown() { tone(440, 1.8, { type: 'sawtooth', vol: 0.14, slide: -400 }); },
    scream() {
      tone(880, 1.3, { type: 'sawtooth', vol: 0.32, slide: -520 });
      tone(935, 1.3, { type: 'square', vol: 0.18, slide: -610 });
      noise(1.3, { vol: 0.45, freq: 5000 });
    },
    chime() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, { type: 'triangle', vol: 0.2, delay: i * 0.22 })); },

    // ----- background hum (the office lights) -----
    humOn() {
      if (!ctx || hum) return;
      const osc = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 60;     // 60 Hz: the buzz of mains electricity
      filter.type = 'lowpass';
      filter.frequency.value = 160;
      gain.gain.value = 0.035;
      osc.connect(filter).connect(gain);
      out(gain, 0);
      osc.start();
      hum = osc;
    },
    humOff() {
      if (hum) { try { hum.stop(); } catch {} hum = null; }
    },
    // Stop every sound that keeps going by itself (the hum, the fan, the ducking), at the end of a night.
    quiet() {
      this.humOff();
      this.fanOff();
      this.duck(false);
    },
  };
})();
