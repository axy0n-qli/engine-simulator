(function (global) {
  const STRINGS = {
    en: {
      metaTitle: 'Engine Simulator',
      metaDesc: 'Engine Simulator: fire up the Peugeot 106 Rallye, Audi Sport Quattro S1 E2, Mazda 787B, Ferrari F2004 and Peugeot 208 T16 Pikes Peak, with sound synchronised to engine rpm.',
      brandSub: 'Engine simulator',
      tabAria: 'Engine selection',
      muteLabel: 'Mute sound',
      muteTitle: 'Mute sound (M)',
      unmuteLabel: 'Unmute sound',
      unmuteTitle: 'Unmute sound (M)',
      volumeTitle: 'Volume',
      volumeSr: 'Engine volume',
      helpBtnAria: 'Help and controls',
      helpBtnTitle: 'Help (H)',
      tachoPanelAria: 'Rev counter and engine controls',
      tachoAria: 'Rev counter',
      rpmUnit: 'rpm',
      dialUnit: 'rpm × 1000',
      gearBlockLabel: 'Gear',
      startLabel: 'Start engine',
      startHintDefault: 'Press E or click',
      resetTitle: 'Reset the simulation (R)',
      resetAria: 'Reset the simulation',
      scenePanelAria: 'Driving scene',
      chronoBest: 'Best —',
      chronoBestValue: 'Best {time}',
      chipSlip: 'Wheelspin',
      chipLimiter: 'Limiter',
      chipTurbo: 'Turbo',
      chipShift: 'Shift',
      chipClutch: 'Clutch',
      keyThrottle: 'throttle',
      keyBrake: 'brake',
      keyGears: 'gears',
      keyEngine: 'engine',
      telePanelAria: 'Telemetry',
      teleTitle: 'Telemetry',
      teleMeta: 'Live',
      teleMetaValue: 'Live · {n} gears',
      metricTorque: 'Torque',
      metricPower: 'Power',
      metricPowerUnit: 'hp',
      metricBoostTurbo: 'Turbo boost',
      metricIntake: 'Intake',
      metricCoolant: 'Coolant',
      dockAria: 'Driving controls',
      pedalsTitle: 'Pedals',
      pedalsMeta: 'Keyboard · Touch',
      brakeName: 'Brake',
      brakeAria: 'Brake: hold S or the down arrow',
      throttleName: 'Throttle',
      throttleAria: 'Throttle: hold Z, W or the up arrow',
      gearsTitle: 'Gearbox',
      transManual: 'Gearbox: manual',
      transAuto: 'Gearbox: auto',
      clutchManual: 'Clutch: manual',
      clutchAuto: 'Clutch: auto',
      clutchName: 'Clutch',
      needClutch: 'Press the clutch first',
      stalled: 'Stalled · press Start',
      gearsMeta: '{n} gears · {drive} · {clutch}',
      driveFwd: 'FWD',
      driveAwd: 'AWD',
      driveRwd: 'RWD',
      clutchMetaAuto: 'auto clutch',
      clutchPalette: 'paddle shift',
      shiftDownAria: 'Shift down (Q or left arrow)',
      shiftUpAria: 'Shift up (D or right arrow)',
      gearCaption: 'Engaged gear',
      gearNeutral: 'Neutral',
      specsTitle: 'Spec sheet',
      helpClose: 'Close help',
      helpEyebrow: 'How it works',
      helpTitle: 'Take the wheel',
      helpLead: 'Five legendary engines, one goal: make them sing. The sound is built from real recordings cut into loops by rpm, locked to the rev counter in real time, phase-aligned, with intake, exhaust and turbo effects.',
      helpKeyboard: 'Keyboard',
      keyThrottleAct: 'Throttle',
      keyBrakeAct: 'Brake',
      keyShiftDown: 'Shift down',
      keyShiftUp: 'Shift up',
      keyNeutral: 'Neutral',
      keyEngineAct: 'Start or stop the engine',
      keyReset: 'Reset the simulation',
      keyMute: 'Mute or unmute the sound',
      keyEngines: 'Switch engine',
      keyLanguage: 'Switch language',
      keyHelp: 'Show this help',
      helpWheel: 'Behind the wheel',
      helpPedalsStrong: 'Pedals',
      helpPedalsText: 'Hold with a finger or the mouse, or use the keyboard.',
      helpClutchStrong: 'Automatic clutch',
      helpClutchText: 'Shift gears freely: launches and clutch slip are handled for you. The Ferrari and the 208 T16 use paddle-shift sequential gearboxes that swap ratios in an instant.',
      helpLimiterStrong: 'Limiter',
      helpLimiterText: 'The engine cuts ignition at its maximum rpm. A downshift that would over-rev it is refused.',
      helpChronoStrong: '0–100 km/h timer',
      helpChronoText: 'It starts by itself on a standing start with the throttle floored, and keeps your best time.',
      helpPopsStrong: 'Exhaust theatre',
      helpPopsText: 'Lift off at high rpm to hear the pops. On the Audi and the 208 T16, snap the throttle shut to trigger the turbo blow-off valve.',
      helpTopStrong: 'Ferrari F2004',
      helpTopText: 'A Formula 1 V10 that screams to 18,600 rpm: work through seven gears and watch the shift lights. The Peugeot 208 T16 adds 875 hp of twin-turbo V6 in 875 kg, with a 0–100 km/h sprint in under two seconds.',
      helpSound: 'Headphones or decent speakers recommended: the engine fires up on the first click on “Start engine”, and every input answers back in sound.',
      noscript: 'This simulator needs JavaScript to run.',
      toastSelected: '{name} selected',
      startLoading: 'Loading sound…',
      startLoadingHint: 'Preparing audio layers',
      startStarting: 'Starting…',
      startStartingHint: 'The starter is cranking the engine',
      startRunning: 'Stop engine',
      startRunningHint: 'Press E or click',
      startOff: 'Start engine',
      startOffHint: 'Press E',
      audioError: 'Engine sounds unavailable: the simulation continues in silence.',
      simReset: 'Simulation reset',
      soundOff: 'Sound off',
      soundOn: 'Sound on',
      deny: 'Shift refused: the engine would exceed its maximum rpm',
      chronoNew: 'New 0–100 km/h record: {time}',
      chronoTime: '0–100 km/h: {time}',
      chipShiftValue: 'Shift · {gear}',
      chipBoostValue: 'Turbo · {bar} bar',
      gearToNeutral: 'To neutral',
      gearShifting: 'Shifting to gear {gear}',
      gearNeutralState: 'Neutral',
      gearEngaged: 'Gear {gear} engaged',
      gearClutch: 'Gear {gear} · clutch',
      gearPillNeutral: 'Neutral',
      gearPillGear: 'Gear {gear}',
      langAria: 'Language',
      langTitle: 'Switch to French (L)',
      langToastEn: 'Language: English',
      langToastFr: 'Langue : français'
    },
    fr: {
      metaTitle: 'Engine Simulator',
      metaDesc: 'Engine Simulator : faites rugir la Peugeot 106 Rallye, l’Audi Sport Quattro S1 E2, la Mazda 787B, la Ferrari F2004 et la Peugeot 208 T16 Pikes Peak, avec un son synchronisé au régime moteur.',
      brandSub: 'Simulateur de moteur',
      tabAria: 'Choix du moteur',
      muteLabel: 'Couper le son',
      muteTitle: 'Couper le son (M)',
      unmuteLabel: 'Rétablir le son',
      unmuteTitle: 'Rétablir le son (M)',
      volumeTitle: 'Volume',
      volumeSr: 'Volume du moteur',
      helpBtnAria: 'Aide et commandes',
      helpBtnTitle: 'Aide (H)',
      tachoPanelAria: 'Compte-tours et commandes moteur',
      tachoAria: 'Compte-tours',
      rpmUnit: 'tr/min',
      dialUnit: 'tr/min × 1000',
      gearBlockLabel: 'Rapport',
      startLabel: 'Démarrer le moteur',
      startHintDefault: 'Touche E ou clic',
      resetTitle: 'Réinitialiser la simulation (R)',
      resetAria: 'Réinitialiser la simulation',
      scenePanelAria: 'Scène de conduite',
      chronoBest: 'Record —',
      chronoBestValue: 'Record {time}',
      chipSlip: 'Patinage',
      chipLimiter: 'Rupteur',
      chipTurbo: 'Turbo',
      chipShift: 'Passage',
      chipClutch: 'Embrayage',
      keyThrottle: 'accélérer',
      keyBrake: 'freiner',
      keyGears: 'vitesses',
      keyEngine: 'moteur',
      telePanelAria: 'Télémétrie',
      teleTitle: 'Télémétrie',
      teleMeta: 'Instantané',
      teleMetaValue: 'Instantané · {n} rapports',
      metricTorque: 'Couple',
      metricPower: 'Puissance',
      metricPowerUnit: 'ch',
      metricBoostTurbo: 'Surpression',
      metricIntake: 'Admission',
      metricCoolant: 'Temp. eau',
      dockAria: 'Commandes de conduite',
      pedalsTitle: 'Pédalier',
      pedalsMeta: 'Clavier · Tactile',
      brakeName: 'Frein',
      brakeAria: 'Frein : maintenir S ou la flèche du bas',
      throttleName: 'Accélérateur',
      throttleAria: 'Accélérateur : maintenir Z, W ou la flèche du haut',
      gearsTitle: 'Boîte de vitesses',
      transManual: 'Boîte : manuelle',
      transAuto: 'Boîte : auto',
      clutchManual: 'Embrayage : manuel',
      clutchAuto: 'Embrayage : auto',
      clutchName: 'Embrayage',
      needClutch: 'Débrayez d’abord',
      stalled: 'Calé · appuyez sur Démarrer',
      gearsMeta: '{n} rapports · {drive} · {clutch}',
      driveFwd: 'traction',
      driveAwd: 'intégrale',
      driveRwd: 'propulsion',
      clutchMetaAuto: 'embrayage auto',
      clutchPalette: 'palette',
      shiftDownAria: 'Rétrograder (Q ou flèche gauche)',
      shiftUpAria: 'Monter un rapport (D ou flèche droite)',
      gearCaption: 'Rapport engagé',
      gearNeutral: 'Point mort',
      specsTitle: 'Fiche technique',
      helpClose: 'Fermer l’aide',
      helpEyebrow: 'Mode d’emploi',
      helpTitle: 'Prenez le volant',
      helpLead: 'Cinq mécaniques légendaires, un seul objectif : les faire chanter. Le son est bâti à partir d’enregistrements réels découpés en boucles par régime, recalés en temps réel sur le compte-tours, synchronisés en phase, avec des effets d’admission, d’échappement et de turbo.',
      helpKeyboard: 'Clavier',
      keyThrottleAct: 'Accélérer',
      keyBrakeAct: 'Freiner',
      keyShiftDown: 'Rétrograder',
      keyShiftUp: 'Monter un rapport',
      keyNeutral: 'Point mort',
      keyEngineAct: 'Démarrer ou couper le moteur',
      keyReset: 'Réinitialiser la simulation',
      keyMute: 'Couper ou rétablir le son',
      keyEngines: 'Changer de moteur',
      keyLanguage: 'Changer de langue',
      keyHelp: 'Afficher cette aide',
      helpWheel: 'Au volant',
      helpPedalsStrong: 'Pédales',
      helpPedalsText: 'Maintenez appuyé au doigt ou à la souris, ou utilisez le clavier.',
      helpClutchStrong: 'Embrayage automatique',
      helpClutchText: 'Passez les rapports librement : le démarrage et le patinage sont gérés pour vous. Sur la Ferrari et la 208 T16, la boîte séquentielle à palette passe les rapports en un éclair.',
      helpLimiterStrong: 'Rupteur',
      helpLimiterText: 'Le moteur coupe l’allumage à son régime maximal. Un rétrogradage trop précoce est refusé.',
      helpChronoStrong: 'Chrono 0–100 km/h',
      helpChronoText: 'Il se lance tout seul dès un départ arrêté, pédale au plancher, et retient votre meilleur temps.',
      helpPopsStrong: 'Retours d’échappement',
      helpPopsText: 'Relâchez les gaz en haut de compte-tours pour entendre les pops. Sur l’Audi et la 208 T16, lâchez d’un coup pour déclencher la soupape de décharge du turbo.',
      helpTopStrong: 'Ferrari F2004',
      helpTopText: 'Un V10 de Formule 1 qui hurle jusqu’à 18 600 tr/min : montez les sept rapports au bon moment et fiez-vous aux diodes du volant. La Peugeot 208 T16 ajoute 875 ch de V6 bi-turbo dans 875 kg, avec un 0–100 km/h expédié en moins de deux secondes.',
      helpSound: 'Casque ou bonnes enceintes conseillés : le moteur démarre au premier clic sur « Démarrer le moteur », puis chaque geste trouve sa réponse dans le son.',
      noscript: 'Ce simulateur a besoin de JavaScript pour fonctionner.',
      toastSelected: '{name} sélectionné',
      startLoading: 'Chargement du son…',
      startLoadingHint: 'Préparation des couches audio',
      startStarting: 'Démarrage…',
      startStartingHint: 'Le démarreur entraîne le moteur',
      startRunning: 'Couper le moteur',
      startRunningHint: 'Touche E ou clic',
      startOff: 'Démarrer le moteur',
      startOffHint: 'Touche E',
      audioError: 'Sons du moteur indisponibles : la simulation continue en silence.',
      simReset: 'Simulation réinitialisée',
      soundOff: 'Son coupé',
      soundOn: 'Son rétabli',
      deny: 'Rapport refusé : le moteur dépasserait son régime maximal',
      chronoNew: 'Nouveau record 0–100 km/h : {time}',
      chronoTime: '0–100 km/h : {time}',
      chipShiftValue: 'Passage · {gear}',
      chipBoostValue: 'Turbo · {bar} bar',
      gearToNeutral: 'Vers le point mort',
      gearShifting: 'Passage du rapport {gear}',
      gearNeutralState: 'Point mort',
      gearEngaged: 'Rapport {gear} engagé',
      gearClutch: 'Rapport {gear} · embrayage',
      gearPillNeutral: 'Point mort',
      gearPillGear: 'Rapport {gear}',
      langAria: 'Langue',
      langTitle: 'Switch to English (L)',
      langToastEn: 'Language: English',
      langToastFr: 'Langue : français'
    }
  };

  let lang = 'en';

  function t(key, vars) {
    const dict = STRINGS[lang] || STRINGS.en;
    let text = dict[key];
    if (text === undefined) text = STRINGS.en[key];
    if (text === undefined) return key;
    if (vars) {
      Object.keys(vars).forEach(name => {
        text = text.split(`{${name}}`).join(String(vars[name]));
      });
    }
    return text;
  }

  function L(value) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if (value[lang] !== undefined) return value[lang];
      if (value.en !== undefined) return value.en;
    }
    return value;
  }

  function applyStatic() {
    const dict = STRINGS[lang] || STRINGS.en;
    document.querySelectorAll('[data-i18n]').forEach(node => {
      const key = node.getAttribute('data-i18n');
      if (dict[key] !== undefined) node.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(node => {
      const key = node.getAttribute('data-i18n-aria');
      if (dict[key] !== undefined) node.setAttribute('aria-label', dict[key]);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(node => {
      const key = node.getAttribute('data-i18n-title');
      if (dict[key] !== undefined) node.title = dict[key];
    });
    document.documentElement.lang = lang;
    document.title = dict.metaTitle;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', dict.metaDesc);
  }

  function setLang(next) {
    lang = next === 'fr' ? 'fr' : 'en';
    applyStatic();
    return lang;
  }

  function getLang() {
    return lang;
  }

  global.RegimeI18n = { t, L, setLang, getLang, applyStatic, STRINGS };
})(window);
