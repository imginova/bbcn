/* =====================================================================
   sound.js: every sound effect, made from scratch in code.

   There are no sound files. The browser's Web Audio API lets us build
   sounds out of two raw ingredients:
     tone()   a pure note from an "oscillator" (like a synthesizer key)
     noise()  random hiss, filtered to sound like thuds, static or rumble
   Each effect below (mask, vent clank, giggle, scream...) is a recipe
   that mixes a few tones and noises. None of them copies a sound or
   song from the real games: they're all made up here.

   Everything goes through one "master" volume knob, which is how the
   mute button works. (The second knob, `cues`, comes from FNAF 1:
   Expanded, where Phone Guy's call turned it down; here it just
   passes everything through.)

   Other files just call things like sfx.mask(true) or sfx.scream().
   ===================================================================== */

const sfx = (() => {
  // This whole file is wrapped in (() => { ... })(), a function that runs
  // once straight away. Variables inside it (ctx, master...) are private:
  // other files can only use what we `return` at the bottom.

  let ctx = null;       // the audio engine; browsers only allow it after a click or key press
  let master = null;    // the master volume knob
  let cues = null;      // a second knob every sound goes through (see the top of this file)
  let hum = null;       // the background hum of the office lights while you play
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

  // Send a sound to the speakers, optionally panned left (-1) or right (+1). A sound marked `phone` would
  // skip the cues knob (FNAF 1: Expanded used that for Phone Guy; nothing here does).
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
  //   phone  skip the cues knob (see out above)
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

  // Everything below is what other files can use: sfx.init(), sfx.mask(true), ...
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
    key() { tone(1400, 0.03, { type: 'square', vol: 0.06 }); },            // a typed letter
    cam() { tone(1500, 0.04, { vol: 0.07 }); noise(0.14, { vol: 0.1, freq: 3200, type: 'highpass' }); },
    stat() { noise(0.3, { vol: 0.09, freq: 2600, type: 'highpass' }); },   // camera static
    // Putting a mask on (a muffled thump and your own breathing) or taking it off (a lighter click).
    mask(on) {
      if (on) { noise(0.15, { vol: 0.35, freq: 300 }); noise(0.8, { vol: 0.06, freq: 500, delay: 0.2 }); }
      else tone(600, 0.05, { vol: 0.08 });
    },
    // The vent cover sliding across.
    cover() { noise(0.25, { vol: 0.35, freq: 1500 }); tone(260, 0.2, { type: 'square', vol: 0.06, slide: -100 }); },
    // Someone fooled by your mask (or sent away): a soft, falling sigh.
    fooled() { tone(330, 0.5, { type: 'triangle', vol: 0.14, slide: -180 }); noise(0.3, { vol: 0.08, freq: 700, delay: 0.1 }); },
    // Blocked by the vent cover: a BONK from that side.
    bonk(side) {
      const pan = panOf(side), d = 0.05;
      noise(0.04, { vol: 0.5, freq: 3000, type: 'highpass', delay: d, pan });
      tone(700, 0.12, { type: 'sine', vol: 0.6, slide: -380, delay: d, pan });
      tone(350, 0.3, { type: 'triangle', vol: 0.5, slide: -150, delay: d + 0.03, pan });
    },

    // ----- the hallway -----
    // Someone walking into the hallway in front of you: a few quick, light steps.
    hallSteps() { for (let i = 0; i < 4; i++) noise(0.07, { vol: 0.12 + i * 0.05, freq: 700, delay: i * 0.18 }); },
    // Withered Freddy or Chica a room closer: a heavy, clanking step, louder the closer they are.
    heavyStep(progress) {
      const vol = 0.05 + 0.5 * progress * progress;
      tone(70, 0.25, { type: 'sine', vol, slide: -20 });
      noise(0.12, { vol: vol * 0.7, freq: 400 });
      tone(900, 0.05, { type: 'square', vol: vol * 0.15, delay: 0.05 });
    },
    // The audio lure: a short, tinny voice clip from that room's speaker.
    lure() {
      tone(520, 0.12, { type: 'square', vol: 0.1 });
      tone(780, 0.12, { type: 'square', vol: 0.1, delay: 0.14 });
      tone(650, 0.18, { type: 'square', vol: 0.1, delay: 0.28 });
    },
    // Withered Foxy: a growl as he appears, a step closer, and a yelp when the light pushes him back.
    foxyIn() { tone(90, 0.6, { type: 'sawtooth', vol: 0.12, slide: 30 }); },
    foxyStep(progress) { noise(0.1, { vol: 0.1 + 0.4 * progress, freq: 600 }); tone(110, 0.15, { type: 'sawtooth', vol: 0.05 + 0.15 * progress }); },
    foxyBack() { noise(0.25, { vol: 0.2, freq: 1800, type: 'highpass' }); tone(500, 0.2, { type: 'triangle', vol: 0.08, slide: -250 }); },

    // ----- the vents -----
    // Someone crawling a section closer: a metal clank from that side, louder the closer it is.
    ventMove(progress, side) {
      const vol = 0.05 + 0.35 * progress, pan = panOf(side) * (0.3 + 0.5 * progress);
      tone(320 + 200 * progress, 0.08, { type: 'square', vol: vol * 0.5, pan });
      noise(0.12, { vol, freq: 1400, type: 'highpass', pan });
    },
    // Toy Chica's own sounds, so you can tell her apart from the other crawlers (on request: "give toy
    // chica audio cues"). Her crawl is a lighter, tinny scrape with a little squeak on top; like the
    // clank, it gets louder and further to her side the closer she is.
    tchMove(progress, side) {
      const vol = 0.05 + 0.3 * progress, pan = panOf(side) * (0.3 + 0.6 * progress);
      noise(0.16, { vol, freq: 2600, type: 'highpass', pan });
      tone(900 + 300 * progress, 0.07, { type: 'triangle', vol: vol * 0.6, slide: 400, delay: 0.05, pan });
    },
    // Reaching the vent opening: a loud, bright "ding-ding-DING" from that side (left = Freddy mask,
    // right = Bonnie mask).
    tchArrive(side) {
      const pan = panOf(side);
      noise(0.1, { vol: 0.3, freq: 2000, type: 'highpass', pan });
      [784, 988, 1319].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.22, delay: 0.05 + i * 0.11, pan }));
    },
    // Still waiting at the opening: a soft two-note chirp from her side every TC_CHIRP seconds.
    tchWait(side) {
      const pan = panOf(side);
      tone(1047, 0.07, { type: 'triangle', vol: 0.1, pan });
      tone(1319, 0.09, { type: 'triangle', vol: 0.1, delay: 0.09, pan });
    },
    // Fooled: the chirp falls and she scrapes back up the vent, fading away.
    tchLeave(side) {
      const pan = panOf(side);
      tone(1319, 0.35, { type: 'triangle', vol: 0.14, slide: -800, pan });
      for (let i = 0; i < 3; i++) noise(0.1, { vol: 0.18 - i * 0.05, freq: 2600, type: 'highpass', delay: 0.2 + i * 0.15, pan: pan * (1 - i * 0.25) });
    },
    // Mangle's broken radio: a burst of garbled static and beeps.
    mangleRadio() {
      noise(0.25, { vol: 0.15, freq: 2500, type: 'highpass' });
      for (let i = 0; i < 3; i++) tone(400 + Math.random() * 900, 0.05, { type: 'square', vol: 0.06, delay: i * 0.07 });
    },
    // Mangle dropping into your office, and Mangle crawling away (the owner's "sound cue for leaving").
    mangleIn() { noise(0.4, { vol: 0.5, freq: 900 }); tone(1600, 0.3, { type: 'sawtooth', vol: 0.12, slide: -1200 }); },
    mangleLeave(side) {
      for (let i = 0; i < 5; i++) noise(0.08, { vol: 0.25 - i * 0.04, freq: 1600, type: 'highpass', delay: i * 0.12, pan: panOf(side) });
      tone(700, 0.4, { type: 'square', vol: 0.05, slide: -400, pan: panOf(side) });
    },

    // ----- under the desk -----
    // Balloon Boy's cheerful (creepy) "hel-lo", and JJ's higher giggle.
    bbHi() {
      tone(660, 0.18, { type: 'square', vol: 0.15 });
      tone(880, 0.25, { type: 'square', vol: 0.15, delay: 0.2 });
    },
    jjHi() { for (let i = 0; i < 4; i++) tone(1200 + i * 90, 0.06, { type: 'triangle', vol: 0.12, delay: i * 0.08 }); },
    // Running off with your flashlight or your masks: a giggle that runs away.
    bbSteal() { for (let i = 0; i < 6; i++) tone(1300 - i * 90, 0.07, { type: 'triangle', vol: 0.16, delay: i * 0.08 }); },
    miniScream() { tone(990, 0.6, { type: 'sawtooth', vol: 0.25, slide: -500 }); noise(0.6, { vol: 0.35, freq: 5000 }); },

    // ----- in the office -----
    // The golden ones: a low, wobbling whisper right in front of you, and a fading tone when they go.
    goldenIn() {
      noise(1.0, { vol: 0.3, freq: 700 });
      tone(55, 1.0, { type: 'sawtooth', vol: 0.25, slide: -15 });
      tone(58, 1.0, { type: 'sine', vol: 0.25, slide: 20 });
    },
    goldenOut() { tone(220, 0.5, { type: 'sine', vol: 0.15, slide: -180 }); },
    // Withered Bonnie: a deep, grinding hum as he appears, footsteps as he leaves, a grab when he takes a mask.
    wbIn() { noise(0.6, { vol: 0.3, freq: 350 }); tone(65, 0.8, { type: 'sawtooth', vol: 0.3, slide: 20 }); },
    wbOut() { for (let i = 0; i < 3; i++) noise(0.1, { vol: 0.2 - i * 0.05, freq: 400, delay: i * 0.25 }); },
    wbTake() { noise(0.2, { vol: 0.5, freq: 600 }); tone(200, 0.3, { type: 'sawtooth', vol: 0.15, slide: -120 }); },
    // Shadow Freddy: a long, low breath as he appears, a fading tone when the light sends him away.
    shadowIn() { noise(1.4, { vol: 0.18, freq: 250 }); tone(45, 1.4, { type: 'sine', vol: 0.2, slide: 10 }); },
    shadowOut() { tone(300, 0.4, { type: 'sine', vol: 0.12, slide: -250 }); },

    // ----- the music box -----
    boxWarn() {
      tone(1568, 0.25, { type: 'triangle', vol: 0.12 });
      tone(1175, 0.3, { type: 'triangle', vol: 0.12, delay: 0.2 });
    },
    // The box running out: a tinny tune that speeds up and gets louder, right before the Puppet comes.
    boxTune() {
      const notes = [523, 659, 784, 659, 523, 587, 698, 587, 523, 494, 523, 392];
      let t = 0;
      notes.forEach((freq, i) => {
        tone(freq, 0.3, { type: 'triangle', vol: 0.1 + i * 0.02, delay: t });
        t += 0.42 - i * 0.022;
      });
    },

    // ----- on the cameras -----
    // Mini Music Man starting to follow you (a tiny clash of cymbals and a tune), and going back.
    mmmTune() {
      noise(0.15, { vol: 0.2, freq: 6000, type: 'highpass' });
      [784, 988, 1175, 988].forEach((f, i) => tone(f, 0.12, { type: 'square', vol: 0.06, delay: 0.15 + i * 0.13 }));
    },
    mmmBack() { [1175, 988, 784].forEach((f, i) => tone(f, 0.1, { type: 'square', vol: 0.05, delay: i * 0.1 })); },
    // Shadow BB leaving something somewhere: a faint, far-off giggle.
    sbbIn() { for (let i = 0; i < 3; i++) tone(900 - i * 60, 0.08, { type: 'triangle', vol: 0.05, delay: i * 0.12 }); },
    pop() { tone(500, 0.08, { type: 'sine', vol: 0.3, slide: 700 }); },
    // RWQFSFASXC: a burst of glitchy noise as he appears, and a clean beep when his name is typed.
    rwqIn() {
      for (let i = 0; i < 6; i++) tone(200 + Math.random() * 1800, 0.05, { type: 'square', vol: 0.1, delay: i * 0.05 });
      noise(0.4, { vol: 0.2, freq: 3000, type: 'highpass' });
    },
    rwqOut() { tone(880, 0.1, { type: 'sine', vol: 0.12 }); tone(1320, 0.15, { type: 'sine', vol: 0.12, delay: 0.1 }); },

    // ----- the building itself -----
    // Now and then something far away: a scrape, a drip, a distant door.
    ambient() {
      const kind = Math.floor(Math.random() * 3), pan = Math.random() * 1.6 - 0.8;
      if (kind === 0) { tone(110 + Math.random() * 60, 0.6, { type: 'triangle', vol: 0.04, slide: -30, pan }); noise(0.3, { vol: 0.04, freq: 900, pan }); }
      else if (kind === 1) tone(1800 + Math.random() * 600, 0.05, { type: 'sine', vol: 0.04, slide: -900, pan });
      else noise(0.8, { vol: 0.05, freq: 200, pan });
    },

    // ----- big moments -----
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
  };
})();
