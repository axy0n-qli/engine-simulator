(function (global) {
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const smoothstep = (edge0, edge1, x) => {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  class EngineAudio {
  constructor() {
    this.ctx = null;
    this.masterIn = null;
    this.master = null;
    this.compressor = null;
    this.analyser = null;
    this.analyserData = null;
    this.volume = 0.75;
    this.muted = false;
    this.engine = null;
    this.graph = null;
    this.fxIn = null;
    this.starter = null;
    this.bufferPromises = new Map();
    this.whiteBuffer = null;
    this.pinkBuffer = null;
    this.enginePower = 0;
    this.load = 0;
    this.overrunMix = 0;
    this.popAccum = 0;
    this.tipCooldown = 0;
    this.prevThrottle = 0;
    this.buildToken = 0;
    this.whineTeeth = 12;
    this.lastLevel = 0;
    this.popBuffers = null;
    this.spool = 0;
    this.popsLeft = 0;
    this.shuntTime = 1;
    this.phone = document.body.classList.contains('mobile');
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtor({ latencyHint: 'interactive' });
    this.ctx = ctx;

    const masterIn = ctx.createGain();
    masterIn.gain.value = 1;
    const rumbleCut = ctx.createBiquadFilter();
    rumbleCut.type = 'highpass';
    rumbleCut.frequency.value = this.phone ? 70 : 24;
    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 1100;
    presence.Q.value = 0.6;
    presence.gain.value = this.phone ? 3.5 : 0;
    rumbleCut.Q.value = 0.6;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 18;
    comp.ratio.value = 2.2;
    comp.attack.value = 0.012;
    comp.release.value = 0.18;
    const makeup = ctx.createGain();
    makeup.gain.value = 1.15;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -5.5;
    limiter.knee.value = 2;
    limiter.ratio.value = 16;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : this.volume;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.55;

    masterIn.connect(rumbleCut);
    rumbleCut.connect(presence);
    presence.connect(comp);
    comp.connect(makeup);
    makeup.connect(limiter);
    limiter.connect(master);
    master.connect(analyser);
    analyser.connect(ctx.destination);

    this.masterIn = masterIn;
    this.master = master;
    this.compressor = comp;
    this.limiter = limiter;
    this.analyser = analyser;
    this.analyserData = new Float32Array(analyser.fftSize);
    this.whiteBuffer = this.makeNoise(3.2, 'white');
    this.pinkBuffer = this.makeNoise(4.2, 'pink');
    return ctx;
  }

  makeNoise(seconds, kind) {
    const ctx = this.ctx;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    if (kind === 'white') {
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.5;
      return buffer;
    }
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      data[i] = pink * 0.11;
    }
    return buffer;
  }

  makeDriveCurve() {
    const n = 4096;
    const curve = new Float32Array(n);
    const k = 2.6;
    const bias = 0.34;
    const floor = Math.tanh(k * bias);
    let peak = 0;
    for (let i = 0; i < n; i += 1) {
      const x = (i / (n - 1)) * 2 - 1;
      const y = Math.tanh(k * (x + bias)) - floor;
      curve[i] = y;
      if (Math.abs(y) > peak) peak = Math.abs(y);
    }
    for (let i = 0; i < n; i += 1) curve[i] /= peak;
    return curve;
  }

  makeImpulse(decay, tone) {
    const ctx = this.ctx;
    const sr = ctx.sampleRate;
    const dur = clamp(decay, 0.08, 0.6);
    const length = Math.max(2, Math.floor(sr * dur));
    const pre = Math.floor(sr * 0.006);
    const buffer = ctx.createBuffer(2, length, sr);
    const alpha = 1 - Math.exp((-2 * Math.PI * clamp(tone, 600, 9000)) / sr);
    const taps = [[0.0055, 0.5], [0.0115, 0.4], [0.019, 0.3], [0.029, 0.24], [0.041, 0.18]];
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = pre; i < length; i += 1) {
        const t = (i - pre) / sr;
        const env = Math.exp(-t * (6.9 / dur));
        const x = Math.random() * 2 - 1;
        lp += alpha * (x - lp);
        data[i] = lp * env * 0.62;
      }
      taps.forEach((tap, index) => {
        const pos = pre + Math.floor(sr * (tap[0] + ch * 0.0014 + index * 0.0006));
        if (pos < length) data[pos] += tap[1] * (ch === 0 ? 1 : -1);
      });
    }
    return buffer;
  }

  makePistonBuffer() {
    const sr = this.ctx.sampleRate;
    const stroke = Math.round(sr * 0.04);
    const count = 16;
    const buffer = this.ctx.createBuffer(1, stroke * count, sr);
    const data = buffer.getChannelData(0);
    const smooth = 1 - Math.exp((-2 * Math.PI * 1100) / sr);
    let low = 0;
    let peak = 0;
    for (let i = 0; i < data.length; i += 1) {
      const position = (i % stroke) / stroke;
      const since = (i % stroke) / sr;
      const weight = Math.floor(i / stroke) % 2 === 0 ? 1 : 0.7;
      low += smooth * (Math.random() * 2 - 1 - low);
      const slide = low * Math.pow(Math.sin(Math.PI * position), 2) * 1.4;
      const knock = Math.sin(2 * Math.PI * 320 * since) * Math.exp(-since / 0.006) * 0.6;
      data[i] = (slide + knock) * weight;
      peak = Math.max(peak, Math.abs(data[i]));
    }
    for (let i = 0; i < data.length; i += 1) data[i] *= 0.8 / peak;
    return buffer;
  }

  loadGrains() {
    if (this.grains) return;
    this.grains = [];
    (window.GEARBOX_GRAINS || []).forEach((encoded, index) => {
      const binary = atob(encoded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      this.ctx.decodeAudioData(bytes.buffer, buffer => {
        this.grains[index] = buffer;
      }, () => {});
    });
  }

  playStroke(output) {
    const buffer = this.grains[this.strokeSide % 2];
    this.strokeSide += 1;
    if (!buffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 0.97 + Math.random() * 0.06;
    source.connect(output);
    source.start(this.ctx.currentTime + 0.005);
    source.onended = () => source.disconnect();
  }

  makePopBuffers(flavor) {
    const ctx = this.ctx;
    const sr = ctx.sampleRate;
    const shapes = {
      bang: { length: 0.19, body: 95, ring: 240, decay: 0.034, noise: 0.85, tone: 1900 },
      crackle: { length: 0.09, body: 210, ring: 720, decay: 0.011, noise: 1, tone: 5200 },
      rasp: { length: 0.12, body: 150, ring: 430, decay: 0.019, noise: 0.95, tone: 3400 }
    };
    const shape = shapes[flavor] || shapes.rasp;
    return Array.from({ length: 8 }, () => {
      const length = Math.floor(sr * shape.length);
      const buffer = ctx.createBuffer(1, length, sr);
      const data = buffer.getChannelData(0);
      const body = shape.body * (0.8 + Math.random() * 0.4);
      const ring = shape.ring * (0.8 + Math.random() * 0.4);
      const decay = shape.decay * (0.75 + Math.random() * 0.5);
      const alpha = 1 - Math.exp((-2 * Math.PI * shape.tone) / sr);
      const echo = 0.004 + Math.random() * 0.012;
      let lp = 0;
      let peak = 0;
      for (let i = 0; i < length; i += 1) {
        const t = i / sr;
        const attack = Math.min(1, t / 0.0006);
        lp += alpha * (Math.random() * 2 - 1 - lp);
        let v = lp * shape.noise * Math.exp(-t / decay);
        v += 0.9 * Math.sin(2 * Math.PI * body * t) * Math.exp(-t / (decay * 1.8));
        v += 0.45 * Math.sin(2 * Math.PI * ring * t) * Math.exp(-t / decay);
        if (t > echo) v += lp * 0.5 * Math.exp(-(t - echo) / (decay * 0.6));
        data[i] = Math.tanh(v * 1.8) * attack * Math.min(1, (length - i) / (sr * 0.01));
        peak = Math.max(peak, Math.abs(data[i]));
      }
      for (let i = 0; i < length; i += 1) data[i] /= peak || 1;
      return buffer;
    });
  }

  async resume() {
    this.ensureContext();
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch (error) {
        return false;
      }
    }
    return this.ctx.state === 'running';
  }

  base64ToBuffer(encoded) {
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }

  async loadBuffer(file) {
    if (!this.bufferPromises.has(file)) {
      const promise = (async () => {
        try {
          const embedded = global.REGIME_LOOPS && global.REGIME_LOOPS[file];
          let data;
          if (embedded) {
            data = this.base64ToBuffer(embedded);
          } else {
            const response = await fetch(`assets/loops/${file}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            data = await response.arrayBuffer();
          }
          return await new Promise((resolve, reject) => {
            this.ctx.decodeAudioData(data, resolve, reject);
          });
        } catch (error) {
          this.bufferPromises.delete(file);
          throw error;
        }
      })();
      this.bufferPromises.set(file, promise);
    }
    return this.bufferPromises.get(file);
  }

  async prepare(engine) {
    this.ensureContext();
    await this.resume();
    if (this.engine && this.engine.id === engine.id && this.graph) return;
    const token = ++this.buildToken;
    const buffers = await Promise.all(engine.audio.layers.map(layer => this.loadBuffer(layer.file)));
    if (token !== this.buildToken) return;
    if (this.engine && this.engine.id === engine.id && this.graph) return;
    this.teardownGraph();
    this.buildGraph(engine, buffers);
    this.engine = engine;
    this.enginePower = 0;
    this.load = 0;
    this.overrunMix = 0;
    this.popAccum = 0;
    this.tipCooldown = 0;
    this.prevThrottle = 0;
  }

  teardownGraph() {
    this.stopStarter(0.02);
    const g = this.graph;
    if (!g || !this.ctx) {
      this.graph = null;
      this.fxIn = null;
      return;
    }
    const now = this.ctx.currentTime;
    try {
      g.out.gain.cancelScheduledValues(now);
      g.out.gain.setValueAtTime(g.out.gain.value, now);
      g.out.gain.linearRampToValueAtTime(0.0001, now + 0.08);
    } catch (error) {
      g.out.gain.value = 0;
    }
    g.sources.forEach(source => {
      try {
        source.stop(now + 0.12);
      } catch (error) {
        return;
      }
    });
    this.graph = null;
    this.fxIn = null;
  }

  buildGraph(engine, buffers) {
    const ctx = this.ctx;
    const a = engine.audio;
    const now = ctx.currentTime;
    const g = {
      layers: [],
      layerRpms: [],
      jitter: 0,
      jitterTarget: 0,
      jitterTime: 0,
      sources: []
    };
    g.out = ctx.createGain();
    g.out.gain.value = 1;
    g.out.connect(this.masterIn);

    g.engineSum = ctx.createGain();
    g.engineSum.gain.value = 1;

    g.layerSum = ctx.createGain();
    g.layerSum.gain.value = 1;
    g.layerHP = ctx.createBiquadFilter();
    g.layerHP.type = 'highpass';
    g.layerHP.frequency.value = a.layerTone.highpass;
    g.layerHP.Q.value = 0.6;
    g.layerRes = (a.resonances || []).map(res => {
      const filter = ctx.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = res.freq;
      filter.Q.value = res.q;
      filter.gain.value = 0;
      return { filter, db: res.gain };
    });
    g.layerLP = ctx.createBiquadFilter();
    g.layerLP.type = 'lowpass';
    g.layerLP.frequency.value = 9000;
    g.layerLP.Q.value = 0.5;
    g.layerShelf = ctx.createBiquadFilter();
    g.layerShelf.type = 'lowshelf';
    g.layerShelf.frequency.value = a.layerTone.shelfHz;
    g.layerShelf.gain.value = a.layerTone.shelfDb;
    g.layerSum.connect(g.layerHP);
    let chain = g.layerHP;
    g.layerRes.forEach(item => {
      chain.connect(item.filter);
      chain = item.filter;
    });
    g.layerAir = ctx.createBiquadFilter();
    g.layerAir.type = 'highshelf';
    g.layerAir.frequency.value = a.layerTone.airHz || 1200;
    g.layerAir.gain.value = 0;
    chain.connect(g.layerLP);
    g.layerLP.connect(g.layerShelf);
    g.layerShelf.connect(g.layerAir);
    g.layerAir.connect(g.engineSum);

    const sortedLayers = a.layers
      .map((layer, index) => ({ layer, buffer: buffers[index] }))
      .sort((x, y) => x.layer.rpm - y.layer.rpm);
    sortedLayers.forEach(({ layer, buffer }) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = Math.min(buffer.duration, (layer.cycles * 120) / layer.rpm);
      src.playbackRate.value = engine.physics.idleRpm / layer.rpm;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain);
      gain.connect(g.layerSum);
      src.start(now + 0.05, 0);
      g.sources.push(src);
      g.layers.push({ src, gain, rate: src.playbackRate, rpm: layer.rpm, trim: layer.gain ?? 1 });
      g.layerRpms.push(layer.rpm);
    });

    const intake = a.intake;
    g.intakeSrc = ctx.createBufferSource();
    g.intakeSrc.buffer = this.whiteBuffer;
    g.intakeSrc.loop = true;
    g.intakeBP = ctx.createBiquadFilter();
    g.intakeBP.type = 'bandpass';
    g.intakeBP.frequency.value = 500;
    g.intakeBP.Q.value = intake.q;
    g.intakeGain = ctx.createGain();
    g.intakeGain.gain.value = 0;
    g.intakeSrc.connect(g.intakeBP);
    g.intakeBP.connect(g.intakeGain);
    g.intakeGain.connect(g.engineSum);
    g.intakeSrc.start(now + 0.03, Math.random() * 2.5);
    g.sources.push(g.intakeSrc);

    g.intakeAirSrc = ctx.createBufferSource();
    g.intakeAirSrc.buffer = this.whiteBuffer;
    g.intakeAirSrc.loop = true;
    g.intakeAirBP = ctx.createBiquadFilter();
    g.intakeAirBP.type = 'bandpass';
    g.intakeAirBP.frequency.value = 2600;
    g.intakeAirBP.Q.value = 0.7;
    g.intakeAirGain = ctx.createGain();
    g.intakeAirGain.gain.value = 0;
    g.intakeAirSrc.connect(g.intakeAirBP);
    g.intakeAirBP.connect(g.intakeAirGain);
    g.intakeAirGain.connect(g.engineSum);
    g.intakeAirSrc.start(now + 0.03, Math.random() * 2.5);
    g.sources.push(g.intakeAirSrc);

    const exhaust = a.exhaust || { hp: 160, peaks: [] };

    const drive = a.drive || { amount: 0.6 };
    g.driveIn = ctx.createGain();
    g.driveIn.gain.value = 0.5;
    g.drivePre = ctx.createGain();
    g.drivePre.gain.value = 0.9;
    g.shaper = ctx.createWaveShaper();
    g.shaper.curve = this.makeDriveCurve();
    g.shaper.oversample = '4x';
    g.drivePost = ctx.createGain();
    g.drivePost.gain.value = 0.3;
    g.driveHP = ctx.createBiquadFilter();
    g.driveHP.type = 'highpass';
    g.driveHP.frequency.value = exhaust.hp;
    g.driveHP.Q.value = 0.7;
    g.drivePeaks = (exhaust.peaks || []).map(peak => {
      const filter = ctx.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = peak.freq;
      filter.Q.value = peak.q;
      filter.gain.value = peak.gain * 0.4;
      return filter;
    });
    g.driveClean = ctx.createGain();
    g.driveClean.gain.value = 0.42;
    g.driveMix = ctx.createGain();
    g.driveMix.gain.value = 1;
    g.enginePowerGain = ctx.createGain();
    g.enginePowerGain.gain.value = 0;
    g.engineDuck = ctx.createGain();
    g.engineDuck.gain.value = 1;
    g.engineSum.connect(g.driveIn);
    g.driveIn.connect(g.drivePre);
    g.drivePre.connect(g.shaper);
    g.shaper.connect(g.drivePost);
    g.drivePost.connect(g.driveHP);
    let exChain = g.driveHP;
    g.drivePeaks.forEach(filter => {
      exChain.connect(filter);
      exChain = filter;
    });
    exChain.connect(g.driveMix);
    g.engineSum.connect(g.driveClean);
    g.driveClean.connect(g.driveMix);
    g.driveMix.connect(g.enginePowerGain);
    g.enginePowerGain.connect(g.engineDuck);
    g.engineBody = ctx.createBiquadFilter();
    g.engineBody.type = 'lowshelf';
    g.engineBody.frequency.value = 230;
    g.engineBody.gain.value = 3;
    g.engineDuck.connect(g.engineBody);
    g.loadTone = ctx.createBiquadFilter();
    g.loadTone.type = 'peaking';
    g.loadTone.frequency.value = 1800;
    g.loadTone.Q.value = 0.7;
    g.loadTone.gain.value = -4;
    g.engineBody.connect(g.loadTone);
    g.loadTone.connect(g.out);
    [[0.021, 0.13], [0.034, 0.09], [0.055, 0.05]].forEach(([time, level]) => {
      const delay = ctx.createDelay(0.1);
      delay.delayTime.value = time;
      const damp = ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 2600;
      const echo = ctx.createGain();
      echo.gain.value = level;
      g.loadTone.connect(delay);
      delay.connect(damp);
      damp.connect(echo);
      echo.connect(g.out);
    });

    const room = a.room || { mix: 0.1, decay: 0.28, tone: 4200 };
    g.reverb = ctx.createConvolver();
    g.reverb.buffer = this.makeImpulse(room.decay, room.tone);
    g.roomWet = ctx.createGain();
    g.roomWet.gain.value = room.mix;
    g.engineDuck.connect(g.reverb);
    g.reverb.connect(g.roomWet);
    this.spool = 0;
    g.roomWet.connect(g.out);
    g.fxBus = ctx.createGain();
    g.fxBus.gain.value = 1;
    g.fxBus.connect(g.out);
    g.fxBus.connect(g.reverb);
    this.fxIn = g.fxBus;

    g.turbo = a.turbo ? this.buildTurbo(g, now) : null;
    if (g.turbo) g.turbo.send.connect(g.reverb);

    g.whineOsc = ctx.createOscillator();
    g.whineOsc.type = 'sine';
    g.whineOsc.frequency.value = 400;
    g.whineGain = ctx.createGain();
    g.whineGain.gain.value = 0;
    g.whineOsc.connect(g.whineGain);
    g.whineGain.connect(g.engineSum);
    g.whineOsc.start(now + 0.03);
    g.sources.push(g.whineOsc);

    g.roadSrc = ctx.createBufferSource();
    g.roadSrc.buffer = this.pinkBuffer;
    g.roadSrc.loop = true;
    g.roadLP = ctx.createBiquadFilter();
    g.roadLP.type = 'lowpass';
    g.roadLP.frequency.value = 320;
    g.roadLP.Q.value = 0.6;
    g.roadGain = ctx.createGain();
    g.roadGain.gain.value = 0;
    g.roadSrc.connect(g.roadLP);
    g.roadLP.connect(g.roadGain);
    g.roadGain.connect(g.out);
    g.roadSrc.start(now + 0.03, Math.random() * 2.5);
    g.sources.push(g.roadSrc);

    g.windSrc = ctx.createBufferSource();
    g.windSrc.buffer = this.pinkBuffer;
    g.windSrc.loop = true;
    g.windHP = ctx.createBiquadFilter();
    g.windHP.type = 'highpass';
    g.windHP.frequency.value = 700;
    g.windHP.Q.value = 0.5;
    g.windGain = ctx.createGain();
    g.windGain.gain.value = 0;
    g.windSrc.connect(g.windHP);
    g.windHP.connect(g.windGain);
    g.windGain.connect(g.out);
    g.windSrc.start(now + 0.03, Math.random() * 2.5);
    g.sources.push(g.windSrc);

    g.tireSrc = ctx.createBufferSource();
    g.tireSrc.buffer = this.whiteBuffer;
    g.tireSrc.loop = true;
    g.tireBP = ctx.createBiquadFilter();
    g.tireBP.type = 'bandpass';
    g.tireBP.frequency.value = 1050;
    g.tireBP.Q.value = 5.5;
    g.tireGain = ctx.createGain();
    g.tireGain.gain.value = 0;
    g.tireSrc.connect(g.tireBP);
    g.tireBP.connect(g.tireGain);
    g.tireGain.connect(g.out);
    g.tireSrc.start(now + 0.03, Math.random() * 2.5);
    g.sources.push(g.tireSrc);

    this.whineTeeth = engine.id === 'mazda' ? 13 : engine.id === 'audi' ? 11 : engine.id === 'ferrari' ? 17 : engine.id === 'p208' ? 14 : 12;
    const boxGain = ctx.createGain();
    boxGain.gain.value = 0;
    boxGain.connect(this.masterIn);
    this.loadGrains();
    this.strokePhase = 0;
    this.strokeSide = 0;
    g.gearbox = { bus: boxGain, gain: boxGain.gain };

    const pistonSource = ctx.createBufferSource();
    const pistonGain = ctx.createGain();
    pistonSource.buffer = this.makePistonBuffer();
    pistonSource.loop = true;
    pistonGain.gain.value = 0;
    pistonSource.connect(pistonGain);
    pistonGain.connect(this.masterIn);
    pistonSource.start(now + 0.03);
    g.sources.push(pistonSource);
    g.piston = { rate: pistonSource.playbackRate, gain: pistonGain.gain };

    this.popBuffers = this.makePopBuffers(a.pops.flavor);
    this.graph = g;
  }

  buildTurbo(g, now) {
    const ctx = this.ctx;
    const bus = ctx.createGain();
    bus.connect(g.out);
    const send = ctx.createGain();
    send.gain.value = 0.3;
    bus.connect(send);
    const start = node => {
      node.start(now + 0.03);
      g.sources.push(node);
      return node;
    };
    const gainTo = (input, output) => {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      input.connect(gain);
      gain.connect(output);
      return gain;
    };
    const filter = (type, freq, q) => {
      const node = ctx.createBiquadFilter();
      node.type = type;
      node.frequency.value = freq;
      node.Q.value = q;
      return node;
    };
    const low = ctx.createOscillator();
    const high = ctx.createOscillator();
    const mix = ctx.createGain();
    low.connect(mix);
    high.connect(mix);
    const whistle = gainTo(mix, bus);
    const air = this.noiseSource('white');
    const tone = filter('bandpass', 1500, 14);
    const rush = filter('bandpass', 900, 1.1);
    air.connect(tone);
    air.connect(rush);
    const toneGain = gainTo(tone, bus);
    const rushGain = gainTo(rush, bus);
    start(low);
    start(high);
    start(air);
    return { bus, send, low, high, tone, rush, whistle, toneGain, rushGain };
  }

  playFlutter(strength) {
    if (!this.ctx) return;
    const start = this.ctx.currentTime + 0.05;
    let time = start;
    let gap = 0.042;
    for (let i = 0; i < 3; i += 1) {
      const fade = Math.pow(0.8, i);
      this.burst(time, 0.036, 'bandpass', 1900 - i * 130, 2.2, 2.3 * strength * fade, 800 - i * 40);
      this.burst(time, 0.03, 'lowpass', 520, 0.8, 1.3 * strength * fade);
      time += gap;
      gap *= 1.12;
    }
  }

  setVolume(value) {
    this.volume = clamp(value, 0, 1);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
  }

  noiseSource(kind) {
    const src = this.ctx.createBufferSource();
    src.buffer = kind === 'pink' ? this.pinkBuffer : this.whiteBuffer;
    src.loop = true;
    return src;
  }

  burst(time, duration, filterType, freq, q, peak, freqEnd) {
    const ctx = this.ctx;
    const src = this.noiseSource('white');
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(20, freq), time);
    filter.Q.value = q;
    if (freqEnd) filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), time + duration);
    const gain = ctx.createGain();
    const attack = Math.min(0.006, duration * 0.25);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.fxIn || this.masterIn);
    src.start(time, Math.random() * 2.4);
    src.stop(time + duration + 0.04);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch (error) {
        return;
      }
    };
  }

  tone(time, duration, type, freq, freqEnd, peak, attack = 0.004) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), time);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), time + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), time + Math.min(attack, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(this.fxIn || this.masterIn);
    osc.start(time);
    osc.stop(time + duration + 0.04);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch (error) {
        return;
      }
    };
  }

  playPop(flavor, level, rpmNorm, delay = 0) {
    if (!this.ctx || !this.masterIn || !this.popBuffers) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.popBuffers[Math.floor(Math.random() * this.popBuffers.length)];
    src.playbackRate.value = 0.85 + 0.25 * rpmNorm + Math.random() * 0.15;
    const gain = ctx.createGain();
    gain.gain.value = level * (0.5 + Math.random() * 0.35);
    src.connect(gain);
    gain.connect(this.fxIn || this.masterIn);
    src.start(ctx.currentTime + delay + 0.005);
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
    };
  }

  playLimiterBang(engine, rpmNorm) {
    const level = engine.audio.pops.level;
    this.playPop(engine.audio.pops.flavor, level * 0.5, rpmNorm, 0);
    this.burst(this.ctx.currentTime + 0.004, 0.013, 'highpass', 2400, 0.8, 0.14 * level);
    this.burst(this.ctx.currentTime + 0.028, 0.05, 'lowpass', 360, 0.8, 0.5 * level);
  }

  playTipIn(rpmNorm) {
    if (!this.ctx || !this.engine) return;
    const amount = this.engine.audio.tipIn ?? 0.35;
    if (amount <= 0) return;
    const time = this.ctx.currentTime + 0.004;
    this.burst(time, 0.085, 'lowpass', 230 + 420 * rpmNorm, 0.85, 1.15 * amount);
    this.tone(time, 0.095, 'sine', 92 + 46 * rpmNorm, 50, 0.24 * amount, 0.004);
    this.burst(time, 0.05, 'bandpass', 1500 + 900 * rpmNorm, 0.9, 0.42 * amount);
  }

  playBov(strength) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.008;
    const src = this.noiseSource('white');
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(4400, now);
    bp.frequency.exponentialRampToValueAtTime(1000, now + 0.34);
    const gain = ctx.createGain();
    const peak = 1.05 * strength;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.fxIn || this.masterIn);
    src.start(now, Math.random() * 2);
    src.stop(now + 0.48);
    src.onended = () => {
      try {
        src.disconnect();
        bp.disconnect();
        gain.disconnect();
      } catch (error) {
        return;
      }
    };
    const body = this.noiseSource('pink');
    const bodyBP = ctx.createBiquadFilter();
    bodyBP.type = 'bandpass';
    bodyBP.Q.value = 1.1;
    bodyBP.frequency.setValueAtTime(760, now);
    bodyBP.frequency.exponentialRampToValueAtTime(320, now + 0.3);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.85 * strength, now + 0.016);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    body.connect(bodyBP);
    bodyBP.connect(bodyGain);
    bodyGain.connect(this.fxIn || this.masterIn);
    body.start(now, Math.random() * 2);
    body.stop(now + 0.42);
    body.onended = () => {
      try {
        body.disconnect();
        bodyBP.disconnect();
        bodyGain.disconnect();
      } catch (error) {
        return;
      }
    };
    this.burst(now, 0.095, 'highpass', 4200, 0.7, 0.36 * strength);
    this.tone(now, 0.11, 'sine', 1900, 680, 0.055 * strength, 0.01);
  }

  playClunk(gear) {
    const scale = gear > 0 ? 1 : 0.72;
    const time = this.ctx.currentTime + 0.004;
    this.burst(time, 0.085, 'lowpass', 185, 0.9, 3.1 * scale);
    this.tone(time, 0.095, 'sine', 88, 45, 0.32 * scale, 0.003);
    this.burst(time + 0.004, 0.028, 'bandpass', 1500, 2.2, 0.34 * scale);
    this.burst(time + 0.032, 0.02, 'bandpass', 2400, 2.6, 0.15 * scale);
  }

  crankPulse(engine) {
    const starter = engine.audio.starter;
    const time = this.ctx.currentTime + 0.005;
    this.burst(time, 0.075, 'bandpass', starter.pitch * 2.3, 1.4, 2.8);
    this.tone(time, 0.085, 'sine', starter.pitch * 0.55, starter.pitch * 0.36, 0.34, 0.004);
    this.burst(time, 0.03, 'lowpass', 320, 0.8, 1.8);
    this.burst(time + 0.01, 0.06, 'lowpass', 420, 0.9, 1.1);
  }

  startStarter(engine) {
    if (!this.ctx) return;
    this.stopStarter(0.03);
    const ctx = this.ctx;
    const starter = engine.audio.starter;
    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2300;
    lp.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.05);
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(starter.whine * 0.9, now);
    osc1.frequency.linearRampToValueAtTime(starter.whine, now + 0.12);
    osc1.frequency.linearRampToValueAtTime(starter.whine * 1.04, now + starter.duration);
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(starter.whine * 1.52, now);
    const g2 = ctx.createGain();
    g2.gain.value = 0.38;
    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterIn);
    osc1.start(now);
    osc2.start(now);
    this.starter = { nodes: [osc1, osc2], gain };
  }

  stopStarter(fade = 0.07) {
    if (!this.starter || !this.ctx) return;
    const now = this.ctx.currentTime;
    const { nodes, gain } = this.starter;
    this.starter = null;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.linearRampToValueAtTime(0.0001, now + fade);
    } catch (error) {
      return;
    }
    nodes.forEach(node => {
      try {
        node.stop(now + fade + 0.03);
      } catch (error) {
        return;
      }
    });
  }

  playGrind() {
    const time = this.ctx.currentTime + 0.008;
    for (let i = 0; i < 9; i += 1) {
      this.burst(time + i * 0.024, 0.02, 'bandpass', 1700 + Math.random() * 1400, 4, 1.4);
    }
  }

  playBlown() {
    const time = this.ctx.currentTime + 0.01;
    this.stopStarter(0.1);
    this.playPop('bang', 1.4, 0.8, 0);
    this.burst(time, 0.5, 'lowpass', 700, 0.8, 2.6, 60);
    for (let i = 0; i < 9; i += 1) {
      this.burst(time + 0.12 + i * (0.07 + i * 0.012), 0.03, 'bandpass', 500 + Math.random() * 1600, 6, 1.5 - i * 0.13);
    }
  }

  playStall() {
    const time = this.ctx.currentTime + 0.008;
    [0, 0.09, 0.21].forEach((offset, i) => {
      this.burst(time + offset, 0.08, 'lowpass', 260 - i * 50, 1, 2.1 - i * 0.55, 60);
    });
  }

  playLever(engaging, span = 0) {
    const time = this.ctx.currentTime + 0.008;
    if (engaging) {
      this.burst(time, 0.07, 'lowpass', 420, 1.2, 1.9, 140);
      this.burst(time, 0.028, 'bandpass', 2100, 5, 1.6);
      this.burst(time + 0.045, 0.018, 'bandpass', 3600, 7, 0.9);
      return;
    }
    if (span > 0) {
      this.burst(time + span * 0.55, 0.018, 'bandpass', 1500 + Math.random() * 500, 5, 0.75);
      this.burst(time + span * 0.86, 0.06, 'bandpass', 620, 2.5, 0.55, 380);
    }
    this.burst(time, 0.022, 'bandpass', 2900, 6, 1.3);
    this.burst(time + 0.035, 0.09, 'bandpass', 850, 1.4, 0.8, 450);
  }

  playShiftBang(rpmNorm) {
    this.playPop(this.engine.audio.pops.flavor, 0.7, rpmNorm, 0.012);
    const time = this.ctx.currentTime + 0.012;
    this.burst(time, 0.13, 'lowpass', 340, 0.9, 1.0, 90);
    this.burst(time, 0.05, 'bandpass', 1500, 0.8, 0.45, 600);
  }

  scheduleDuck(cutTime) {
    if (!this.graph || !this.ctx) return;
    const now = this.ctx.currentTime;
    const param = this.graph.engineDuck.gain;
    const hold = Math.max(0.02, cutTime);
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(now);
    else {
      const current = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(current, now);
    }
    param.linearRampToValueAtTime(0.12, now + 0.013);
    param.setValueAtTime(0.12, now + hold);
    param.linearRampToValueAtTime(1, now + hold + 0.04);
  }

  handleEvents(events, state) {
    if (!this.ctx || !this.engine) return;
    const rpmNorm = clamp(state.rpm / this.engine.physics.redline, 0, 1.2);
    events.forEach(event => {
      switch (event.type) {
        case 'starter':
          this.startStarter(this.engine);
          break;
        case 'blown':
          this.playBlown();
          break;
        case 'boxbreak':
          this.playGrind();
          this.playStall();
          break;
        case 'boxdead':
          this.playGrind();
          break;
        case 'startergrind':
          this.playGrind();
          break;
        case 'starterburnt':
          this.stopStarter(0.3);
          this.playStall();
          break;
        case 'starteroff':
          this.stopStarter(0.12);
          break;
        case 'catch':
          this.stopStarter(0.09);
          break;
        case 'crank':
          this.crankPulse(this.engine);
          break;
        case 'shift':
          if (this.engine.physics.manual && !state.auto) this.playLever(false, state.shiftSpan);
          if (this.engine.audio.shiftBang && event.direction !== 'neutral' && state.rpm > 2500) {
            this.scheduleDuck(event.cutTime * 0.6);
            this.playShiftBang(rpmNorm);
          }
          break;
        case 'grind':
          this.playGrind();
          break;
        case 'stall':
          this.playStall();
          break;
        case 'lever':
          this.playLever(false);
          break;
        case 'engage':
          if (this.engine.physics.manual && !state.auto) this.playLever(true);
          if (this.engine.physics.manual && event.gear > 0) this.shuntTime = 0;
          else this.playClunk(event.gear);
          break;
        case 'limiter':
          this.playLimiterBang(this.engine, rpmNorm);
          break;
        case 'bov':
          this.playBov(event.strength * this.engine.audio.turbo.bov * 0.7);
          this.playFlutter(event.strength * this.engine.audio.turbo.level * 0.4);
          this.spool *= 0.7;
          break;
        default:
          break;
      }
    });
  }

  update(state, dt) {
    if (!this.ctx || !this.graph || !this.engine) return;
    const g = this.graph;
    const a = this.engine.audio;
    const p = this.engine.physics;
    const now = this.ctx.currentTime;
    const rpm = Math.max(0, state.rpm);
    const redline = p.redline;
    const rpmNorm = clamp(rpm / redline, 0, 1.2);
    const rn = clamp(rpmNorm, 0, 1.08);
    const throttle = clamp(state.throttle, 0, 1);
    const brake = clamp(state.brake || 0, 0, 1);
    const speedNorm = clamp(state.speedKmh / 300, 0, 1.3);
    const firing = (rpm / 60) * a.firingOrder;
    const running = state.engineOn && !state.starting;
    const boost = a.turbo ? clamp(state.boost, 0, 1) : 0;

    let powerTarget;
    if (state.starting) powerTarget = 0;
    else if (state.engineOn) powerTarget = 1;
    else powerTarget = Math.pow(smoothstep(90, p.idleRpm * 0.82, rpm), 0.8);
    const powerTau = powerTarget > this.enginePower ? 0.035 : 0.085;
    this.enginePower += (powerTarget - this.enginePower) * (1 - Math.exp(-dt / powerTau));
    g.enginePowerGain.gain.setTargetAtTime(this.enginePower * 1.3, now, 0.02);

    let loadTarget = running ? throttle * (a.turbo ? 0.62 + 0.38 * boost : 1) : 0;
    let loadTau = 0.055;
    if (running && this.engine.physics.manual && state.shiftStep !== 0) {
      const blip = state.shiftStep < 0 && state.shiftProgress > 0.22 && state.shiftProgress < 0.62;
      const lifting = state.shiftStep < 0 || state.shiftProgress > 0.08;
      loadTarget = blip ? 0.85 : lifting ? Math.min(loadTarget, 0.3) : loadTarget;
      loadTau = 0.018;
    }
    const holdLoad = state.shifting && throttle > 0.5 && !this.engine.audio.shiftBang && !this.engine.physics.manual;
    if (!holdLoad) this.load += (loadTarget - this.load) * (1 - Math.exp(-dt / loadTau));
    const load = clamp(this.load, 0, 1);
    const overrunTarget = state.overrun && running && !state.shifting ? 1 : 0;
    this.overrunMix += (overrunTarget - this.overrunMix) * (1 - Math.exp(-dt / 0.09));
    const overrun = clamp(this.overrunMix, 0, 1);

    g.jitterTime -= dt;
    if (g.jitterTime <= 0) {
      g.jitterTime = 0.04 + Math.random() * 0.07;
      g.jitterTarget = Math.random() * 2 - 1;
    }
    g.jitter += (g.jitterTarget - g.jitter) * (1 - Math.exp(-dt / 0.035));
    const idleness = 1 - smoothstep(p.idleRpm, p.idleRpm * 2.6, rpm);
    this.shuntTime += dt;
    const shunt = this.shuntTime < 0.6 ? 0.02 * Math.exp(-this.shuntTime / 0.09) * Math.sin(2 * Math.PI * 8 * this.shuntTime) : 0;
    const voiceRpm = Math.max(200, rpm * (1 - shunt + g.jitter * (0.0015 + 0.009 * idleness * (1 - load) + 0.05 * (1 - (state.engineHealth ?? 1)))));

    const layers = g.layers;
    const rpms = g.layerRpms;
    const count = layers.length;
    let first = 0;
    let second = -1;
    let wFirst = 1;
    let wSecond = 0;
    if (rpm >= rpms[count - 1]) {
      first = count - 1;
    } else if (rpm > rpms[0]) {
      while (first < count - 2 && rpms[first + 1] <= rpm) first += 1;
      second = first + 1;
      const position = Math.log(rpm / rpms[first]) / Math.log(rpms[second] / rpms[first]);
      const t = smoothstep(0.12, 0.88, position);
      wFirst = Math.pow(1 - t, 0.72);
      wSecond = Math.pow(t, 0.72);
    }
    const trim = a.trim ?? 1;
    const unfuelled = state.engineOn && !state.starting ? 1 : state.starting && state.ignition ? 0.3 : 0;
    const speed = Math.max(0, state.speed);
    const unpowered = !state.engineOn && !state.ignition;
    g.gearbox.gain.setTargetAtTime(unpowered ? smoothstep(0.3, 4, speed) * 0.75 : 0, now, 0.05);
    g.piston.rate.setTargetAtTime(clamp(rpm / 1500, 0.2, 4), now, 0.03);
    g.piston.gain.setTargetAtTime(unpowered ? smoothstep(60, 700, rpm) * 0.13 : 0, now, 0.04);
    if (unpowered && speed > 0.3) {
      this.strokePhase += dt * Math.min(14, 0.9 + speed * 0.35) * 2;
      if (this.strokePhase >= 1) {
        this.strokePhase %= 1;
        this.playStroke(g.gearbox.bus);
      }
    }
    const levelScale = trim * (0.5 + 0.24 * rn + 0.46 * load) * (1 - 0.18 * overrun) * unfuelled;
    for (let i = 0; i < count; i += 1) {
      const layer = layers[i];
      const weight = i === first ? wFirst : i === second ? wSecond : 0;
      layer.gain.gain.setTargetAtTime(weight * levelScale * layer.trim, now, 0.018);
      layer.rate.setTargetAtTime(voiceRpm / layer.rpm, now, 0.014);
    }

    const open = 0.2 + 0.8 * load;
    const layerCutoff = clamp(1500 + 2600 * rn + 14000 * Math.pow(load, 0.8) + boost * 1200 - overrun * 500, 1200, 18000);
    g.loadTone.gain.setTargetAtTime(-5 + 8 * load, now, 0.05);
    g.layerLP.frequency.setTargetAtTime(layerCutoff, now, 0.035);
    g.layerRes.forEach(item => {
      item.filter.gain.setTargetAtTime(item.db * (0.08 + 0.42 * load), now, 0.06);
    });
    g.layerShelf.gain.setTargetAtTime(a.layerTone.shelfDb * (0.5 + load), now, 0.06);
    g.layerAir.gain.setTargetAtTime(a.layerTone.airDb * 0.3 * load * rn, now, 0.06);
    g.layerHP.frequency.setTargetAtTime(a.layerTone.highpass * 0.8, now, 0.08);

    const drive = a.drive || { amount: 0.6 };
    g.drivePre.gain.setTargetAtTime(0.8 + drive.amount * open * (0.8 + 1.2 * rn) + boost * 0.3, now, 0.045);
    g.drivePost.gain.setTargetAtTime(0.08 + 0.2 * load, now, 0.05);
    g.driveClean.gain.setTargetAtTime(0.9 - 0.18 * load, now, 0.05);

    const fundamental = Math.max(16, firing);

    const intake = a.intake;
    const intakeFreq = clamp(intake.min + fundamental * intake.factor * (0.45 + 0.55 * load), intake.min, intake.max);
    g.intakeBP.frequency.setTargetAtTime(intakeFreq, now, 0.04);
    const intakeLevel = intake.gain * 0.55 * Math.pow(throttle, 1.25) * (0.26 + 0.74 * rn);
    g.intakeGain.gain.setTargetAtTime(intakeLevel, now, 0.04);
    g.intakeAirBP.frequency.setTargetAtTime(2200 + 2400 * rn + 900 * load, now, 0.06);
    const airLevel = (intake.air ?? 0.35) * 0.1 * throttle * (0.25 + 0.75 * rn) * (0.55 + 0.45 * boost) * (1 - 0.5 * overrun);
    g.intakeAirGain.gain.setTargetAtTime(airLevel, now, 0.05);

    if (a.turbo && g.turbo) {
      const t = g.turbo;
      const target = running ? boost * (0.3 + 0.7 * throttle) : 0;
      const tau = target > this.spool ? 0.22 : 0.55;
      this.spool += (target - this.spool) * (1 - Math.exp(-dt / tau));
      const spool = clamp(this.spool, 0, 1);
      const level = a.turbo.level;
      const freq = 1500 + 4300 * Math.pow(spool, 0.85) + 500 * rn;
      t.low.frequency.setTargetAtTime(freq, now, 0.035);
      t.high.frequency.setTargetAtTime(freq * 1.013, now, 0.035);
      t.tone.frequency.setTargetAtTime(freq, now, 0.035);
      t.whistle.gain.setTargetAtTime(level * 0.022 * Math.pow(spool, 1.3), now, 0.03);
      t.toneGain.gain.setTargetAtTime(level * 0.42 * Math.pow(spool, 1.2), now, 0.03);
      t.rush.frequency.setTargetAtTime(900 + 2600 * spool, now, 0.05);
      t.rushGain.gain.setTargetAtTime(level * 0.18 * spool * (0.3 + 0.7 * throttle), now, 0.04);
    }

    const whineFreq = Math.max(60, (rpm / 60) * this.whineTeeth);
    g.whineOsc.frequency.setTargetAtTime(whineFreq, now, 0.03);
    const gearBoost = state.gear > 0 ? (state.gear <= 2 ? 1 : 0.7) : 0.22;
    g.whineGain.gain.setTargetAtTime(a.whine * rn * gearBoost * (0.35 + 0.65 * load) * 0.4, now, 0.05);

    const roadLevel = 0.26 * smoothstep(5, 150, state.speedKmh) + 0.24 * smoothstep(140, 330, state.speedKmh);
    g.roadGain.gain.setTargetAtTime(roadLevel, now, 0.08);
    g.roadLP.frequency.setTargetAtTime(240 + 560 * clamp(speedNorm, 0, 1.2), now, 0.08);
    const windLevel = 0.48 * Math.pow(clamp(state.speedKmh / 290, 0, 1.25), 2.35);
    g.windGain.gain.setTargetAtTime(windLevel, now, 0.08);
    g.windHP.frequency.setTargetAtTime(520 + 1150 * clamp(speedNorm, 0, 1.2), now, 0.08);

    let tireLevel = 0;
    if (state.wheelspin && state.engineOn) {
      tireLevel = clamp(0.35 + 0.65 * state.slip, 0, 1) * (0.45 + 0.55 * throttle) * 0.7;
      g.tireBP.frequency.setTargetAtTime(980 + 220 * clamp(state.slip, 0, 1.5) + 90 * Math.sin(now * 47), now, 0.03);
    }
    g.tireGain.gain.setTargetAtTime(tireLevel, now, 0.05);

    if (running) {
      const dThr = throttle - this.prevThrottle;
      this.tipCooldown = Math.max(0, this.tipCooldown - dt);
      if (dThr > 0.42 && this.tipCooldown <= 0 && rpm > 1300) {
        this.playTipIn(rn);
        this.tipCooldown = 0.2;
      }
    }
    this.prevThrottle = throttle;

    const pops = a.pops;
    if (throttle > 0.5) this.popsLeft = 1 + Math.floor(Math.random() * 2);
    if (state.overrun && rpm > pops.minRpm && !state.shifting && this.popsLeft > 0) {
      const intensity = clamp((rpm - pops.minRpm) / Math.max(1, redline - pops.minRpm), 0.15, 1);
      this.popAccum += dt * pops.rate * (0.55 + 0.75 * rn) * (0.4 + 0.6 * intensity);
      if (this.popAccum >= 1) {
        this.popAccum -= 1 + Math.random() * 0.5;
        if (this.popAccum < 0) this.popAccum = 0;
        this.playPop(pops.flavor, pops.level * 0.28, rn, 0);
        this.popsLeft -= 1;
      }
    } else {
      this.popAccum = Math.min(this.popAccum, 0.7);
    }

  }

  getLevel() {
    if (!this.analyser || !this.ctx || this.ctx.state !== 'running') return 0;
    this.analyser.getFloatTimeDomainData(this.analyserData);
    let sum = 0;
    for (let i = 0; i < this.analyserData.length; i += 1) {
      const value = this.analyserData[i];
      sum += value * value;
    }
    const rms = Math.sqrt(sum / this.analyserData.length);
    this.lastLevel = rms;
    return rms;
  }
  }

  global.EngineAudio = EngineAudio;
})(window);
