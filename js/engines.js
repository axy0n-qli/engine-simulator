(function (global) {
  const ENGINES = [
    {
      id: 'peugeot',
      order: '01',
      tabName: '106 Rallye',
      tabSub: { en: '4-cyl · 103 hp', fr: '4 cyl. · 103 ch' },
      name: 'Peugeot 106 Rallye',
      tagline: {
        en: 'Light, loud and feisty: the little French hatchback forgives nothing.',
        fr: 'Légère, bruyante, hargneuse : la petite française ne pardonne rien.'
      },
      accent: '#ff4d3d',
      accent2: '#ffc857',
      scene: {
        place: { en: 'Provence coast road', fr: 'Corniche de Provence' },
        moment: { en: 'Summer dusk', fr: 'Crépuscule d’été' },
        theme: 'sunset'
      },
      stats: {
        en: [
          ['Engine', '4-cyl inline · 8V'],
          ['Displacement', '1,587 cc'],
          ['Power', '103 hp @ 7,000 rpm'],
          ['Torque', '108 Nm @ 4,500 rpm'],
          ['Weight', '850 kg'],
          ['Drivetrain', 'FWD · 5-speed manual'],
          ['Rev limit', '7,200 rpm'],
          ['0–100 km/h', '8.8 s']
        ],
        fr: [
          ['Moteur', '4 cyl. en ligne · 8S'],
          ['Cylindrée', '1 587 cm³'],
          ['Puissance', '103 ch à 7 000 tr/min'],
          ['Couple', '108 Nm à 4 500 tr/min'],
          ['Poids', '850 kg'],
          ['Transmission', 'Traction · boîte 5'],
          ['Rupteur', '7 200 tr/min'],
          ['0–100 km/h', '8,8 s']
        ]
      },
      physics: {
        idleRpm: 1050,
        redline: 7200,
        gaugeMax: 8000,
        limiterDrop: 240,
        limiterBounce: 0.055,
        limiterRetard: 0.1,
        shiftTime: 0.26,
        manual: true,
        launchRpm: 4300,
        launchRiseTau: 0.16,
        launchFallTau: 0.24,
        revUpTau: 0.085,
        revDownTau: 0.29,
        gears: [3.46, 2.06, 1.43, 1.13, 0.91],
        finalDrive: 4.06,
        wheelRadius: 0.287,
        mass: 850,
        drive: 'fwd',
        driveShare: 0.62,
        grip: 1.08,
        downforce: 0.02,
        brakeMu: 0.95,
        CdA: 0.72,
        Crr: 0.014,
        efficiency: 0.88,
        frictionBase: 9,
        frictionRpm: 3.1,
        torque: [
          [800, 76],
          [1500, 88],
          [2000, 94],
          [2500, 99],
          [3000, 102.5],
          [3500, 105],
          [4000, 107],
          [4500, 108],
          [5000, 107.8],
          [5500, 107.3],
          [6000, 107],
          [6500, 106.7],
          [7000, 105.38],
          [7200, 100],
          [7400, 90]
        ],
        turbo: null
      },
      audio: {
        layers: [
          { file: 'peugeot-idle2.wav', cycles: 7, rpm: 1050 },
          { file: 'peugeot-idle.wav', cycles: 7, rpm: 1732 },
          { file: 'peugeot-low.wav', cycles: 19, rpm: 2300 },
          { file: 'peugeot-lowmid.wav', cycles: 19, rpm: 2976 },
          { file: 'peugeot-mid.wav', cycles: 63, rpm: 3600 },
          { file: 'peugeot-midhigh.wav', cycles: 49, rpm: 4300 },
          { file: 'peugeot-high.wav', cycles: 63, rpm: 5000 },
          { file: 'peugeot-veryhigh.wav', cycles: 81, rpm: 5660 },
          { file: 'peugeot-top.wav', cycles: 44, rpm: 6470 },
          { file: 'peugeot-redline.wav', cycles: 119, rpm: 7000 }
        ],
        firingOrder: 2,
        intake: { factor: 6.6, q: 1.1, gain: 0.24, min: 170, max: 5200, air: 0.42 },
        layerTone: { highpass: 45, lowpass: 12500, shelfHz: 180, shelfDb: 2.5, airHz: 1200, airDb: 11 },
        trim: 0.9,
        drive: { amount: 0.62 },
        exhaust: {
          hp: 165,
          peaks: [
            { freq: 620, q: 1.4, gain: 5 },
            { freq: 1650, q: 1.8, gain: 4 },
            { freq: 3100, q: 1.2, gain: 3 }
          ]
        },
        resonances: [
          { freq: 185, q: 1.1, gain: 3.4 },
          { freq: 520, q: 1.5, gain: 4.2 },
          { freq: 1250, q: 1.7, gain: 3.2 },
          { freq: 2850, q: 1.2, gain: 2.2 }
        ],
        room: { mix: 0.11, decay: 0.26, tone: 4200 },
        tipIn: 0.4,
        pops: { rate: 11, level: 0.85, minRpm: 3000, flavor: 'rasp' },
        turbo: null,
        whine: 0.016,
        starter: { pitch: 165, crankRate: 8.6, whine: 540, duration: 0.92, crank: 0.9, limit: 14, coldSeconds: 12, coldFailure: 'seized' }
      }
    },
    {
      id: 'audi',
      order: '02',
      tabName: 'Quattro S1',
      tabSub: { en: '5-cyl turbo · 480 hp', fr: '5 cyl. turbo · 480 ch' },
      name: 'Audi Sport Quattro S1 E2',
      tagline: {
        en: 'Five cylinders, a huge turbo and a soundtrack that defined a generation.',
        fr: 'Cinq cylindres, un turbo énorme et une bande-son qui a marqué toute une génération.'
      },
      accent: '#ffb02e',
      accent2: '#ff5340',
      scene: {
        place: { en: 'Alpine special stage', fr: 'Spéciale alpine' },
        moment: { en: 'Winter dawn', fr: 'Aube d’hiver' },
        theme: 'alpine'
      },
      stats: {
        en: [
          ['Engine', '5-cyl inline · 20V turbo'],
          ['Displacement', '2,110 cc'],
          ['Power', '480 hp @ 7,900 rpm'],
          ['Torque', '590 Nm @ 4,500 rpm'],
          ['Weight', '1,090 kg'],
          ['Drivetrain', 'AWD · 5-speed manual'],
          ['Rev limit', '8,200 rpm'],
          ['0–100 km/h', '3.0 s']
        ],
        fr: [
          ['Moteur', '5 cyl. en ligne · 20S turbo'],
          ['Cylindrée', '2 110 cm³'],
          ['Puissance', '480 ch à 7 900 tr/min'],
          ['Couple', '590 Nm à 4 500 tr/min'],
          ['Poids', '1 090 kg'],
          ['Transmission', 'Intégrale · boîte 5'],
          ['Rupteur', '8 200 tr/min'],
          ['0–100 km/h', '3,0 s']
        ]
      },
      physics: {
        idleRpm: 880,
        redline: 8200,
        gaugeMax: 9000,
        limiterDrop: 260,
        limiterBounce: 0.05,
        limiterRetard: 0.11,
        shiftTime: 0.24,
        manual: true,
        launchRpm: 5200,
        launchRiseTau: 0.14,
        launchFallTau: 0.22,
        revUpTau: 0.07,
        revDownTau: 0.26,
        gears: [3.5, 2.25, 1.6, 1.25, 0.82],
        finalDrive: 4.11,
        wheelRadius: 0.31,
        mass: 1090,
        drive: 'awd',
        driveShare: 1.0,
        grip: 1.12,
        downforce: 0.26,
        brakeMu: 1.02,
        CdA: 0.82,
        Crr: 0.013,
        efficiency: 0.91,
        frictionBase: 12,
        frictionRpm: 3.4,
        torque: [
          [900, 170],
          [1500, 205],
          [2000, 250],
          [2500, 350],
          [3000, 460],
          [3500, 530],
          [4000, 572],
          [4500, 590],
          [5000, 587],
          [5500, 576],
          [6000, 550],
          [6500, 518],
          [7000, 484],
          [7500, 449],
          [7900, 435.16],
          [8000, 427],
          [8200, 402]
        ],
        turbo: { naFactor: 0.62, spoolTau: 0.38, blowTau: 0.16, fullRpm: 2500, spanRpm: 2600, maxBar: 1.5 }
      },
      audio: {
        layers: [
          { file: 'audi-idle.wav', cycles: 2, rpm: 830 },
          { file: 'audi-low.wav', cycles: 6, rpm: 1385 },
          { file: 'audi-lowmid.wav', cycles: 8, rpm: 2440, gain: 1.28 },
          { file: 'audi-midlow.wav', cycles: 18, rpm: 3190 },
          { file: 'audi-mid.wav', cycles: 78, rpm: 4230 },
          { file: 'audi-midhigh.wav', cycles: 51, rpm: 4430 },
          { file: 'audi-high.wav', cycles: 57, rpm: 4760 },
          { file: 'audi-high2.wav', cycles: 57, rpm: 5511 },
          { file: 'audi-r6300.wav', cycles: 30, rpm: 6295 },
          { file: 'audi-veryhigh.wav', cycles: 30, rpm: 6982 },
          { file: 'audi-top.wav', cycles: 30, rpm: 7890 }
        ],
        firingOrder: 2.5,
        intake: { factor: 5.6, q: 1.15, gain: 0.24, min: 150, max: 4800, air: 0.46 },
        layerTone: { highpass: 42, lowpass: 12500, shelfHz: 160, shelfDb: 3, airHz: 1100, airDb: 12 },
        trim: 1.0,
        drive: { amount: 0.75 },
        exhaust: {
          hp: 150,
          peaks: [
            { freq: 520, q: 1.3, gain: 5 },
            { freq: 1300, q: 1.9, gain: 4.5 },
            { freq: 2650, q: 1.4, gain: 3.5 }
          ]
        },
        resonances: [
          { freq: 105, q: 1.0, gain: 4.2 },
          { freq: 305, q: 1.4, gain: 4.6 },
          { freq: 870, q: 1.8, gain: 3.6 },
          { freq: 1950, q: 1.2, gain: 2.2 }
        ],
        room: { mix: 0.13, decay: 0.32, tone: 3600 },
        tipIn: 0.5,
        pops: { rate: 14, level: 1, minRpm: 3200, flavor: 'bang' },
        turbo: { bov: 0.6, level: 0.32 },
        whine: 0.02,
        starter: { pitch: 140, crankRate: 8.2, whine: 610, duration: 0.96, crank: 1.2, limit: 12, coldSeconds: 9, coldFailure: 'valves' }
      }
    },
    {
      id: 'mazda',
      order: '03',
      tabName: '787B',
      tabSub: { en: '4 rotors · 700 hp', fr: '4 rotors · 700 ch' },
      name: 'Mazda 787B',
      tagline: {
        en: 'Four rotors, a pure mechanical scream all the way to 10,500 rpm.',
        fr: 'Quatre rotors, un cri mécanique pur jusqu’à 10 500 tr/min.'
      },
      accent: '#3fe08a',
      accent2: '#ff7a2f',
      scene: {
        place: { en: 'Night countryside', fr: 'Campagne nocturne' },
        moment: { en: 'Starry night', fr: 'Nuit étoilée' },
        theme: 'night'
      },
      stats: {
        en: [
          ['Engine', '4-rotor · 13J · NA'],
          ['Displacement', '2,616 cc'],
          ['Power', '700 hp @ 9,500 rpm'],
          ['Torque', '608 Nm @ 6,500 rpm'],
          ['Weight', '830 kg'],
          ['Drivetrain', 'RWD · 5-speed manual'],
          ['Rev limit', '10,500 rpm'],
          ['0–100 km/h', '2.9 s']
        ],
        fr: [
          ['Moteur', '4 rotors · 13J · atmo'],
          ['Cylindrée', '2 616 cm³'],
          ['Puissance', '700 ch à 9 500 tr/min'],
          ['Couple', '608 Nm à 6 500 tr/min'],
          ['Poids', '830 kg'],
          ['Transmission', 'Propulsion · boîte 5'],
          ['Rupteur', '10 500 tr/min'],
          ['0–100 km/h', '2,9 s']
        ]
      },
      physics: {
        idleRpm: 1900,
        redline: 10500,
        gaugeMax: 11000,
        limiterDrop: 200,
        limiterBounce: 0.045,
        limiterRetard: 0.13,
        shiftTime: 0.22,
        manual: true,
        launchRpm: 6000,
        launchRiseTau: 0.1,
        launchFallTau: 0.2,
        revUpTau: 0.05,
        revDownTau: 0.22,
        gears: [3.2, 2.35, 1.75, 1.32, 1.0],
        finalDrive: 3.9,
        wheelRadius: 0.335,
        mass: 830,
        drive: 'rwd',
        driveShare: 0.64,
        grip: 1.65,
        downforce: 0.9,
        brakeMu: 1.12,
        CdA: 0.7,
        Crr: 0.012,
        efficiency: 0.9,
        frictionBase: 14,
        frictionRpm: 3.2,
        torque: [
          [1500, 240],
          [2000, 320],
          [3000, 420],
          [4000, 500],
          [5000, 550],
          [6000, 595],
          [6500, 608],
          [7000, 604],
          [7500, 596],
          [8000, 584],
          [8500, 569],
          [9000, 550],
          [9500, 527.72],
          [10000, 493],
          [10500, 445]
        ],
        turbo: null
      },
      audio: {
        layers: [
          { file: 'mazda-idle.wav', cycles: 14, rpm: 2030 },
          { file: 'mazda-low.wav', cycles: 20, rpm: 2880 },
          { file: 'mazda-lowmid.wav', cycles: 30, rpm: 3920 },
          { file: 'mazda-mid.wav', cycles: 30, rpm: 4340 },
          { file: 'mazda-midhigh.wav', cycles: 16, rpm: 4870 },
          { file: 'mazda-high2.wav', cycles: 33, rpm: 5430 },
          { file: 'mazda-high.wav', cycles: 41, rpm: 6060, gain: 0.9 },
          { file: 'mazda-mid2.wav', cycles: 77, rpm: 6800 },
          { file: 'mazda-top.wav', cycles: 143, rpm: 7600 },
          { file: 'mazda-top2.wav', cycles: 54, rpm: 8372 },
          { file: 'mazda-top3.wav', cycles: 54, rpm: 9229 },
          { file: 'mazda-redline.wav', cycles: 54, rpm: 10141 }
        ],
        firingOrder: 4,
        intake: { factor: 4.2, q: 1.3, gain: 0.26, min: 240, max: 7200, air: 0.42 },
        layerTone: { highpass: 55, lowpass: 13500, shelfHz: 220, shelfDb: 1.5, airHz: 1500, airDb: 7 },
        trim: 1.12,
        drive: { amount: 0.56 },
        exhaust: {
          hp: 190,
          peaks: [
            { freq: 780, q: 1.4, gain: 4 },
            { freq: 2100, q: 2.0, gain: 4.5 },
            { freq: 4100, q: 1.3, gain: 3 }
          ]
        },
        resonances: [
          { freq: 240, q: 1.3, gain: 3.2 },
          { freq: 740, q: 1.8, gain: 4.6 },
          { freq: 1850, q: 2.0, gain: 4.0 },
          { freq: 3400, q: 1.4, gain: 2.8 }
        ],
        room: { mix: 0.12, decay: 0.3, tone: 5000 },
        tipIn: 0.35,
        pops: { rate: 9, level: 0.7, minRpm: 5600, flavor: 'crackle' },
        turbo: null,
        whine: 0.03,
        starter: { pitch: 220, crankRate: 11, whine: 760, duration: 0.72, crank: 2.0, limit: 10, coldSeconds: 7, coldFailure: 'seized' }
      }
    },
    {
      id: 'ferrari',
      order: '04',
      tabName: 'F2004',
      tabSub: { en: 'V10 · 865 hp', fr: 'V10 · 865 ch' },
      name: 'Ferrari F2004',
      tagline: {
        en: 'A 3.0-litre V10 that screams to 18,600 rpm: Schumacher’s Formula 1 car, raw and unfiltered.',
        fr: 'Un V10 de 3,0 litres qui hurle jusqu’à 18 600 tr/min : la Formule 1 de Schumacher, brute et sans filtre.'
      },
      accent: '#ff2e2e',
      accent2: '#ffd400',
      scene: {
        place: { en: 'Tuscan hills', fr: 'Collines toscanes' },
        moment: { en: 'Midsummer sun', fr: 'Plein soleil d’été' },
        theme: 'tuscan'
      },
      stats: {
        en: [
          ['Engine', 'V10 90° · 40 valves'],
          ['Displacement', '2,997 cc'],
          ['Power', '865 hp @ 18,300 rpm'],
          ['Torque', '360 Nm @ 15,000 rpm'],
          ['Weight', '605 kg'],
          ['Drivetrain', 'RWD · 7-speed paddle shift'],
          ['Rev limit', '18,600 rpm'],
          ['0–100 km/h', '2.4 s']
        ],
        fr: [
          ['Moteur', 'V10 90° · 40 soupapes'],
          ['Cylindrée', '2 997 cm³'],
          ['Puissance', '865 ch à 18 300 tr/min'],
          ['Couple', '360 Nm à 15 000 tr/min'],
          ['Poids', '605 kg'],
          ['Transmission', 'Propulsion · boîte 7 à palette'],
          ['Rupteur', '18 600 tr/min'],
          ['0–100 km/h', '2,4 s']
        ]
      },
      physics: {
        idleRpm: 4000,
        redline: 18600,
        gaugeMax: 20000,
        limiterDrop: 520,
        limiterBounce: 0.038,
        limiterRetard: 0.1,
        shiftTime: 0.045,
        launchRpm: 11500,
        launchRiseTau: 0.05,
        launchFallTau: 0.12,
        revUpTau: 0.034,
        revDownTau: 0.15,
        gears: [2.85, 2.3, 1.92, 1.64, 1.43, 1.27, 1.13],
        finalDrive: 5.75,
        wheelRadius: 0.33,
        mass: 605,
        drive: 'rwd',
        driveShare: 0.65,
        grip: 1.9,
        downforce: 1.7,
        brakeMu: 1.25,
        CdA: 0.88,
        Crr: 0.012,
        efficiency: 0.9,
        frictionBase: 10,
        frictionRpm: 2.2,
        gearbox: 'palette',
        torque: [
          [3500, 225],
          [4000, 240],
          [5000, 268],
          [6000, 290],
          [7000, 305],
          [8000, 316],
          [9000, 325],
          [10000, 332],
          [11000, 338],
          [12000, 344],
          [13000, 350],
          [14000, 355],
          [15000, 360],
          [16000, 358],
          [17000, 352],
          [17800, 346],
          [18300, 338.6],
          [18600, 330],
          [18800, 320]
        ],
        turbo: null
      },
      audio: {
        layers: [
          { file: 'ferrari-4000.wav', cycles: 34, rpm: 4000, gain: 0.9 },
          { file: 'ferrari-5500.wav', cycles: 34, rpm: 5500, gain: 0.94 },
          { file: 'ferrari-7300.wav', cycles: 34, rpm: 7300, gain: 0.97 },
          { file: 'ferrari-9600.wav', cycles: 34, rpm: 9600 },
          { file: 'ferrari-11000.wav', cycles: 43, rpm: 11000 },
          { file: 'ferrari-12600.wav', cycles: 43, rpm: 12600 },
          { file: 'ferrari-13600.wav', cycles: 60, rpm: 13600 },
          { file: 'ferrari-14800.wav', cycles: 36, rpm: 14800 },
          { file: 'ferrari-15650.wav', cycles: 106, rpm: 15650 },
          { file: 'ferrari-16580.wav', cycles: 91, rpm: 16580 },
          { file: 'ferrari-16760.wav', cycles: 106, rpm: 16760 },
          { file: 'ferrari-16960.wav', cycles: 113, rpm: 16960 },
          { file: 'ferrari-17150.wav', cycles: 222, rpm: 17150 },
          { file: 'ferrari-17450.wav', cycles: 196, rpm: 17450 },
          { file: 'ferrari-17620.wav', cycles: 212, rpm: 17620 },
          { file: 'ferrari-17800.wav', cycles: 215, rpm: 17800 },
          { file: 'ferrari-18000.wav', cycles: 210, rpm: 18000 },
          { file: 'ferrari-18140.wav', cycles: 100, rpm: 18140 },
          { file: 'ferrari-18250.wav', cycles: 129, rpm: 18250 },
          { file: 'ferrari-18420.wav', cycles: 71, rpm: 18420 },
          { file: 'ferrari-18600.wav', cycles: 62, rpm: 18600 }
        ],
        firingOrder: 2.5,
        intake: { factor: 5.5, q: 1.2, gain: 0.26, min: 450, max: 7800, air: 0.5 },
        layerTone: { highpass: 62, lowpass: 13500, shelfHz: 190, shelfDb: 2, airHz: 1800, airDb: 10 },
        trim: 0.95,
        drive: { amount: 0.66 },
        exhaust: {
          hp: 210,
          peaks: [
            { freq: 860, q: 1.5, gain: 4.5 },
            { freq: 2300, q: 1.9, gain: 4 },
            { freq: 4200, q: 1.3, gain: 3 }
          ]
        },
        resonances: [
          { freq: 150, q: 1.1, gain: 3.0 },
          { freq: 520, q: 1.5, gain: 4.0 },
          { freq: 1250, q: 1.8, gain: 4.2 },
          { freq: 2650, q: 1.5, gain: 3.2 },
          { freq: 4200, q: 1.3, gain: 2.2 }
        ],
        room: { mix: 0.1, decay: 0.3, tone: 5600 },
        tipIn: 0.32,
        pops: { rate: 10, level: 0.8, minRpm: 9000, flavor: 'rasp' },
        turbo: null,
        whine: 0.022,
        starter: { pitch: 200, crankRate: 12.5, whine: 820, duration: 0.6, crank: 1.5, limit: 8, coldSeconds: 3.5, coldFailure: 'valves' }
      }
    },
    {
      id: 'p208',
      order: '05',
      tabName: '208 T16',
      tabSub: { en: 'V6 bi-turbo · 875 hp', fr: 'V6 bi-turbo · 875 ch' },
      name: 'Peugeot 208 T16 Pikes Peak',
      tagline: {
        en: 'A 3.2-litre twin-turbo V6, 875 hp in an 875 kg rally-bodied rocket built to devour Pikes Peak.',
        fr: 'Un V6 bi-turbo de 3,2 litres, 875 ch dans 875 kg : une fusée de rallye taillée pour dévorer Pikes Peak.'
      },
      accent: '#ff304f',
      accent2: '#f4f6f9',
      scene: {
        place: { en: 'Pikes Peak climb', fr: 'Montée de Pikes Peak' },
        moment: { en: 'High-altitude dawn', fr: 'Aube en altitude' },
        theme: 'summit'
      },
      stats: {
        en: [
          ['Engine', 'V6 60° · 24V bi-turbo'],
          ['Displacement', '3,200 cc'],
          ['Power', '875 hp @ 7,800 rpm'],
          ['Torque', '883 Nm @ 4,500 rpm'],
          ['Weight', '875 kg'],
          ['Drivetrain', 'AWD · 6-speed sequential'],
          ['Rev limit', '7,800 rpm'],
          ['0–100 km/h', '1.8 s']
        ],
        fr: [
          ['Moteur', 'V6 60° · 24S bi-turbo'],
          ['Cylindrée', '3 200 cm³'],
          ['Puissance', '875 ch à 7 800 tr/min'],
          ['Couple', '883 Nm à 4 500 tr/min'],
          ['Poids', '875 kg'],
          ['Transmission', 'Intégrale · boîte 6 séquentielle'],
          ['Rupteur', '7 800 tr/min'],
          ['0–100 km/h', '1,8 s']
        ]
      },
      physics: {
        idleRpm: 1475,
        redline: 7800,
        gaugeMax: 9000,
        limiterDrop: 320,
        limiterBounce: 0.045,
        limiterRetard: 0.11,
        shiftTime: 0.055,
        launchRpm: 5200,
        launchRiseTau: 0.09,
        launchFallTau: 0.18,
        revUpTau: 0.05,
        revDownTau: 0.2,
        gears: [3.15, 2.26, 1.67, 1.385, 1.19, 1.035],
        finalDrive: 3.9,
        wheelRadius: 0.33,
        mass: 875,
        drive: 'awd',
        driveShare: 1.0,
        grip: 1.8,
        downforce: 0.55,
        brakeMu: 1.2,
        CdA: 0.95,
        Crr: 0.014,
        efficiency: 0.87,
        frictionBase: 12,
        frictionRpm: 3.0,
        gearbox: 'palette',
        torque: [
          [1000, 420],
          [1500, 540],
          [2000, 660],
          [2500, 770],
          [3000, 845],
          [3500, 872],
          [4000, 881],
          [4500, 882.6],
          [5000, 878],
          [5500, 870],
          [6000, 860],
          [6500, 846],
          [7000, 828],
          [7500, 815],
          [7600, 812],
          [7700, 808],
          [7800, 803.43],
          [7900, 795]
        ],
        turbo: { naFactor: 0.55, spoolTau: 0.2, blowTau: 0.12, fullRpm: 1800, spanRpm: 2000, maxBar: 1.7 }
      },
      audio: {
        layers: [
          { file: 'p208-idle.wav', cycles: 150, rpm: 1475 },
          { file: 'p208-2150.wav', cycles: 146, rpm: 2150 },
          { file: 'p208-2850.wav', cycles: 149, rpm: 2850 },
          { file: 'p208-3450.wav', cycles: 140, rpm: 3450 },
          { file: 'p208-4000.wav', cycles: 160, rpm: 4000 },
          { file: 'p208-4320.wav', cycles: 145, rpm: 4320 },
          { file: 'p208-4920.wav', cycles: 139, rpm: 4920 },
          { file: 'p208-5170.wav', cycles: 148, rpm: 5170 },
          { file: 'p208-5500.wav', cycles: 145, rpm: 5500 },
          { file: 'p208-5830.wav', cycles: 148, rpm: 5830 },
          { file: 'p208-6050.wav', cycles: 144, rpm: 6050 },
          { file: 'p208-6250.wav', cycles: 138, rpm: 6250 },
          { file: 'p208-6550.wav', cycles: 158, rpm: 6550 },
          { file: 'p208-6950.wav', cycles: 190, rpm: 6950 },
          { file: 'p208-7100.wav', cycles: 196, rpm: 7100 },
          { file: 'p208-7250.wav', cycles: 186, rpm: 7250 },
          { file: 'p208-7450.wav', cycles: 167, rpm: 7450 },
          { file: 'p208-7600.wav', cycles: 182, rpm: 7600 },
          { file: 'p208-7750.wav', cycles: 214, rpm: 7750 },
          { file: 'p208-7850.wav', cycles: 213, rpm: 7850 }
        ],
        firingOrder: 3,
        intake: { factor: 5.2, q: 1.2, gain: 0.25, min: 160, max: 5600, air: 0.52 },
        layerTone: { highpass: 48, lowpass: 13000, shelfHz: 170, shelfDb: 2.5, airHz: 1350, airDb: 10 },
        trim: 0.8,
        drive: { amount: 0.7 },
        exhaust: {
          hp: 160,
          peaks: [
            { freq: 560, q: 1.4, gain: 5 },
            { freq: 1500, q: 1.9, gain: 4.5 },
            { freq: 3100, q: 1.3, gain: 3.2 }
          ]
        },
        resonances: [
          { freq: 95, q: 1.0, gain: 4.0 },
          { freq: 290, q: 1.4, gain: 4.4 },
          { freq: 880, q: 1.8, gain: 3.6 },
          { freq: 2050, q: 1.4, gain: 2.8 },
          { freq: 3300, q: 1.2, gain: 2.0 }
        ],
        room: { mix: 0.12, decay: 0.28, tone: 4200 },
        tipIn: 0.42,
        pops: { rate: 13, level: 0.78, minRpm: 3800, flavor: 'bang' },
        turbo: { bov: 0.6, level: 0.45 },
        shiftBang: true,
        whine: 0.024,
        starter: { pitch: 150, crankRate: 9.2, whine: 620, duration: 0.85, crank: 1.1, limit: 11, coldSeconds: 6, coldFailure: 'valves' }
      }
    }
  ];

  function getEngine(id) {
    return ENGINES.find(engine => engine.id === id) || ENGINES[0];
  }

  function torqueAt(engine, rpm) {
    const curve = engine.physics.torque;
    if (rpm <= curve[0][0]) return curve[0][1];
    const last = curve[curve.length - 1];
    if (rpm >= last[0]) return last[1];
    let lo = 0;
    let hi = curve.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (curve[mid][0] <= rpm) lo = mid;
      else hi = mid;
    }
    const a = curve[lo];
    const b = curve[hi];
    const t = (rpm - a[0]) / (b[0] - a[0]);
    return a[1] + (b[1] - a[1]) * t;
  }

  function powerCh(torque, rpm) {
    return (Math.max(0, torque) * rpm * Math.PI) / 22500;
  }

  function peakStats(engine) {
    let bestPower = { ch: 0, rpm: 0 };
    let bestTorque = { nm: 0, rpm: 0 };
    for (let rpm = 800; rpm <= engine.physics.redline; rpm += 25) {
      const torque = torqueAt(engine, rpm);
      const ch = powerCh(torque, rpm);
      if (ch > bestPower.ch) bestPower = { ch, rpm };
      if (torque > bestTorque.nm) bestTorque = { nm: torque, rpm };
    }
    return { maxPower: bestPower, maxTorque: bestTorque };
  }

  global.ENGINES = ENGINES;
  global.getEngine = getEngine;
  global.torqueAt = torqueAt;
  global.powerCh = powerCh;
  global.peakStats = peakStats;
})(window);
