(function (global) {
const { ENGINES, peakStats, EngineSimulator, EngineAudio, RoadScene, RegimeI18n } = global;
const { t, L } = RegimeI18n;

const $ = id => document.getElementById(id);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const SVG_NS = 'http://www.w3.org/2000/svg';
const STORAGE_KEY = 'regime.settings.v1';
const ARC_START = 145;
const ARC_SPAN = 250;
const ARC_LENGTH = 69.444;
const RAD = Math.PI / 180;
const LED_COUNT = 14;
const LED_RADIUS = 159.5;
const LED_COLORS = [
  '#3fe08a', '#3fe08a', '#3fe08a', '#3fe08a', '#3fe08a',
  '#ffc857', '#ffc857', '#ffc857', '#ffc857',
  '#ff5a4f', '#ff5a4f', '#ff5a4f', '#ff5a4f', '#ff5a4f'
];

const THROTTLE_CODES = ['KeyW', 'KeyZ', 'ArrowUp'];
const BRAKE_CODES = ['KeyS', 'ArrowDown'];
const CLUTCH_CODES = ['KeyC', 'ShiftLeft', 'ShiftRight'];

const decimalMark = () => (RegimeI18n.getLang() === 'fr' ? ',' : '.');
const formatDecimal = (value, digits = 1) => value.toFixed(digits).replace('.', decimalMark());
const formatSeconds = value => `${value.toFixed(2).replace('.', decimalMark())} s`;

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    return {};
  }
}

const store = readStore();
const bests = store.bests && typeof store.bests === 'object' ? store.bests : {};

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (error) {
    return;
  }
}

const el = {
  body: document.body,
  engineTabs: $('engineTabs'),
  vuBar: $('vuBar'),
  muteBtn: $('muteBtn'),
  volume: $('volume'),
  langBtn: $('langBtn'),
  helpBtn: $('helpBtn'),
  tacho: $('tacho'),
  tachoScale: $('tachoScale'),
  shiftLeds: $('shiftLeds'),
  redlineArc: $('redlineArc'),
  progressArc: $('progressArc'),
  needleGroup: $('needleGroup'),
  rpmValue: $('rpmValue'),
  speedValue: $('speedValue'),
  gearValue: $('gearValue'),
  startBtn: $('startBtn'),
  damage: $('damage'),
  ignBtn: $('ignBtn'),
  ignBtnLabel: $('ignBtnLabel'),
  ignBtnHint: $('ignBtnHint'),
  styleBtn: $('styleBtn'),
  transBtn: $('transBtn'),
  clutchBtn: $('clutchBtn'),
  clutchPedal: $('clutchPedal'),
  clutchValue: $('clutchValue'),
  startBtnLabel: $('startBtnLabel'),
  startBtnHint: $('startBtnHint'),
  resetBtn: $('resetBtn'),
  sceneCanvas: $('sceneCanvas'),
  scenePlace: $('scenePlace'),
  sceneMoment: $('sceneMoment'),
  chronoBox: $('chronoBox'),
  chronoValue: $('chronoValue'),
  chronoBest: $('chronoBest'),
  chipSlip: $('chipSlip'),
  chipLimiter: $('chipLimiter'),
  chipBoost: $('chipBoost'),
  chipShift: $('chipShift'),
  chipClutch: $('chipClutch'),
  teleMeta: $('teleMeta'),
  metricTorque: $('metricTorque'),
  barTorque: $('barTorque'),
  metricPower: $('metricPower'),
  metricPowerUnit: $('metricPowerUnit'),
  barPower: $('barPower'),
  metricBoostLabel: $('metricBoostLabel'),
  metricBoost: $('metricBoost'),
  metricBoostUnit: $('metricBoostUnit'),
  barBoost: $('barBoost'),
  metricCoolant: $('metricCoolant'),
  barCoolant: $('barCoolant'),
  tagline: $('tagline'),
  brakePedal: $('brakePedal'),
  brakeValue: $('brakeValue'),
  throttlePedal: $('throttlePedal'),
  throttleValue: $('throttleValue'),
  gearboxMeta: $('gearboxMeta'),
  shiftDownBtn: $('shiftDownBtn'),
  gearDisplay: $('gearDisplay'),
  gearBig: $('gearBig'),
  gearState: $('gearState'),
  shiftUpBtn: $('shiftUpBtn'),
  gearPills: $('gearPills'),
  specsMeta: $('specsMeta'),
  specGrid: $('specGrid'),
  helpModal: $('helpModal'),
  toast: $('toast')
};

const initialIndex = Math.max(0, ENGINES.findIndex(engine => engine.id === store.engine));
let engine = ENGINES[initialIndex];
let peaks = peakStats(engine);

const sim = new EngineSimulator(engine);
const audio = new EngineAudio();
const scene = new RoadScene(el.sceneCanvas);

const state = {
  engineIndex: initialIndex,
  keys: new Set(),
  pointerThrottle: new Set(),
  pointerBrake: new Set(),
  pointerClutch: new Set(),
  preparing: false,
  startUiForced: false,
  helpOpen: false,
  lastFrame: 0,
  vu: 0,
  ledCode: '',
  toastTimer: 0,
  denyTimer: 0,
  shiftUi: '',
  startUi: '',
  helpReturnFocus: null
};

const leds = [];
const tabButtons = [];
const pills = [];

function setText(node, value) {
  if (node.__text !== value) {
    node.__text = value;
    node.textContent = value;
  }
}

function setPress(node, value) {
  const rounded = Math.round(clamp(value, 0, 1) * 200) / 200;
  if (node.__press !== rounded) {
    node.__press = rounded;
    node.style.setProperty('--press', rounded.toFixed(3));
  }
}

function setBar(node, value) {
  const rounded = Math.round(clamp(value, 0, 1) * 200) / 200;
  if (node.__bar !== rounded) {
    node.__bar = rounded;
    node.style.width = `${(rounded * 100).toFixed(1)}%`;
  }
}

function showToast(message, duration = 2200) {
  el.toast.textContent = message;
  el.toast.classList.add('show');
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    el.toast.classList.remove('show');
  }, duration);
}

function hasCode(codes) {
  for (let i = 0; i < codes.length; i += 1) {
    if (state.keys.has(codes[i])) return true;
  }
  return false;
}

function rawThrottle() {
  return state.pointerThrottle.size > 0 || hasCode(THROTTLE_CODES) ? 1 : 0;
}

function rawBrake() {
  return state.pointerBrake.size > 0 || hasCode(BRAKE_CODES) ? 1 : 0;
}

function clearInputs() {
  releaseAllStarters();
  state.keys.clear();
  state.pointerThrottle.clear();
  state.pointerBrake.clear();
  state.pointerClutch.clear();
}

function driveModes() {
  const arcade = store.style === 'arcade';
  return {
    arcade,
    auto: store.transmission === 'auto',
    manualClutch: !arcade && store.transmission !== 'auto' && store.clutch === 'manual'
  };
}

const clutchLevels = new Map();

function rawClutch() {
  if (hasCode(CLUTCH_CODES)) {
    return 1;
  }
  let depth = 0;
  state.pointerClutch.forEach(id => {
    depth = Math.max(depth, clutchLevels.has(id) ? clutchLevels.get(id) : 1);
  });
  return depth;
}

function bindClutchTravel(button) {
  const starts = new Map();
  button.addEventListener('pointerdown', event => {
    const id = `p${event.pointerId}`;
    starts.set(id, event.clientY);
    clutchLevels.set(id, 1);
  });
  button.addEventListener('pointermove', event => {
    const id = `p${event.pointerId}`;
    if (!state.pointerClutch.has(id)) return;
    clutchLevels.set(id, Math.min(1, Math.max(0, 1 - (event.clientY - starts.get(id)) / 130)));
  });
}

function syncModes() {
  const { arcade, auto, manualClutch } = driveModes();
  el.body.classList.toggle('arcade', arcade);
  setText(el.styleBtn, t(arcade ? 'styleArcade' : 'styleSim') + (el.body.classList.contains('mobile') ? '' : ' · V'));
  el.body.classList.toggle('trans-auto', auto);
  el.body.classList.toggle('clutch-manual', manualClutch);
  const keyHint = key => (el.body.classList.contains('mobile') ? '' : ` · ${key}`);
  setText(el.transBtn, t(auto ? 'transAuto' : 'transManual') + keyHint('T'));
  setText(el.clutchBtn, t(manualClutch ? 'clutchManual' : 'clutchAuto') + keyHint('B'));
  el.clutchBtn.hidden = auto || arcade;
  const depth = manualClutch ? rawClutch() : 0;
  el.clutchPedal.classList.toggle('pressed', depth > 0);
  el.clutchPedal.style.setProperty('--press', String(depth));
  setText(el.clutchValue, String(Math.round(depth * 100)));
}

function toggleStore(key, first, second) {
  store[key] = store[key] === second ? first : second;
  saveStore();
  state.pointerClutch.clear();
  applyMeta();
  syncModes();
}

function buildTabs() {
  el.engineTabs.textContent = '';
  tabButtons.length = 0;
  ENGINES.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'engine-tab';
    button.dataset.engine = item.id;
    button.innerHTML = `<span class="tab-order">${item.order}</span><span class="tab-body"><span class="tab-name">${item.tabName}</span><span class="tab-sub">${L(item.tabSub)}</span></span>`;
    button.setAttribute('aria-pressed', 'false');
    button.title = `${item.name} (${index + 1})`;
    button.addEventListener('click', () => selectEngine(item.id, true));
    el.engineTabs.appendChild(button);
    tabButtons.push(button);
  });
}

function buildGearPills() {
  pills.length = 0;
  el.gearPills.textContent = '';
  const count = engine.physics.gears.length;
  for (let gear = 0; gear <= count; gear += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gear-pill';
    button.textContent = gear === 0 ? 'N' : String(gear);
    button.dataset.gear = String(gear);
    button.setAttribute('aria-label', gear === 0 ? t('gearPillNeutral') : t('gearPillGear', { gear }));
    button.addEventListener('click', () => {
      sim.selectGear(gear);
      resumeAudio();
    });
    el.gearPills.appendChild(button);
    pills.push(button);
  }
}

function buildTachoScale() {
  const p = engine.physics;
  const gaugeMax = p.gaugeMax;
  const redline = p.redline;
  el.tachoScale.textContent = '';

  const unit = document.createElementNS(SVG_NS, 'text');
  unit.setAttribute('x', '220');
  unit.setAttribute('y', '134');
  unit.setAttribute('text-anchor', 'middle');
  unit.setAttribute('class', 'dial-unit');
  unit.textContent = t('dialUnit');
  el.tachoScale.appendChild(unit);

  for (let rpm = 0; rpm <= gaugeMax; rpm += 250) {
    const frac = rpm / gaugeMax;
    const angle = (ARC_START + frac * ARC_SPAN) * RAD;
    const major = rpm % 1000 === 0;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const r0 = 178;
    const r1 = major ? 165 : 172;
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', (220 + r0 * cos).toFixed(2));
    line.setAttribute('y1', (220 + r0 * sin).toFixed(2));
    line.setAttribute('x2', (220 + r1 * cos).toFixed(2));
    line.setAttribute('y2', (220 + r1 * sin).toFixed(2));
    line.setAttribute('stroke', rpm >= redline ? '#ff5d52' : major ? 'rgba(255,255,255,0.66)' : 'rgba(255,255,255,0.24)');
    line.setAttribute('stroke-width', major ? '2.6' : '1.4');
    line.setAttribute('stroke-linecap', 'round');
    el.tachoScale.appendChild(line);

    if (major && rpm > 0) {
      const text = document.createElementNS(SVG_NS, 'text');
      text.setAttribute('x', (220 + 146 * cos).toFixed(2));
      text.setAttribute('y', (220 + 146 * sin).toFixed(2));
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('class', rpm >= redline ? 'tick-label red' : 'tick-label');
      text.textContent = String(rpm / 1000);
      el.tachoScale.appendChild(text);
    }
  }

  const startFrac = redline / gaugeMax;
  const startLen = startFrac * ARC_LENGTH;
  const redLen = (1 - startFrac) * ARC_LENGTH;
  el.redlineArc.style.strokeDasharray = `${redLen.toFixed(3)} 100`;
  el.redlineArc.style.strokeDashoffset = `${(-startLen).toFixed(3)}`;
}

function buildLeds() {
  leds.length = 0;
  el.shiftLeds.textContent = '';
  const startAngle = 201;
  const endAngle = 339;
  for (let i = 0; i < LED_COUNT; i += 1) {
    const angle = startAngle + ((endAngle - startAngle) * i) / (LED_COUNT - 1);
    const rad = angle * RAD;
    const x = 220 + LED_RADIUS * Math.cos(rad);
    const y = 220 + LED_RADIUS * Math.sin(rad);
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', (-7.2).toFixed(2));
    rect.setAttribute('y', (-2.5).toFixed(2));
    rect.setAttribute('width', '14.4');
    rect.setAttribute('height', '5');
    rect.setAttribute('rx', '2.5');
    rect.setAttribute('fill', 'rgba(255,255,255,0.13)');
    rect.setAttribute('class', 'shift-led');
    rect.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(angle + 90).toFixed(2)})`);
    el.shiftLeds.appendChild(rect);
    leds.push(rect);
  }
  state.ledCode = '';
}

function updateLeds(gaugeNorm, limiter, time) {
  const rel = gaugeNorm;
  let lit = 0;
  if (rel > 0.52) lit = Math.round(clamp((rel - 0.52) / 0.48, 0, 1) * LED_COUNT);
  const blink = limiter ? Math.floor(time * 14) % 2 === 0 : false;
  const code = `${lit}|${limiter ? 1 : 0}|${blink ? 1 : 0}`;
  if (code === state.ledCode) return;
  state.ledCode = code;
  for (let i = 0; i < leds.length; i += 1) {
    let fill = 'rgba(255,255,255,0.13)';
    if (limiter) fill = blink ? '#ff5a4f' : '#ffd9d4';
    else if (i < lit) fill = LED_COLORS[i];
    leds[i].setAttribute('fill', fill);
  }
}

function updateChronoBest() {
  const best = Number(bests[engine.id]);
  setText(el.chronoBest, Number.isFinite(best) && best > 0 ? t('chronoBestValue', { time: formatSeconds(best) }) : t('chronoBest'));
}

function applyMeta() {
  const drive = engine.physics.drive;
  const driveLabel = drive === 'fwd' ? t('driveFwd') : drive === 'awd' ? t('driveAwd') : t('driveRwd');
  const clutchLabel = engine.physics.gearbox === 'palette' ? t('clutchPalette') : t(driveModes().manualClutch ? 'clutchManual' : 'clutchMetaAuto');
  el.gearboxMeta.textContent = t('gearsMeta', { n: engine.physics.gears.length, drive: driveLabel, clutch: clutchLabel });
  el.specsMeta.textContent = engine.tabName;
  el.teleMeta.textContent = t('teleMetaValue', { n: engine.physics.gears.length });
  el.metricPowerUnit.textContent = t('metricPowerUnit');

  if (engine.audio.turbo) {
    el.metricBoostLabel.textContent = t('metricBoostTurbo');
    el.metricBoostUnit.textContent = 'bar';
    el.metricBoost.textContent = formatDecimal(0, 2);
    el.metricBoost.__text = formatDecimal(0, 2);
  } else {
    el.metricBoostLabel.textContent = t('metricIntake');
    el.metricBoostUnit.textContent = 'kPa';
    el.metricBoost.textContent = '30';
    el.metricBoost.__text = '30';
  }
  el.chipBoost.style.display = engine.audio.turbo ? '' : 'none';
}

function selectEngine(id, user = false) {
  const nextIndex = ENGINES.findIndex(item => item.id === id);
  if (nextIndex < 0) return;
  const changed = nextIndex !== state.engineIndex || sim.engine !== ENGINES[nextIndex];
  state.engineIndex = nextIndex;
  engine = ENGINES[nextIndex];
  peaks = peakStats(engine);
  sim.setEngine(engine);
  scene.setEngine(engine);
  state.ledCode = '';
  state.shiftUi = '';
  state.startUi = '';

  el.body.dataset.engine = engine.id;
  tabButtons.forEach(button => {
    const active = button.dataset.engine === engine.id;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  const activeTab = tabButtons[state.engineIndex];
  if (activeTab && el.engineTabs.scrollWidth > el.engineTabs.clientWidth + 1) {
    const tabRect = activeTab.getBoundingClientRect();
    const wrapRect = el.engineTabs.getBoundingClientRect();
    const delta = (tabRect.left + tabRect.width / 2) - (wrapRect.left + wrapRect.width / 2);
    el.engineTabs.scrollLeft += delta;
  }
  setText(el.scenePlace, L(engine.scene.place));
  setText(el.sceneMoment, L(engine.scene.moment));
  setText(el.tagline, L(engine.tagline));
  el.specGrid.innerHTML = L(engine.stats)
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join('');

  applyMeta();
  buildGearPills();
  buildTachoScale();
  buildLeds();
  updateChronoBest();
  updateStartButton(sim.getState());

  store.engine = engine.id;
  saveStore();

  if (changed && audio.ctx) {
    audio.prepare(engine).catch(handleAudioError);
  }
  if (user) showToast(t('toastSelected', { name: engine.name }), 1700);
}

function updateStartButton(simState) {
  let mode = 'off';
  if (simState.starterBurnt) mode = 'burnt';
  else if (state.preparing) mode = 'loading';
  else if (simState.starting) mode = 'starting';
  else if (simState.engineOn) mode = 'running';
  if (mode === state.startUi && !state.startUiForced) return;
  state.startUi = mode;
  el.startBtn.classList.toggle('running', mode === 'running');
  el.startBtn.classList.toggle('starting', mode === 'starting');
  if (mode === 'loading') {
    setText(el.startBtnLabel, t('startLoading'));
    setText(el.startBtnHint, t('startLoadingHint'));
  } else if (mode === 'starting') {
    setText(el.startBtnLabel, t('startStarting'));
    setText(el.startBtnHint, t('startStartingHint'));
  } else if (mode === 'running') {
    setText(el.startBtnLabel, t('startRunning'));
    setText(el.startBtnHint, t('startRunningHint'));
  } else if (mode === 'burnt') {
    setText(el.startBtnLabel, t('startBurnt'));
    setText(el.startBtnHint, t('startBurntHint'));
  } else {
    setText(el.startBtnLabel, t('startOff'));
    setText(el.startBtnHint, t('startOffHint'));
  }
}

function handleAudioError() {
  showToast(t('audioError'), 3200);
}

async function resumeAudio() {
  if (!audio.ctx) return;
  try {
    await audio.resume();
  } catch (error) {
    return;
  }
}

async function withAudio(action) {
  if (state.preparing) return;
  const targetId = engine.id;
  state.preparing = true;
  state.startUiForced = true;
  el.startBtn.disabled = true;
  updateStartButton(sim.getState());
  try {
    await audio.prepare(engine);
    await audio.resume();
  } catch (error) {
    handleAudioError();
  }
  state.preparing = false;
  state.startUiForced = false;
  el.startBtn.disabled = false;
  if (engine.id !== targetId) {
    updateStartButton(sim.getState());
    return;
  }
  action();
  updateStartButton(sim.getState());
}

function bindMobileExtras() {
  if (!document.body.classList.contains('mobile')) return;
  const info = $('infoBtn');
  const fullscreen = $('fullscreenBtn');
  const root = document.documentElement;
  const sheet = document.querySelector('.specs-panel');
  sheet.append($('tagline'), document.querySelector('.scene-tag'), $('gearboxMeta'), document.querySelector('.volume'));
  info.addEventListener('click', () => {
    document.body.classList.toggle('show-specs');
  });
  if (!root.requestFullscreen) fullscreen.hidden = true;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await root.requestFullscreen();
      await screen.orientation.lock('landscape');
    } catch (error) {
      return;
    }
  });
  window.matchMedia('(orientation: portrait)').addEventListener('change', event => {
    if (event.matches) clearInputs();
  });
}

const starterHolds = new Set();

function pressStarter(id = 'api') {
  if (starterHolds.has(id)) return;
  const first = starterHolds.size === 0;
  starterHolds.add(id);
  if (!first) return;
  withAudio(() => {
    sim.setArcade(driveModes().arcade);
    if (sim.arcade) sim.setIgnition(true);
    if (starterHolds.size > 0) sim.startEngine();
  });
}

function releaseStarter(id = 'api') {
  if (!starterHolds.delete(id) || starterHolds.size > 0) return;
  sim.releaseStarter();
  updateStartButton(sim.getState());
}

function releaseAllStarters() {
  for (const id of Array.from(starterHolds)) releaseStarter(id);
}

function bindStarter(button) {
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    try {
      button.setPointerCapture(event.pointerId);
    } catch (error) {
      return pressStarter(`p${event.pointerId}`);
    }
    pressStarter(`p${event.pointerId}`);
  });
  const release = event => releaseStarter(`p${event.pointerId}`);
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('contextmenu', event => event.preventDefault());
  button.addEventListener('keydown', event => {
    if (event.code !== 'Space' && event.code !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat) pressStarter('button');
  });
  button.addEventListener('keyup', event => {
    if (event.code === 'Space' || event.code === 'Enter') releaseStarter('button');
  });
  button.addEventListener('blur', () => releaseStarter('button'));
}

function toggleIgnition() {
  if (sim.ignition) {
    sim.setIgnition(false);
    updateStartButton(sim.getState());
    return;
  }
  withAudio(() => sim.setIgnition(true));
}

function syncDamage() {
  if (driveModes().arcade) {
    el.damage.hidden = true;
    return;
  }
  const parts = [];
  if (sim.engineHealth < 0.995) parts.push(`${t('damageEngine')} ${Math.round(sim.engineHealth * 100)} %`);
  if (sim.boxHealth < 0.995) parts.push(`${t('damageBox')} ${Math.round(sim.boxHealth * 100)} %`);
  if (sim.clutchTemp > 0.35) parts.push(`${t('damageClutch')} ${Math.round(sim.clutchTemp * 100)} %`);
  if (sim.clutchHealth < 0.995) parts.push(`${t('damageClutchWear')} ${Math.round(sim.clutchHealth * 100)} %`);
  if (sim.engineOn && sim.coolant < 60) parts.push(t('coldEngine'));
  el.damage.hidden = parts.length === 0;
  setText(el.damage, parts.join(' · '));
}

function syncIgnition() {
  el.ignBtn.classList.toggle('on', sim.ignition);
  el.ignBtn.setAttribute('aria-pressed', String(sim.ignition));
  setText(el.ignBtnLabel, t(sim.ignition ? 'ignOn' : 'ignOff'));
  setText(el.ignBtnHint, t('ignHint'));
}

function resetSim() {
  releaseAllStarters();
  audio.stopStarter();
  sim.reset();
  state.startUi = '';
  state.shiftUi = '';
  updateStartButton(sim.getState());
  showToast(t('simReset'));
}

function updateMuteButton() {
  const muted = audio.muted;
  el.muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  el.muteBtn.setAttribute('aria-label', muted ? t('unmuteLabel') : t('muteLabel'));
  el.muteBtn.title = muted ? t('unmuteTitle') : t('muteTitle');
}

function toggleMute() {
  audio.setMuted(!audio.muted);
  store.muted = audio.muted;
  saveStore();
  updateMuteButton();
  showToast(audio.muted ? t('soundOff') : t('soundOn'), 1400);
}

function updateLangButton() {
  const lang = RegimeI18n.getLang();
  el.langBtn.querySelectorAll('.lang-opt').forEach(opt => {
    opt.classList.toggle('active', opt.dataset.lang === lang);
  });
  el.langBtn.title = t('langTitle');
  el.langBtn.setAttribute('aria-label', t('langAria'));
}

function refreshLanguage() {
  RegimeI18n.applyStatic();
  updateLangButton();
  tabButtons.forEach((button, index) => {
    const item = ENGINES[index];
    const sub = button.querySelector('.tab-sub');
    if (sub) sub.textContent = L(item.tabSub);
    button.title = `${item.name} (${index + 1})`;
  });
  setText(el.scenePlace, L(engine.scene.place));
  setText(el.sceneMoment, L(engine.scene.moment));
  setText(el.tagline, L(engine.tagline));
  el.specGrid.innerHTML = L(engine.stats)
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join('');
  applyMeta();
  buildGearPills();
  buildTachoScale();
  buildLeds();
  updateChronoBest();
  state.ledCode = '';
  state.startUi = '';
  state.shiftUi = '';
  updateMuteButton();
  updateStartButton(sim.getState());
}

function setLanguage(next, announce = true) {
  const lang = RegimeI18n.setLang(next);
  store.lang = lang;
  saveStore();
  refreshLanguage();
  if (announce) showToast(t(lang === 'fr' ? 'langToastFr' : 'langToastEn'), 1600);
  return lang;
}

function flashDeny(key = 'deny') {
  el.gearDisplay.classList.remove('deny');
  void el.gearDisplay.offsetWidth;
  el.gearDisplay.classList.add('deny');
  window.clearTimeout(state.denyTimer);
  state.denyTimer = window.setTimeout(() => el.gearDisplay.classList.remove('deny'), 380);
  showToast(t(key), 2200);
}

function openHelp() {
  if (state.helpOpen) return;
  state.helpOpen = true;
  state.helpReturnFocus = document.activeElement;
  el.helpModal.hidden = false;
  el.body.style.overflow = 'hidden';
  const close = el.helpModal.querySelector('.modal-close');
  if (close) close.focus({ preventScroll: true });
}

function closeHelp() {
  if (!state.helpOpen) return;
  state.helpOpen = false;
  el.helpModal.hidden = true;
  el.body.style.overflow = '';
  if (state.helpReturnFocus && typeof state.helpReturnFocus.focus === 'function') {
    state.helpReturnFocus.focus({ preventScroll: true });
  }
}

function handleAppEvents(events) {
  for (const event of events) {
    if (event.type === 'deny') flashDeny();
    else if (event.type === 'grind' || event.type === 'needclutch') flashDeny('needClutch');
    else if (event.type === 'stall') showToast(t('stalled'), 2600);
    else if (event.type === 'overrev') showToast(t('overRev'), 1800);
    else if (event.type === 'blown') showToast(t(event.cause === 'seized' ? 'engineSeized' : event.cause === 'valves' ? 'valvesStuck' : 'engineBlown'), 3600);
    else if (event.type === 'enginedead') showToast(t('engineBlown'), 3600);
    else if (event.type === 'coldwarning') showToast(t('coldWarning'), 3200);
    else if (event.type === 'boxbreak' || event.type === 'boxdead') showToast(t('boxBroken'), 3600);
    else if (event.type === 'clutchdead') showToast(t('clutchDead'), 3600);
    else if (event.type === 'clutchburn') showToast(t('clutchBurnt'), 3000);
    else if (event.type === 'starterhot') showToast(t('starterHot'), 2600);
    else if (event.type === 'starterburnt' || event.type === 'starterdead') showToast(t('startBurntHint'), 3200);
    else if (event.type === 'chrono') {
      const time = event.time;
      const previous = Number(bests[engine.id]);
      if (!Number.isFinite(previous) || previous <= 0 || time < previous) {
        bests[engine.id] = Number(time.toFixed(3));
        store.bests = bests;
        saveStore();
        updateChronoBest();
        showToast(t('chronoNew', { time: formatSeconds(time) }), 3000);
      } else {
        showToast(t('chronoTime', { time: formatSeconds(time) }), 2400);
      }
    }
  }
}

function bindPedal(button, set) {
  const active = new Set();
  const down = id => {
    if (active.has(id)) return;
    active.add(id);
    set.add(id);
  };
  const up = id => {
    if (!active.has(id)) return;
    active.delete(id);
    set.delete(id);
  };
  button.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    down(`p${event.pointerId}`);
    try {
      button.setPointerCapture(event.pointerId);
    } catch (error) {
      return;
    }
    resumeAudio();
  });
  const pointerUp = event => up(`p${event.pointerId}`);
  button.addEventListener('pointerup', pointerUp);
  button.addEventListener('pointercancel', pointerUp);
  button.addEventListener('lostpointercapture', pointerUp);
  button.addEventListener('contextmenu', event => event.preventDefault());
  button.addEventListener('keydown', event => {
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      if (!event.repeat) down('kbd');
    }
  });
  button.addEventListener('keyup', event => {
    if (event.code === 'Space' || event.code === 'Enter') up('kbd');
  });
  button.addEventListener('blur', () => {
    up('kbd');
    for (const id of Array.from(active)) {
      if (id !== 'kbd') up(id);
    }
  });
  button.addEventListener('click', event => event.preventDefault());
}

function bindEvents() {
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target;
    const range = target instanceof HTMLInputElement && target.type === 'range';

    if (event.code === 'Escape') {
      if (state.helpOpen) {
        event.preventDefault();
        closeHelp();
      }
      return;
    }
    if (state.helpOpen) {
      if (event.code === 'KeyH' || event.code === 'Slash') {
        event.preventDefault();
        closeHelp();
      }
      return;
    }
    if (range) return;

    if (THROTTLE_CODES.includes(event.code)) {
      state.keys.add(event.code);
      event.preventDefault();
      return;
    }
    if (CLUTCH_CODES.includes(event.code)) {
      state.keys.add(event.code);
      event.preventDefault();
      return;
    }
    if (BRAKE_CODES.includes(event.code)) {
      state.keys.add(event.code);
      event.preventDefault();
      return;
    }
    if (event.repeat) {
      if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') event.preventDefault();
      return;
    }
    switch (event.code) {
      case 'KeyQ':
      case 'KeyA':
      case 'ArrowLeft':
        event.preventDefault();
        sim.shiftDown();
        resumeAudio();
        break;
      case 'KeyD':
      case 'ArrowRight':
        event.preventDefault();
        sim.shiftUp();
        resumeAudio();
        break;
      case 'KeyV':
        if (!event.repeat) toggleStore('style', 'sim', 'arcade');
        break;
      case 'KeyT':
        if (!event.repeat) toggleStore('transmission', 'manual', 'auto');
        break;
      case 'KeyB':
        if (!event.repeat) toggleStore('clutch', 'auto', 'manual');
        break;
      case 'KeyN':
        sim.selectGear(0);
        resumeAudio();
        break;
      case 'KeyI':
        toggleIgnition();
        break;
      case 'KeyE':
        if (!event.repeat) pressStarter('key');
        break;
      case 'KeyM':
        toggleMute();
        break;
      case 'KeyR':
        resetSim();
        break;
      case 'KeyH':
      case 'Slash':
        event.preventDefault();
        openHelp();
        break;
      case 'KeyL':
        setLanguage(RegimeI18n.getLang() === 'en' ? 'fr' : 'en');
        break;
      case 'Digit1':
      case 'Numpad1':
        selectEngine(ENGINES[0].id, true);
        break;
      case 'Digit2':
      case 'Numpad2':
        selectEngine(ENGINES[1].id, true);
        break;
      case 'Digit3':
      case 'Numpad3':
        selectEngine(ENGINES[2].id, true);
        break;
      case 'Digit4':
      case 'Numpad4':
        selectEngine(ENGINES[3].id, true);
        break;
      case 'Digit5':
      case 'Numpad5':
        selectEngine(ENGINES[4].id, true);
        break;
      default:
        break;
    }
  });

  window.addEventListener('keyup', event => {
    state.keys.delete(event.code);
    if (event.code === 'KeyE') releaseStarter('key');
  });

  window.addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInputs();
  });
  window.addEventListener('pointerdown', () => {
    resumeAudio();
  });

  bindStarter(el.startBtn);
  bindMobileExtras();
  el.ignBtn.addEventListener('click', toggleIgnition);
  el.resetBtn.addEventListener('click', resetSim);
  el.muteBtn.addEventListener('click', toggleMute);
  el.langBtn.addEventListener('click', () => {
    setLanguage(RegimeI18n.getLang() === 'en' ? 'fr' : 'en');
  });
  el.helpBtn.addEventListener('click', openHelp);

  el.volume.addEventListener('input', () => {
    const value = Number(el.volume.value) / 100;
    audio.setVolume(value);
    store.volume = value;
    saveStore();
  });

  el.helpModal.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('[data-close]')) closeHelp();
  });

  const bindShift = (button, shift) => {
    const mobile = document.body.classList.contains('mobile');
    button.addEventListener(mobile ? 'pointerdown' : 'click', event => {
      event.preventDefault();
      if (mobile && navigator.vibrate) navigator.vibrate(18);
      shift();
      resumeAudio();
    });
  };
  bindShift(el.shiftDownBtn, () => sim.shiftDown());
  bindShift(el.shiftUpBtn, () => sim.shiftUp());
  window.addEventListener('touchend', () => {
    resumeAudio();
  });

  el.styleBtn.addEventListener('click', () => toggleStore('style', 'sim', 'arcade'));
  el.transBtn.addEventListener('click', () => toggleStore('transmission', 'manual', 'auto'));
  el.clutchBtn.addEventListener('click', () => toggleStore('clutch', 'auto', 'manual'));
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || event.isPrimary) return;
    const button = event.target.closest('button:not(.pedal)');
    if (button && !button.disabled) button.click();
  });
  ['gesturestart', 'gesturechange', 'dblclick'].forEach(type => {
    document.addEventListener(type, event => event.preventDefault(), { passive: false });
  });
  bindPedal(el.clutchPedal, state.pointerClutch);
  bindClutchTravel(el.clutchPedal);
  bindPedal(el.throttlePedal, state.pointerThrottle);
  bindPedal(el.brakePedal, state.pointerBrake);
}

function updateChips(simState) {
  el.chipSlip.classList.toggle('show', Boolean(simState.wheelspin && simState.engineOn));
  el.chipLimiter.classList.toggle('show', Boolean(simState.limiter));
  el.chipClutch.classList.toggle('show', Boolean(simState.clutchSlip));
  el.chipShift.classList.toggle('show', Boolean(simState.shifting));
  if (simState.shifting) {
    const label = simState.pendingGear === 0 ? 'N' : String(simState.pendingGear);
    setText(el.chipShift, t('chipShiftValue', { gear: label }));
  }
  if (engine.audio.turbo) {
    const boostOn = simState.boost > 0.04 && simState.engineOn;
    el.chipBoost.classList.toggle('show', boostOn);
    if (boostOn) setText(el.chipBoost, t('chipBoostValue', { bar: formatDecimal(simState.boostBar, 2) }));
  }
}

function updateUI(simState, dt, time) {
  const p = engine.physics;
  const gaugeNorm = simState.gaugeNorm;

  setText(el.rpmValue, String(Math.round(simState.rpm / 10) * 10));
  setText(el.speedValue, String(Math.round(simState.speedKmh)));

  el.needleGroup.setAttribute('transform', `rotate(${(-125 + gaugeNorm * 250).toFixed(2)} 220 220)`);
  el.progressArc.style.strokeDasharray = `${(gaugeNorm * ARC_LENGTH).toFixed(2)} 100`;
  updateLeds(gaugeNorm, simState.limiter, time);

  const pending = simState.pendingGear;
  const gearText = pending !== null ? (pending === 0 ? 'N' : String(pending)) : simState.gearLabel;
  setText(el.gearValue, gearText);
  setText(el.gearBig, gearText);
  let gearStateText;
  if (simState.shifting) {
    gearStateText = pending === 0 ? t('gearToNeutral') : t('gearShifting', { gear: pending });
  } else if (simState.gear === 0) {
    gearStateText = t('gearNeutralState');
  } else {
    gearStateText = simState.locked || !simState.engineOn ? t('gearEngaged', { gear: simState.gear }) : t('gearClutch', { gear: simState.gear });
  }
  setText(el.gearState, gearStateText);
  el.gearDisplay.classList.toggle('shifting', Boolean(simState.shifting));
  const pillCode = `${simState.gear}|${pending === null ? '' : pending}`;
  if (pillCode !== state.shiftUi) {
    state.shiftUi = pillCode;
    for (const pill of pills) {
      const gear = Number(pill.dataset.gear);
      pill.classList.toggle('active', gear === simState.gear);
      pill.classList.toggle('pending', pending !== null && gear === pending);
    }
  }

  updateStartButton(simState);

  setPress(el.throttlePedal.querySelector('.pedal-fill'), simState.throttle);
  setPress(el.brakePedal.querySelector('.pedal-fill'), simState.brake);
  setText(el.throttleValue, String(Math.round(simState.throttle * 100)));
  setText(el.brakeValue, String(Math.round(simState.brake * 100)));
  el.throttlePedal.classList.toggle('active', rawThrottle() > 0);
  el.brakePedal.classList.toggle('active', rawBrake() > 0);

  let chronoText = '—';
  if (simState.chronoDone && simState.lastChrono !== null) chronoText = formatSeconds(simState.lastChrono);
  else if (simState.chrono !== null && !simState.chronoDone) chronoText = formatSeconds(simState.chrono);
  setText(el.chronoValue, chronoText);
  el.chronoBox.classList.toggle('active', simState.chrono !== null && !simState.chronoDone);

  updateChips(simState);

  const torque = Math.max(0, Math.round(simState.torque));
  const power = Math.max(0, Math.round(simState.power));
  setText(el.metricTorque, String(torque));
  setText(el.metricPower, String(power));
  setBar(el.barTorque, torque / peaks.maxTorque.nm);
  setBar(el.barPower, power / peaks.maxPower.ch);

  if (p.turbo) {
    setText(el.metricBoost, formatDecimal(simState.boostBar, 2));
    setBar(el.barBoost, simState.boost);
  } else {
    setText(el.metricBoost, String(Math.round(simState.intakeKpa)));
    setBar(el.barBoost, simState.intakeKpa / 100);
  }
  setText(el.metricCoolant, String(Math.round(simState.coolant)));
  setBar(el.barCoolant, (simState.coolant - 10) / 105);

  const level = audio.getLevel();
  const targetVu = clamp(Math.pow(level * 3.4, 0.72), 0, 1);
  const vuTau = targetVu > state.vu ? 0.03 : 0.2;
  state.vu += (targetVu - state.vu) * (1 - Math.exp(-dt / vuTau));
  if (state.vu < 0.004) state.vu = 0;
  const vuRounded = Math.round(state.vu * 100) / 100;
  if (el.vuBar.__vu !== vuRounded) {
    el.vuBar.__vu = vuRounded;
    el.vuBar.style.transform = `scaleX(${vuRounded.toFixed(2)})`;
  }
}

function frame(now) {
  window.requestAnimationFrame(frame);
  const dt = state.lastFrame ? clamp((now - state.lastFrame) / 1000, 0, 0.05) : 1 / 60;
  state.lastFrame = now;
  const throttle = rawThrottle();
  const brake = rawBrake();

  syncModes();
  syncIgnition();
  syncDamage();
  sim.update(dt, { throttle, brake, clutch: rawClutch(), ...driveModes() });
  const simState = sim.getState();
  const events = sim.takeEvents();
  handleAppEvents(events);
  audio.handleEvents(events, simState);
  audio.update(simState, dt);
  scene.render(dt, simState);
  updateUI(simState, dt, now / 1000);
}

function init() {
  RegimeI18n.setLang(store.lang === 'fr' ? 'fr' : 'en');
  audio.setVolume(typeof store.volume === 'number' ? clamp(store.volume, 0, 1) : 0.75);
  audio.setMuted(Boolean(store.muted));
  el.volume.value = String(Math.round(audio.volume * 100));
  updateMuteButton();
  updateLangButton();

  buildTabs();
  bindEvents();
  selectEngine(engine.id, false);

  if (store.helpSeen !== true) {
    store.helpSeen = true;
    saveStore();
  }

  const onResize = () => {
    scene.resize();
  };

  if (typeof ResizeObserver === 'function') {
    const sceneObserver = new ResizeObserver(() => scene.resize());
    sceneObserver.observe(el.sceneCanvas);
  }
  window.addEventListener('resize', onResize);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(onResize).catch(() => {});
  }

  scene.resize();
  window.requestAnimationFrame(frame);

  window.__regime = {
    sim,
    audio,
    scene,
    app: {
      selectEngine,
      pressStarter,
      toggleIgnition,
      resetSim,
      toggleMute,
      openHelp,
      closeHelp,
      setLanguage
    },
    get engine() {
      return engine;
    },
    get peaks() {
      return peaks;
    },
    get lang() {
      return RegimeI18n.getLang();
    }
  };
}

init();
})(window);
