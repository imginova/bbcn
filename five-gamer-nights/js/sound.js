/* =====================================================================
   sound.js: every sound in the game.

   Two kinds of sound:
   1. SOUND EFFECTS, made from scratch in code. The browser's Web Audio
      API lets us build sounds out of two raw ingredients:
        tone()   a pure note from an "oscillator" (like a synthesizer key)
        noise()  random hiss, filtered to sound like thuds, static or rumble
      Each effect below (door slam, knock, scream...) is a recipe that
      mixes a few tones and noises. None of them copies a sound or song
      from the real games.
   2. VOICES: the owner's own recordings (death lines and Freddy's laugh),
      packed into js/voices.js. sfx.voice() plays one through a made-up
      "old animatronic speaker", so they sound like they come out of a
      worn-out robot (see "the voices" below).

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
  let hum = null;       // the background electrical hum while you play
  let noiseBuf = null;  // 2 seconds of random hiss, made once and reused
  let muted = store.get('muted', false);
  let silenced = false;   // SP Ballora's night (data.js): every sound off, whatever the Sound button says
  const VOL = 0.6;      // master volume when not muted
  // The owner's voice recordings can be switched off on their own (on request, 2026-12-13: "an option
  // to not have voice lines"). Then every voice() call plays nothing, so death lines and Cupcake.toy's
  // clips go quiet and Freddy's laugh falls back to the made-up "ho-ho-ho" the other ASCII games use.
  let voicesOn = store.get('voices', true);
  let lastVoice = null;  // the voice playing most recently, so switching voices off can stop it

  // Start the audio engine. Called on the first click or key press.
  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted || silenced ? 0 : VOL;
      master.connect(ctx.destination);   // destination = your speakers
      unpackVoices();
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

  // The 2 seconds of random hiss that noise() and the voices' static are cut from.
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
  //   'highpass' keeps the sharp part (static, crackle).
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

  // Which speaker a door's sounds come from.
  const panOf = side => side === 'L' ? -0.8 : 0.8;

  // ---------- the voices ----------
  // js/voices.js holds every recording as base64 text (VOICE_FILES). When the audio engine starts,
  // each one is turned back into bytes and "decoded" (unpacked from mp3 into raw sound the engine can
  // play). Decoding happens in the background, so a recording is ready a moment later.
  const voices = {};   // name -> the decoded recording (an AudioBuffer)
  const voiceNames = () => typeof VOICE_FILES === 'undefined' ? [] : Object.keys(VOICE_FILES);
  function unpackVoices() {
    for (const name of voiceNames()) {
      // atob() turns base64 text back into a "binary string": one character per byte.
      const bin = atob(VOICE_FILES[name]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      ctx.decodeAudioData(bytes.buffer).then(buf => { voices[name] = buf; }).catch(() => {});
    }
  }

  // The crunch: a "wave shaper" bends the sound's shape so loud parts get squashed flat, which is what
  // an overdriven speaker does. curve[i] says what each input level comes out as. k is how hard it bends.
  const curves = {};
  function crunchCurve(amount) {
    if (curves[amount]) return curves[amount];
    const k = amount * 40, n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1) * 2 - 1;   // from -1 to +1
      curve[i] = (1 + k) * x / (1 + k * Math.abs(x));
    }
    return (curves[amount] = curve);
  }

  // Play recording `name` through the animatronic speaker. VOICE_FX (config.js) is the speaker, and
  // `style` changes some of its settings (VOICE_STYLE has one per character). `vol` and `pan` are
  // extra loudness and left/right, and `offset` starts that many seconds in (to carry on after a pause).
  // The chain the sound goes through, like guitar pedals in a row:
  //   recording -> cut the deep bass -> cut the high treble -> a honky middle boost -> crunch -> volume
  //   (+ an echo, + a little static underneath) -> speakers
  // Returns a handle with stop(), or null if the recording isn't there (or isn't unpacked yet), or if
  // the player switched voices off (the Voices button at the top).
  function voice(name, { style = {}, vol = 1, pan = 0, offset = 0 } = {}) {
    const buf = voices[name];
    if (!ctx || !buf || !voicesOn) return null;
    const fx = { ...VOICE_FX, ...style };   // the speaker's settings, with this style's changes on top
    const from = offset * fx.pitch;          // seconds into the recording (a slower voice is further behind)
    if (from >= buf.duration) return null;
    const t = ctx.currentTime, length = (buf.duration - from) / fx.pitch;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = fx.pitch;
    const lowCut = ctx.createBiquadFilter(); lowCut.type = 'highpass'; lowCut.frequency.value = fx.low;
    const highCut = ctx.createBiquadFilter(); highCut.type = 'lowpass'; highCut.frequency.value = fx.high;
    const honk = ctx.createBiquadFilter(); honk.type = 'peaking'; honk.frequency.value = 1800; honk.gain.value = 5;
    const crunch = ctx.createWaveShaper(); crunch.curve = crunchCurve(fx.crunch);
    const level = ctx.createGain(); level.gain.value = fx.vol * vol / (1 + fx.crunch);   // crunch makes it louder, so turn it down to match
    const bus = ctx.createGain();   // where everything meets before the speakers
    src.connect(lowCut).connect(highCut).connect(honk).connect(crunch).connect(level).connect(bus);
    out(bus, pan);

    const extras = [];   // other sound sources to stop along with the voice
    // The wobble: a slow wave nudging the pitch up and down, like a worn-out tape.
    if (fx.wobble && src.detune) {
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = 5;
      depth.gain.value = fx.wobble;
      lfo.connect(depth).connect(src.detune);
      lfo.start(t);
      extras.push(lfo);
    }
    // The echo: a copy, a quarter of a second later and quieter, fed back into itself.
    if (fx.echo) {
      const delay = ctx.createDelay(1), feedback = ctx.createGain();
      delay.delayTime.value = 0.24;
      feedback.gain.value = fx.echo;
      level.connect(delay).connect(feedback).connect(delay);
      feedback.connect(bus);
    }
    // The static: a quiet hiss for as long as the voice plays.
    if (fx.hiss) {
      const n = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = hiss();
      n.loop = true;
      band.type = 'bandpass';
      band.frequency.value = 2500;
      g.gain.value = fx.hiss * vol;
      n.connect(band).connect(g).connect(bus);
      n.start(t);
      n.stop(t + length + 0.1);
      extras.push(n);
    }
    src.start(t, from);
    src.onended = () => { for (const e of extras) { try { e.stop(); } catch {} } };
    lastVoice = {
      length,
      stop() { try { src.stop(); } catch {} },
    };
    return lastVoice;
  }
  // Read `text` out loud with the computer's built-in text-to-speech (speechSynthesis, part of the
  // browser, no files needed). It doesn't go through the volume knob above, so it checks the mute itself
  // and stays quiet. Returns a handle like voice()'s (its length is a guess: about 0.4 s a word), or null
  // if the browser can't speak or the sound is off.
  function speak(text) {
    if (muted || silenced || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return null;
    const line = new SpeechSynthesisUtterance(text);
    line.volume = 0.5;   // voices on the quiet side, like the recordings
    speechSynthesis.cancel();   // never two lines at once
    speechSynthesis.speak(line);
    return { length: 1 + text.split(' ').length * 0.4, stop() { speechSynthesis.cancel(); } };
  }
  // Stop any text-to-speech line that's being read out.
  const hushSpeech = () => { if (window.speechSynthesis) speechSynthesis.cancel(); };
  // How long recording `name` plays for, in seconds, in a given style (0 if it isn't unpacked yet).
  const voiceLength = (name, style = {}) => voices[name] ? voices[name].duration / ({ ...VOICE_FX, ...style }).pitch : 0;

  // Everything below is what other files can use: sfx.init(), sfx.door('L'), ...
  return {
    init,
    voice,
    voiceLength,
    get muted() { return muted; },
    get voicesOn() { return voicesOn; },
    // Switch the owner's voice recordings on or off (saved, like the sound setting).
    toggleVoices() {
      voicesOn = !voicesOn;
      store.set('voices', voicesOn);
      if (!voicesOn && lastVoice) { lastVoice.stop(); lastVoice = null; }   // hush one that's talking now
      if (voicesOn) hushSpeech();   // and the text-to-speech Cupcake.toy uses while voices are off
    },
    // Put the audio engine to sleep while the page is hidden (another tab or window is in front),
    // and wake it when you come back. A sleeping engine uses no computer power.
    sleep() { if (ctx && ctx.state === 'running') ctx.suspend(); hushSpeech(); },
    wake() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    // SP Ballora: silence everything for the night (on), or bring the sound back (off).
    silence(on) {
      silenced = on;
      if (master) master.gain.value = muted || silenced ? 0 : VOL;
      if (on) hushSpeech();
    },
    toggleMute() {
      muted = !muted;
      store.set('muted', muted);
      if (master) master.gain.value = muted || silenced ? 0 : VOL;
      if (muted) hushSpeech();
    },

    // One of character `id`'s death lines (recordings named like fre_kill1, fre_kill2...), picked at
    // random, in that character's voice. Returns its handle, or null if none are recorded.
    deathLine(id) {
      const lines = voiceNames().filter(n => n.startsWith(id + '_kill'));
      return lines.length ? voice(pick(lines), { style: VOICE_STYLE[id], vol: 1.2 }) : null;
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
    // Putting the mask on (muffled thump) or taking it off (lighter click).
    mask(on) { on ? noise(0.15, { vol: 0.35, freq: 300 }) : tone(600, 0.05, { vol: 0.08 }); },
    // Turning around in your chair: a short creak of the chair and a swish.
    turn() { tone(260, 0.12, { type: 'triangle', vol: 0.06, slide: 80 }); noise(0.18, { vol: 0.06, freq: 900 }); },

    // ----- doors -----
    // Something ran into a shut door and gave up: a cartoon BONK. It starts a moment after the door
    // slam (delay), so you hear it clearly even when you shut the door right as it arrives.
    bonk(side) {
      const pan = panOf(side), d = 0.15;
      noise(0.04, { vol: 0.5, freq: 3000, type: 'highpass', delay: d, pan });       // the hit
      tone(700, 0.12, { type: 'sine', vol: 0.6, slide: -380, delay: d, pan });       // "bo-"
      tone(350, 0.3, { type: 'triangle', vol: 0.5, slide: -150, delay: d + 0.03, pan });   // "-onk"
    },
    // Something in a doorway, trying to get in: a thud, a rattling handle and a creak.
    arrive(side, pitch = 110) {
      const pan = panOf(side);
      tone(60, 0.22, { type: 'sine', vol: 0.8, pan });                       // thud
      for (let i = 0; i < 4; i++) {                                           // rattle, rattle...
        noise(0.05, { vol: 0.45, freq: 2500, type: 'highpass', delay: 0.12 + i * 0.07, pan });
      }
      tone(pitch * 2, 0.5, { type: 'sawtooth', vol: 0.18, slide: pitch * 2, delay: 0.1, pan });   // creak
    },
    // Walking a room closer. progress goes from 0 (at the stage) to 1 (at your door):
    // quiet and centered far away, loud and to one side when close.
    step(progress, side, pitch = 90) {
      const vol = Math.min(1, 0.04 + 0.55 * progress * progress);
      const pan = panOf(side) * progress;
      tone(pitch, 0.18, { type: 'sine', vol, slide: -pitch * 0.3, pan });
      noise(0.08, { vol: vol * 0.6, freq: 250 + 600 * progress, pan });
    },
    // Bonnie waiting behind the shut left door: two knocks.
    knock(side) {
      const pan = panOf(side);
      for (let i = 0; i < 2; i++) {
        tone(95, 0.1, { type: 'sine', vol: 0.6, slide: -30, delay: i * 0.17, pan });
        noise(0.06, { vol: 0.35, freq: 700, delay: i * 0.17, pan });
      }
    },

    // ----- Freddy -----
    // His laugh as he moves, from the side he's heading to. n = 1, 2 or 3: each one is louder and
    // further to that side, so you can tell how close he is. It's the owner's recording (fre_laugh) if
    // there is one and voices are on, otherwise the made-up "ho-ho-ho" from the other ASCII games.
    laugh(n, side) {
      const dir = side === 'L' ? -1 : 1;
      if (voice('fre_laugh', { style: VOICE_STYLE.fre, vol: 0.3 + n * 0.25, pan: dir * 0.3 * n })) return;
      const vol = 0.1 + n * 0.12, pan = dir * 0.3 * n;
      for (let i = 0; i < 3; i++) {
        tone(150 - i * 12, 0.2, { type: 'sawtooth', vol, slide: -50, delay: i * 0.22, pan });
        tone(75 - i * 6, 0.2, { type: 'sine', vol: vol * 0.8, delay: i * 0.22, pan });
      }
    },
    // Freddy pushing at a shut door: the shutter shaking in its frame.
    rattle(side) {
      const pan = panOf(side);
      tone(55, 0.3, { type: 'sine', vol: 0.5, pan });
      for (let i = 0; i < 5; i++) noise(0.05, { vol: 0.3, freq: 1800, type: 'highpass', delay: i * 0.06, pan });
    },
    // Freddy in your office. Through a shut door (`forced`), first a metal screech as he gets past it.
    freddyIn(forced) {
      const d = forced ? 0.35 : 0;
      if (forced) { tone(900, 0.35, { type: 'sawtooth', vol: 0.12, slide: -500 }); noise(0.3, { vol: 0.4, freq: 2500, type: 'highpass' }); }
      noise(0.5, { vol: 0.4, freq: 300, delay: d });
      tone(48, 1.0, { type: 'sawtooth', vol: 0.3, slide: 12, delay: d });
      tone(96, 0.7, { type: 'square', vol: 0.06, delay: d + 0.2 });
    },
    // Fooled by the mask: a disappointed grumble as he goes back to the stage.
    freddyOut() {
      tone(110, 0.3, { type: 'sawtooth', vol: 0.18, slide: -30 });
      tone(90, 0.45, { type: 'sawtooth', vol: 0.18, slide: -40, delay: 0.3 });
    },

    // ----- Foxy -----
    // Leaving the cove: fast, heavy running steps toward the left door.
    run() { for (let i = 0; i < 8; i++) noise(0.07, { vol: 0.15 + i * 0.06, freq: 600, delay: i * 0.3, pan: -0.3 - i * 0.07 }); },
    // Slamming into the shut left door.
    bang() {
      noise(0.4, { vol: 0.9, freq: 300, pan: -0.8 });
      tone(55, 0.4, { type: 'sine', vol: 0.7, slide: -20, pan: -0.8 });
      for (let i = 0; i < 3; i++) noise(0.08, { vol: 0.5, freq: 1500, type: 'highpass', delay: 0.15 + i * 0.12, pan: -0.8 });
    },
    // Flashed back behind the curtain: a quick swish.
    foxyBack() { noise(0.25, { vol: 0.2, freq: 1800, type: 'highpass' }); tone(500, 0.2, { type: 'triangle', vol: 0.08, slide: -250 }); },

    // ----- the Puppet's music box -----
    // Winding it all the way up in one go: a fast run of ticks.
    windUp() { for (let i = 0; i < 8; i++) tone(2000 + i * 60, 0.025, { vol: 0.06, delay: i * 0.035 }); },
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
        t += 0.42 - i * 0.022;   // each gap a little shorter than the last
      });
    },

    // ----- tokens, the shop tab and the tools (tools.js) -----
    coin() { tone(1319, 0.08, { type: 'square', vol: 0.08 }); tone(1760, 0.25, { type: 'square', vol: 0.08, delay: 0.07 }); },
    buy() { tone(1047, 0.06, { vol: 0.08 }); tone(1568, 0.06, { vol: 0.08, delay: 0.07 }); noise(0.2, { vol: 0.2, freq: 3000, type: 'highpass', delay: 0.12 }); },
    // The beartrap catching whoever was about to get you: a big metal SNAP.
    snap() {
      noise(0.08, { vol: 0.9, freq: 4000, type: 'highpass' });
      tone(220, 0.25, { type: 'square', vol: 0.3, slide: -150 });
      noise(0.5, { vol: 0.4, freq: 600, delay: 0.05 });
    },
    zap() {
      for (let i = 0; i < 6; i++) tone(180 + Math.random() * 400, 0.05, { type: 'sawtooth', vol: 0.18, delay: i * 0.04 });
      noise(0.3, { vol: 0.35, freq: 5000, type: 'highpass' });
    },
    // Something moving through the vents: a hollow metal clank, louder the closer it is (0 to 1).
    ventMove(progress) {
      const vol = 0.05 + 0.4 * progress;
      tone(160 + progress * 80, 0.12, { type: 'triangle', vol, slide: -60 });
      noise(0.1, { vol: vol * 0.8, freq: 1200, type: 'highpass' });
    },
    // Something climbing into your office vent: scraping, then a thump right above you.
    ventIn() {
      for (let i = 0; i < 4; i++) noise(0.08, { vol: 0.4, freq: 2200, type: 'highpass', delay: i * 0.09 });
      tone(70, 0.3, { type: 'sine', vol: 0.6, delay: 0.4 });
    },
    // The audio lure playing in a vent: a little robot "hello?" made of two beeps.
    lure() { tone(660, 0.12, { type: 'square', vol: 0.06 }); tone(880, 0.18, { type: 'square', vol: 0.06, delay: 0.14 }); },
    // Switching the heater or the fan on or off.
    toggle(on) { tone(on ? 700 : 450, 0.06, { vol: 0.07 }); noise(0.2, { vol: 0.08, freq: on ? 900 : 400 }); },
    // Withered Chica jamming the fan: it sputters and dies.
    fanJam() { for (let i = 0; i < 5; i++) tone(120 - i * 15, 0.12, { type: 'sawtooth', vol: 0.12, delay: i * 0.1 }); },
    // Passing out from the heat: everything goes muffled and low.
    faint() { tone(200, 1.5, { type: 'sine', vol: 0.3, slide: -150 }); noise(1.2, { vol: 0.3, freq: 300 }); },

    // ----- New Freddy Fazbear's -----
    // Toy Chica's cupcakes popping up, and one being clicked.
    cupcakes() { for (let i = 0; i < 3; i++) tone(900 + i * 220, 0.08, { type: 'triangle', vol: 0.12, delay: i * 0.08 }); },
    pop() { tone(1200, 0.06, { type: 'sine', vol: 0.15, slide: 600 }); },
    // BB's giggle: "hee hee!", high and quick.
    giggle(pan = 0) { for (let i = 0; i < 4; i++) tone(1400 - (i % 2) * 300, 0.07, { type: 'square', vol: 0.07, delay: i * 0.09, pan }); },
    // Mangle on the cameras: garbled radio static.
    radio() { for (let i = 0; i < 6; i++) tone(300 + Math.random() * 900, 0.06, { type: 'sawtooth', vol: 0.05, delay: i * 0.05 }); noise(0.35, { vol: 0.12, freq: 2500, type: 'highpass' }); },
    // Toy Freddy's reminder: a quick arcade jingle ("come and beat my score!").
    jingle() { [523, 659, 784, 1047, 784].forEach((f, i) => tone(f, 0.1, { type: 'square', vol: 0.06, delay: i * 0.09 })); },
    // The arcade games: a blip for points, a buzz for losing, a fanfare for a new high score.
    blip() { tone(1200, 0.04, { type: 'square', vol: 0.05 }); },
    flap() { tone(500, 0.06, { type: 'square', vol: 0.04, slide: 300 }); },
    fail() { tone(300, 0.35, { type: 'square', vol: 0.08, slide: -220 }); },
    record() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.15, { type: 'square', vol: 0.07, delay: i * 0.11 })); },

    // ----- Circus Baby's Entertainment and Rentals -----
    // Circus Baby moving a step closer: a soft robotic beep (two when she's close).
    babyBeep(stage) { for (let i = 0; i < (stage >= 3 ? 2 : 1); i++) tone(1046, 0.12, { type: 'sine', vol: 0.05 + stage * 0.05, delay: i * 0.2, pan: -0.5 }); },
    // Funtime Freddy saying something: a clown-horn "honk honk" (his words show on the screen).
    honk(side) { const pan = panOf(side) * 0.5; tone(330, 0.12, { type: 'sawtooth', vol: 0.08, pan }); tone(392, 0.15, { type: 'sawtooth', vol: 0.08, delay: 0.15, pan }); },
    // Bon-Bon running at a door: quick little steps getting louder.
    bonbon(side) { for (let i = 0; i < 6; i++) tone(700, 0.04, { type: 'square', vol: 0.03 + i * 0.015, delay: i * 0.15, pan: panOf(side) * (0.3 + i * 0.1) }); },
    // One phrase of Ballora's music box song, from her side, louder at each step (1 to 3).
    ballora(step, side) {
      const notes = [[659, 784, 988], [587, 740, 880], [523, 659, 784], [494, 587, 740]][Math.floor(Math.random() * 4)];
      const vol = 0.02 + step * 0.035, pan = panOf(side) * (0.4 + step * 0.2);
      notes.forEach((f, i) => tone(f, 0.35, { type: 'sine', vol, delay: i * 0.28, pan }));
    },
    // Funtime Foxy's SHOWTIME: a fanfare, then the bonk if the left door was shut.
    showtime() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, { type: 'sawtooth', vol: 0.07, delay: i * 0.08 })); },
    // Lolbit popping up: a cheeky three-note "lol-lol-lol".
    lolbit() { [880, 660, 880].forEach((f, i) => tone(f, 0.08, { type: 'square', vol: 0.07, delay: i * 0.1 })); },
    // Bonnet's nose being booped.
    boop() { tone(900, 0.1, { type: 'sine', vol: 0.15, slide: 500 }); tone(1500, 0.08, { type: 'sine', vol: 0.1, delay: 0.08 }); },

    // ----- Freddy Fazbear's Pizza -----
    // Withered Freddy pacing: a heavy, slow step from one side (his only cue, on request).
    heavyStep(side) { const pan = side === 'L' ? -0.7 : side === 'R' ? 0.7 : 0; tone(55, 0.25, { type: 'sine', vol: 0.4, pan }); noise(0.12, { vol: 0.25, freq: 300, pan }); },
    // Withered Bonnie in your office: a broken, groaning hum.
    groan() { tone(70, 1.2, { type: 'sawtooth', vol: 0.15, slide: -20 }); tone(105, 1.0, { type: 'square', vol: 0.05, delay: 0.1 }); },
    // Withered Chica stuck in a vent: a thud and a creak.
    stuck() { tone(60, 0.3, { type: 'sine', vol: 0.5 }); tone(300, 0.6, { type: 'sawtooth', vol: 0.06, slide: -120, delay: 0.2 }); },
    // Withered Foxy: a screech when he gets to your office vent, a growl when he leaves.
    screech() { tone(1400, 0.6, { type: 'sawtooth', vol: 0.12, slide: -700 }); noise(0.5, { vol: 0.3, freq: 3000, type: 'highpass' }); },
    growl() { tone(80, 0.6, { type: 'sawtooth', vol: 0.2, slide: -20 }); },
    // Endo-01's metal feet: louder the closer he is, and from his side once he's in a hall.
    clank(progress = 0.5, side = null) {
      const pan = side ? panOf(side) : 0;
      tone(220, 0.08, { type: 'square', vol: 0.08 + 0.25 * progress, pan });
      noise(0.06, { vol: 0.15 + 0.3 * progress, freq: 3500, type: 'highpass', pan });
    },
    // Endo-01 reaching a doorway: a loud metal CLANG from that side, then a whirring motor as he turns
    // his head to look at you. Hard to miss on purpose: it's the "shut that door now" warning.
    endoArrive(side) {
      const pan = panOf(side);
      tone(330, 0.5, { type: 'square', vol: 0.3, slide: -60, pan });
      tone(495, 0.4, { type: 'triangle', vol: 0.2, slide: -90, pan });
      noise(0.25, { vol: 0.5, freq: 4000, type: 'highpass', pan });
      tone(140, 0.7, { type: 'sawtooth', vol: 0.12, slide: 60, delay: 0.25, pan });
    },
    // Golden Freddy appearing: a low whisper of noise.
    whisper() { noise(1.2, { vol: 0.25, freq: 500 }); tone(48, 1.2, { type: 'sine', vol: 0.3 }); },
    // Sent away by the mask: a soft "whoosh".
    whoosh() { noise(0.4, { vol: 0.2, freq: 1500, type: 'highpass' }); },

    // ----- the salvage locations (salvage.js) -----
    footstep() { noise(0.08, { vol: 0.12, freq: 500 }); },
    // Wading through a ball pit: plastic balls rattling; crawling in a vent: a hollow metal bonk; the stairs.
    ballPit() { noise(0.12, { vol: 0.14, freq: 2200, type: 'highpass' }); tone(900 + Math.random() * 600, 0.04, { type: 'triangle', vol: 0.04 }); },
    ventCrawl() { tone(140, 0.12, { type: 'square', vol: 0.06 }); noise(0.1, { vol: 0.08, freq: 900 }); },
    stairs() { for (const d of [0, 0.12, 0.24]) noise(0.07, { vol: 0.14, freq: 600, delay: d }); },
    salvaged() { tone(150, 0.2, { type: 'square', vol: 0.15 }); noise(0.3, { vol: 0.3, freq: 800, delay: 0.1 }); tone(880, 0.2, { type: 'triangle', vol: 0.08, delay: 0.3 }); },
    creak() { tone(200 + Math.random() * 200, 0.8, { type: 'sawtooth', vol: 0.04, slide: -80 }); },

    // ----- Cupcake.toy -----
    // One of Cupcake.toy's voice clips (the owner's recordings cpt_1, cpt_2...), picked at random.
    // With voices switched off he talks with the computer's own text-to-speech voice instead (TTS: the
    // browser reads a line from CUPCAKE_LINES in data.js out loud). Returns a handle with .length in
    // seconds, or null if he can't talk right now.
    cupcakeTalk() {
      const clips = voiceNames().filter(n => n.startsWith('cpt_'));
      if (voicesOn) return clips.length ? voice(pick(clips), { style: VOICE_STYLE.cpt }) : null;
      return speak(pick(CUPCAKE_LINES));
    },

    // ----- the second three locations (2026-12-14, threats2.js) -----
    // A short jumpscare that doesn't end the night: a sharp sting, quieter and shorter than scream().
    jolt() { noise(0.35, { vol: 0.55, freq: 2500, type: 'highpass' }); tone(220, 0.35, { type: 'sawtooth', vol: 0.25, slide: 300 }); },
    // One running footstep (Foxy and Phantom Foxy), from `side`; `vol` from 0 to 1 gets louder as they near.
    runStep(side, vol = 1) { noise(0.06, { vol: 0.1 + vol * 0.3, freq: 700, pan: panOf(side) * (0.4 + vol * 0.6) }); },
    // Candy's countdown hit 0 and you were ready: a little robot meow.
    meow() { tone(700, 0.12, { type: 'triangle', vol: 0.12, slide: 300 }); tone(1000, 0.2, { type: 'triangle', vol: 0.1, slide: -400, delay: 0.12 }); },
    // Cindy's footsteps: "decently loud", heavier and louder each step, from her side.
    stomp(side, step = 1) { const pan = panOf(side) * (0.5 + step * 0.15); tone(60, 0.3, { type: 'sine', vol: 0.25 + step * 0.1, pan }); noise(0.15, { vol: 0.2 + step * 0.08, freq: 400, pan }); },
    // Rubbing a scribble off Blank: a quick scrub.
    scrub() { noise(0.15, { vol: 0.08, freq: 3000, type: 'highpass' }); },
    // ----- the 2026-12-15 update (threats3.js) -----
    // A digital glitch: a burst of chopped-up noise (RWQFSFASXC, Virtua Freddy, a timeline crack).
    glitch() { for (const d of [0, 0.07, 0.15]) { noise(0.05, { vol: 0.25, freq: 2000 + Math.random() * 3000, type: 'bandpass', delay: d }); tone(80 + Math.random() * 400, 0.05, { type: 'square', vol: 0.08, delay: d }); } },
    // Chica's Magic Rainbow: a rising twinkle.
    sparkle() { [880, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.12, { type: 'triangle', vol: 0.07, delay: i * 0.06 })); },
    // Old Man Consequences' fishing: a splash.
    splash() { noise(0.35, { vol: 0.3, freq: 1200 }); tone(300, 0.2, { type: 'sine', vol: 0.08, slide: -180 }); },
    // The Angel: a high, cold chord before each attack.
    angel() { [523, 659, 784, 1047].forEach(f => tone(f, 0.9, { type: 'sine', vol: 0.05 })); noise(0.6, { vol: 0.08, freq: 6000, type: 'highpass' }); },
    // The Rat: a sharp squeak.
    squeak() { tone(2400, 0.08, { type: 'square', vol: 0.06, slide: 600 }); tone(2600, 0.06, { type: 'square', vol: 0.05, delay: 0.1 }); },
    // Chester: a banjo twang, louder the closer he is (`near` from 0 to 1).
    banjo(near = 0.5) { for (const [f, d] of [[392, 0], [494, 0.08], [587, 0.16]]) tone(f, 0.25, { type: 'triangle', vol: 0.05 + near * 0.1, delay: d, pan: 0.3 + near * 0.5 }); },
    // The Penguin's warning: a little "squawk" that you're about to overdo it.
    penguin() { tone(900, 0.08, { type: 'square', vol: 0.08, slide: -300 }); tone(900, 0.08, { type: 'square', vol: 0.08, slide: -300, delay: 0.14 }); },
    // Glamrock Freddy plugging in to charge, then the hum while he charges.
    charge() { tone(80, 0.6, { type: 'sawtooth', vol: 0.12, slide: 200 }); tone(1200, 0.2, { type: 'square', vol: 0.04, delay: 0.5 }); },
    chargeHum() { tone(120, 0.8, { type: 'sawtooth', vol: 0.05 }); },
    // Monty tapping on the window glass.
    glassTap() { for (let i = 0; i < 3; i++) tone(2000 + i * 100, 0.05, { type: 'sine', vol: 0.15, delay: i * 0.18, pan: -0.6 }); },
    // Glamrock Chica on the move, and a pizza being put down.
    cluck() { tone(600, 0.07, { type: 'square', vol: 0.06, slide: 200 }); tone(500, 0.07, { type: 'square', vol: 0.05, delay: 0.1 }); },
    pizza() { tone(660, 0.1, { type: 'triangle', vol: 0.1 }); tone(880, 0.15, { type: 'triangle', vol: 0.1, delay: 0.1 }); },
    // Roxy moving closer: a guitar power chord, louder the closer she is.
    riff(near = 0.5) { for (const f of [110, 165, 220]) tone(f, 0.5, { type: 'sawtooth', vol: 0.04 + near * 0.06 }); },
    // Moon coming a step closer (a few notes of a lullaby, lower each step), and being sent back.
    lullaby(stage = 1) { [523, 440, 392].forEach((f, i) => tone(f / (1 + stage * 0.12), 0.3, { type: 'sine', vol: 0.06 + stage * 0.03, delay: i * 0.3 })); },
    sunBack() { tone(523, 0.12, { type: 'triangle', vol: 0.1 }); tone(784, 0.2, { type: 'triangle', vol: 0.1, delay: 0.12 }); },
    // Security switching your camera: a digital glitch.
    glitch() { for (let i = 0; i < 4; i++) tone(200 + Math.random() * 1800, 0.04, { type: 'square', vol: 0.05, delay: i * 0.05 }); },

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
      filter.frequency.value = 170;
      gain.gain.value = 0.035;
      osc.connect(filter).connect(gain).connect(master);
      osc.start();
      hum = osc;
    },
    humOff() {
      if (hum) { try { hum.stop(); } catch {} hum = null; }
    },
  };
})();
