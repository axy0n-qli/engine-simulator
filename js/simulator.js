(function (global) {
  const { torqueAt } = global;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const smoothstep = (edge0, edge1, x) => {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  class EngineSimulator {
  constructor(engine) {
    this.engine = engine;
    this.setEngine(engine);
  }

  setEngine(engine) {
    this.engine = engine;
    this.p = engine.physics;
    this.reset();
  }

  reset() {
    const p = this.p;
    this.events = [];
    this.engineOn = false;
    this.ignition = false;
    this.starting = false;
    this.starterTime = 0;
    this.crankPhase = 0;
    this.rpm = 0;
    this.speed = 0;
    this.gear = 0;
    this.pendingGear = null;
    this.shiftTimer = 0;
    this.takeUp = 1;
    this.releasedTime = 0;
    this.shiftTotal = 0;
    this.locked = false;
    this.motoring = false;
    this.auto = false;
    this.manualClutch = false;
    this.clutchDown = false;
    this.clutch = 1;
    this.stalled = false;
    this.shiftWait = 0;
    this.limiterCut = false;
    this.limiterActive = false;
    this.limiterTimer = 0;
    this.boost = 0;
    this.wheelspin = false;
    this.slip = 0;
    this.throttle = 0;
    this.brake = 0;
    this.prevThrottle = 0;
    this.bovArmed = false;
    this.torque = 0;
    this.power = 0;
    this.overrun = false;
    this.coolant = 15 + Math.random() * 5;
    this.coldStress = 0;
    this.arcade = false;
    this.coldWarned = false;
    this.engineHealth = 1;
    this.boxHealth = 1;
    this.clutchTemp = 0;
    this.engineBroken = false;
    this.boxBroken = false;
    this.clutchBurnt = false;
    this.clutchHealth = 1;
    this.slipDuration = 0;
    this.clutchDead = false;
    this.overRevving = false;
    this.starterHeld = false;
    this.starterHeat = 0;
    this.starterBurnt = false;
    this.starterWarned = false;
    this.crankProgress = 0;
    this.crankNeed = 1;
    this.overrunTime = 0;
    this.chrono = null;
    this.chronoDone = false;
    this.lastChrono = null;
    this.travel = 0;
    this.idleRpm = p.idleRpm;
  }

  takeEvents() {
    const events = this.events;
    this.events = [];
    return events;
  }

  releaseStarter() {
    this.starterHeld = false;
    if (!this.starting) return;
    this.starting = false;
    this.events.push({ type: 'starteroff' });
  }

  setArcade(on) {
    if (on === this.arcade) return;
    this.arcade = on;
    if (!on) return;
    this.engineHealth = 1;
    this.boxHealth = 1;
    this.clutchHealth = 1;
    this.clutchTemp = 0;
    this.slipDuration = 0;
    this.coldStress = 0;
    this.coldWarned = false;
    this.engineBroken = false;
    this.boxBroken = false;
    this.clutchBurnt = false;
    this.clutchDead = false;
    this.overRevving = false;
    this.starterHeat = 0;
    this.starterBurnt = false;
    this.starterWarned = false;
    if (this.starting) this.crankNeed = 2;
  }

  updateStarter(dt) {
    if (this.arcade) return;
    const limit = this.engine.audio.starter.limit;
    const overrun = this.starterHeld && this.engineOn;
    this.overrunTime = overrun ? this.overrunTime + dt : 0;
    if (this.starting) {
      this.starterHeat += dt;
    } else if (this.overrunTime > 0.4) {
      this.starterHeat += dt * 1.6;
      if (Math.floor(this.overrunTime / 0.24) !== Math.floor((this.overrunTime - dt) / 0.24)) {
        this.events.push({ type: 'startergrind' });
      }
    } else {
      this.starterHeat = Math.max(0, this.starterHeat - dt * (limit / 35));
    }
    if (this.starterHeat < limit * 0.5) this.starterWarned = false;
    if (!this.starterBurnt && !this.starterWarned && this.starterHeat >= limit * 0.7) {
      this.starterWarned = true;
      this.events.push({ type: 'starterhot' });
    }
    if (!this.starterBurnt && this.starterHeat >= limit) {
      this.starterBurnt = true;
      this.starting = false;
      this.starterHeld = false;
      this.events.push({ type: 'starterburnt' });
    }
  }

  startEngine() {
    if (this.engineBroken) {
      this.events.push({ type: 'enginedead' });
      return false;
    }
    if (this.starting) return false;
    if (this.starterBurnt) {
      this.events.push({ type: 'starterdead' });
      return false;
    }
    if (this.engineOn) {
      this.starterHeld = true;
      this.events.push({ type: 'startergrind' });
      return false;
    }
    if (this.manualClutch && this.gear > 0 && !this.clutchDown && !this.motoring) {
      this.events.push({ type: 'needclutch' });
      return false;
    }
    if (this.motoring) return false;
    this.stalled = false;
    this.starting = true;
    this.starterHeld = true;
    this.crankProgress = 0;
    const cold = 1 + clamp((75 - this.coolant) / 55, 0, 1) * 1.6;
    this.crankNeed = this.arcade ? 2 : this.engine.audio.starter.crank * cold * (0.85 + Math.random() * 0.3);
    this.starterTime = 0;
    this.crankPhase = 0.999;
    this.limiterCut = false;
    this.limiterActive = false;
    this.locked = false;
    this.events.push({ type: 'starter' });
    return true;
  }

  ignite() {
    this.engineOn = true;
    this.motoring = false;
    this.locked = this.gear > 0 && this.shiftTimer <= 0 && !this.clutchDown && this.rpmFromSpeed(this.speed, this.gear) >= this.p.idleRpm * 0.96;
    this.events.push({ type: 'bump' });
  }

  setIgnition(on) {
    if (on && this.engineBroken) {
      this.events.push({ type: 'enginedead' });
      return false;
    }
    if (on === this.ignition) return false;
    this.ignition = on;
    if (!on) {
      if (this.engineOn) {
        this.engineOn = false;
        this.locked = false;
        this.limiterCut = false;
        this.limiterActive = false;
        this.events.push({ type: 'stop' });
      }
      return true;
    }
    if (!this.engineOn && !this.starting && !this.stalled && this.rpm >= 500) this.ignite();
    return true;
  }

  stopEngine() {
    this.ignition = false;
    if (!this.engineOn && !this.starting) return false;
    const wasRunning = this.engineOn;
    this.engineOn = false;
    this.starting = false;
    this.locked = false;
    this.limiterCut = false;
    this.limiterActive = false;
    this.pendingGear = this.shiftTimer > 0 ? this.pendingGear : null;
    if (this.shiftTimer > 0) {
      this.gear = this.pendingGear === null ? this.gear : this.pendingGear;
      this.pendingGear = null;
      this.shiftTimer = 0;
    }
    if (wasRunning) this.events.push({ type: 'stop' });
    return true;
  }

  rpmFromSpeed(speed, gear) {
    const p = this.p;
    if (gear <= 0) return 0;
    const total = p.gears[gear - 1] * p.finalDrive;
    return (speed / p.wheelRadius) * (60 / (2 * Math.PI)) * total;
  }

  speedFromRpm(rpm, gear) {
    const p = this.p;
    const total = p.gears[gear - 1] * p.finalDrive;
    return (rpm / total) * (2 * Math.PI / 60) * p.wheelRadius;
  }

  boostFactor() {
    return this.aspiration() * (0.45 + 0.55 * this.engineHealth);
  }

  aspiration() {
    const turbo = this.p.turbo;
    if (!turbo) return 1;
    return turbo.naFactor + (1 - turbo.naFactor) * this.boost;
  }

  canSelectGear(gear) {
    const p = this.p;
    if (!Number.isInteger(gear) || gear < 0 || gear > p.gears.length) return false;
    return true;
  }

  damageGearbox(amount) {
    this.boxHealth = Math.max(0, this.boxHealth - amount);
    if (this.boxHealth > 0 || this.boxBroken) return;
    this.boxBroken = true;
    this.gear = 0;
    this.pendingGear = null;
    this.shiftTimer = 0;
    this.locked = false;
    this.events.push({ type: 'boxbreak' });
  }

  breakEngine(cause = 'blown') {
    this.engineHealth = 0;
    this.engineBroken = true;
    this.engineOn = false;
    this.starting = false;
    this.ignition = false;
    this.locked = false;
    this.motoring = false;
    this.rpm = 0;
    this.events.push({ type: 'blown', cause });
  }

  updateWear(dt) {
    if (this.arcade) return;
    const p = this.p;
    const turning = this.engineOn || this.motoring;
    const excess = turning ? this.rpm / p.redline - 1.06 : -1;
    if (excess > 0) {
      if (!this.overRevving) this.events.push({ type: 'overrev' });
      this.overRevving = true;
      this.engineHealth = Math.max(0, this.engineHealth - dt * (0.08 + excess * 2.2));
      if (excess > 0.29 || this.engineHealth <= 0) this.breakEngine();
    } else if (excess < -0.06) {
      this.overRevving = false;
    }
    const slipping = this.engineOn && this.gear > 0 && !this.locked && this.shiftTimer <= 0 && (!this.manualClutch || this.clutch > 0.4);
    const slip = slipping ? Math.abs(this.rpm - this.rpmFromSpeed(this.speed, this.gear)) / p.redline : 0;
    this.clutchTemp = clamp(this.clutchTemp + dt * (this.throttle * slip * 0.3 - 0.04), 0, 1);
    const abusing = slipping && this.throttle > 0.05 && slip > 0.03;
    this.slipDuration = abusing ? this.slipDuration + dt : Math.max(0, this.slipDuration - dt * 2);
    const wear = abusing && this.slipDuration > 7 ? this.throttle * (0.06 + slip * 0.08 + (this.clutchBurnt ? 0.06 : 0)) : 0;
    this.clutchHealth = Math.max(0, this.clutchHealth - dt * wear);
    if (!this.clutchDead && this.clutchHealth <= 0) {
      this.clutchDead = true;
      this.locked = false;
      this.events.push({ type: 'clutchdead' });
    }
    if (!this.clutchBurnt && this.clutchTemp >= 1) {
      this.clutchBurnt = true;
      this.events.push({ type: 'clutchburn' });
    } else if (this.clutchBurnt && this.clutchTemp < 0.5) {
      this.clutchBurnt = false;
    }
  }

  updateColdStress(dt) {
    if (this.arcade) return;
    const p = this.p;
    const coldness = clamp((65 - this.coolant) / 45, 0, 1);
    const revs = clamp((this.rpm / p.redline - 0.6) / 0.4, 0, 1);
    const load = this.rpm / p.redline > 0.45 ? this.throttle * 0.25 : 0;
    const intensity = this.engineOn ? coldness * Math.min(1.2, revs + load) : 0;
    if (intensity <= 0) {
      this.coldStress = Math.max(0, this.coldStress - dt * 0.02);
      return;
    }
    const gain = (intensity * dt) / this.engine.audio.starter.coldSeconds;
    this.coldStress += gain;
    if (this.coldStress > 0.4) {
      this.engineHealth = Math.max(0.05, this.engineHealth - gain * 0.6);
      if (!this.coldWarned) {
        this.coldWarned = true;
        this.events.push({ type: 'coldwarning' });
      }
    }
    if (this.coldStress >= 1) this.breakEngine(this.engine.audio.starter.coldFailure);
  }

  selectGear(gear, automatic = false) {
    if (this.boxBroken && gear !== 0) {
      this.events.push({ type: 'boxdead' });
      return false;
    }
    if (this.shiftTimer > 0) return false;
    if (gear === this.gear) return false;
    if (this.auto && !automatic && gear !== 0) return false;
    const clutchNeeded = this.p.manual && (this.engineOn || this.starting || this.motoring);
    if (this.manualClutch && gear !== 0 && !this.clutchDown && clutchNeeded) {
      const wanted = this.rpmFromSpeed(this.speed, gear);
      const matched = this.speed > 2 && Math.abs(wanted - this.rpm) < this.rpm * 0.06;
      if (!matched) {
        this.events.push({ type: 'grind' });
        this.damageGearbox(0.12 + Math.min(0.2, this.speed / 250));
        return false;
      }
    }
    if (!this.canSelectGear(gear)) {
      this.events.push({ type: 'deny' });
      return false;
    }
    if (!this.engineOn) {
      if (this.p.manual) this.events.push({ type: 'lever' });
      this.gear = gear;
      this.locked = false;
      this.events.push({ type: 'engage', gear });
      return true;
    }
    const p = this.p;
    const downshift = gear < this.gear;
    this.pendingGear = gear;
    const span = p.shiftTime * (p.manual && Math.min(gear, this.gear) === 1 ? 1.18 : 1);
    this.shiftTotal = span;
    this.shiftTimer = span;
    this.locked = false;
    this.wheelspin = false;
    this.slip = 0;
    const cutFraction = gear === 0 ? 0.8 : downshift ? 0.5 : 1;
    this.events.push({
      type: 'shift',
      from: this.gear,
      to: gear,
      direction: downshift ? 'down' : gear === 0 ? 'neutral' : 'up',
      cutTime: this.shiftTotal * cutFraction,
      duration: this.shiftTotal
    });
    return true;
  }

  shiftUp() {
    if (this.shiftTimer > 0) return false;
    const target = Math.min(this.p.gears.length, this.gear + 1);
    return this.selectGear(target);
  }

  shiftDown() {
    if (this.shiftTimer > 0) return false;
    const target = Math.max(0, this.gear - 1);
    return this.selectGear(target);
  }

  shiftRevTarget() {
    const p = this.p;
    const gear = this.pendingGear;
    const ceiling = p.redline * 0.985;
    const match = gear > 0 ? clamp(this.rpmFromSpeed(this.speed, gear), p.idleRpm, ceiling) : p.idleRpm;
    if (this.throttle <= 0.1) return match;
    if (this.speed < 0.5) {
      if (gear === 0) return p.idleRpm;
      const launch = p.idleRpm + this.throttle * (p.launchRpm - p.idleRpm);
      return Math.min(ceiling, Math.max(match, launch));
    }
    return Math.min(ceiling, match + this.throttle * 650);
  }

  coast(dt) {
    const p = this.p;
    const v = this.speed;
    if (v <= 0) {
      this.speed = 0;
      return;
    }
    const drag = 0.5 * 1.225 * p.CdA * v * v;
    const roll = p.Crr * p.mass * 9.81;
    const brakeF = this.brake * p.brakeMu * (p.mass * 9.81 + p.downforce * v * v * 0.8);
    const decel = (drag + roll + brakeF) / p.mass;
    this.speed = Math.max(0, v - decel * dt);
    if (this.speed < 0.03 && brakeF > 10) this.speed = 0;
  }

  stall() {
    this.engineOn = false;
    this.stalled = true;
    this.locked = false;
    this.motoring = false;
    this.limiterCut = false;
    this.limiterActive = false;
    this.rpm = 0;
    this.torque = 0;
    this.power = 0;
    this.overrun = false;
    this.events.push({ type: 'stall' });
  }

  autoShift(dt) {
    this.shiftWait = Math.max(0, this.shiftWait - dt);
    if (!this.auto || !this.engineOn || this.shiftTimer > 0 || this.shiftWait > 0) return;
    const p = this.p;
    let target = null;
    if (this.gear === 0) {
      if (this.throttle > 0.1 && this.speed < 1) target = 1;
    } else if (this.gear < p.gears.length && this.locked && this.throttle > 0.05 && this.rpm > p.redline * (0.62 + 0.33 * this.throttle)) {
      target = this.gear + 1;
    } else if (this.gear > 1 && this.rpm < p.redline * (0.3 + 0.14 * this.throttle) && this.rpmFromSpeed(this.speed, this.gear - 1) < p.redline * 0.85) {
      target = this.gear - 1;
    }
    if (target !== null && this.selectGear(target, true)) this.shiftWait = p.shiftTime + 0.6;
  }

  update(dt, input) {
    this.setArcade(Boolean(input.arcade));
    const p = this.p;
    dt = clamp(dt, 0.0005, 0.05);
    const throttleRaw = clamp(input.throttle || 0, 0, 1);
    const brakeRaw = clamp(input.brake || 0, 0, 1);
    const pedalTau = throttleRaw > this.throttle ? 0.045 : 0.06;
    this.throttle += (throttleRaw - this.throttle) * (1 - Math.exp(-dt / pedalTau));
    this.brake += (brakeRaw - this.brake) * (1 - Math.exp(-dt / 0.04));
    if (throttleRaw === 0 && this.throttle < 0.005) this.throttle = 0;
    if (brakeRaw === 0 && this.brake < 0.005) this.brake = 0;
    this.auto = Boolean(input.auto);
    this.manualClutch = Boolean(input.manualClutch) && !this.auto && !this.arcade;
    const depth = this.manualClutch ? clamp(Number(input.clutch) || 0, 0, 1) : 0;
    this.clutchDown = this.clutchDead || depth >= 0.8;
    if (this.clutchDown) this.stalled = false;
    if (!this.manualClutch) {
      this.clutch = 1;
    } else {
      let target = 1 - depth;
      const releaseTime = 0.025;
      this.clutch = target < this.clutch ? Math.max(target, this.clutch - dt / 0.08) : Math.min(target, this.clutch + dt / releaseTime);
    }
    const manual = this.manualClutch;
    const free = this.clutchDead || (manual && this.clutch <= 0.4);
    const released = manual && depth < 0.05;
    this.releasedTime = released && this.gear > 0 && this.shiftTimer <= 0 && !this.locked ? this.releasedTime + dt : 0;
    this.autoShift(dt);
    this.updateStarter(dt);
    this.updateWear(dt);
    this.updateColdStress(dt);

    if (this.starting) {
      const starter = this.engine.audio.starter;
      const strength = this.starterHeat > starter.limit * 0.6 ? 0.7 : 1;
      this.starterTime += dt;
      this.crankProgress += dt * strength;
      this.crankPhase += dt * starter.crankRate * strength;
      if (this.crankPhase >= 1) {
        this.crankPhase -= 1;
        this.events.push({ type: 'crank' });
      }
      this.rpm = 255 + 72 * Math.sin(this.starterTime * 39) + 24 * Math.sin(this.starterTime * 73);
      this.coast(dt);
      this.travel += this.speed * dt;
      this.afterStep(dt);
      if (this.ignition && this.crankProgress >= this.crankNeed) {
        this.starting = false;
        this.engineOn = true;
        this.rpm = p.idleRpm * (1.55 + 0.35 * this.throttle);
        this.events.push({ type: 'catch' });
      }
      return;
    }

    if (!this.engineOn) {
      const wheelRpm = this.gear > 0 ? this.rpmFromSpeed(this.speed, this.gear) : 0;
      this.motoring = !free && !this.stalled && !this.engineBroken && wheelRpm >= (this.manualClutch ? 450 : p.idleRpm);
      if (this.motoring && this.ignition && this.rpm >= 500) {
        this.ignite();
        this.afterStep(dt);
        return;
      }
      if (this.motoring) {
        this.rpm += (wheelRpm - this.rpm) * (1 - Math.exp(-dt / 0.09));
        const friction = p.frictionBase + p.frictionRpm * (this.rpm / 1000);
        const force = (friction * p.gears[this.gear - 1] * p.finalDrive) / p.wheelRadius;
        this.speed = Math.max(0, this.speed - (force / p.mass) * dt);
      } else {
        this.rpm *= Math.exp(-dt / 0.28);
        if (this.rpm < 6) this.rpm = 0;
      }
      this.locked = false;
      this.limiterCut = false;
      this.limiterActive = false;
      this.boost = Math.max(0, this.boost - dt / 0.45);
      if (this.shiftTimer > 0) {
        this.shiftTimer -= dt;
        if (this.shiftTimer <= 0) {
          this.shiftTimer = 0;
          this.gear = this.pendingGear;
          this.pendingGear = null;
          this.events.push({ type: 'engage', gear: this.gear });
        }
      }
      this.coast(dt);
      this.travel += this.speed * dt;
      this.torque = 0;
      this.power = 0;
      this.overrun = false;
      this.wheelspin = false;
      this.slip = 0;
      this.signalBov();
      this.afterStep(dt);
      return;
    }

    this.updateBoost(dt);

    let driveTorque = 0;
    let shiftBlip = false;

    if (free && this.shiftTimer > 0) {
      this.shiftTimer -= dt;
      if (this.shiftTimer <= 0) {
        this.shiftTimer = 0;
        this.gear = this.pendingGear;
        this.pendingGear = null;
        this.events.push({ type: 'engage', gear: this.gear });
      }
    }

    if (this.shiftTimer > 0 && !free) {
      this.shiftTimer -= dt;
      this.locked = false;
      const coasting = p.manual && this.speed >= 0.5 && this.pendingGear > 0;
      const target = coasting ? clamp(this.rpmFromSpeed(this.speed, this.pendingGear), p.idleRpm, p.redline * 1.6) : this.shiftRevTarget();
      const progress = 1 - Math.max(0, this.shiftTimer) / this.shiftTotal;
      const blipping = coasting && this.pendingGear < this.gear && progress > 0.15 && progress < 0.65;
      const goal = blipping ? Math.max(target, Math.min(p.redline * 0.985, target * 1.07)) : target;
      let tau = goal > this.rpm ? Math.min(p.revUpTau * 0.7, 0.055) : p.revDownTau * 0.75;
      if (coasting) tau = blipping ? 0.035 : this.shiftTotal * 0.24;
      this.rpm += (goal - this.rpm) * (1 - Math.exp(-dt / tau));
      shiftBlip = true;
      if (this.shiftTimer <= 0) {
        this.shiftTimer = 0;
        this.gear = this.pendingGear;
        this.pendingGear = null;
        this.events.push({ type: 'engage', gear: this.gear });
        if (this.gear > 0) {
          const wheelRpm = this.rpmFromSpeed(this.speed, this.gear);
          if (wheelRpm >= p.idleRpm * 0.98) {
            this.rpm = wheelRpm;
            this.locked = true;
          } else {
            this.locked = false;
          }
        }
      }
    } else if (this.gear === 0 || free) {
      this.locked = false;
      const freeTarget = p.idleRpm + this.throttle * (p.redline + 140 - p.idleRpm);
      let target = this.limiterCut ? Math.max(0, p.redline - p.limiterDrop * 2.3) : freeTarget;
      let tau = target > this.rpm ? p.revUpTau : p.revDownTau;
      if (this.limiterCut) {
        this.limiterTimer -= dt;
        tau = Math.min(p.revDownTau * 0.5, 0.1);
        if (this.limiterTimer <= 0) {
          if (this.rpm < p.redline - p.limiterDrop) {
            this.limiterCut = false;
            this.limiterActive = false;
          } else {
            this.limiterTimer = p.limiterBounce;
          }
        }
      } else if (this.throttle > 0.4 && this.rpm >= p.redline - 6) {
        this.limiterCut = true;
        this.limiterActive = true;
        this.limiterTimer = p.limiterBounce;
        this.events.push({ type: 'limiter' });
      }
      this.rpm += (target - this.rpm) * (1 - Math.exp(-dt / tau));
    } else {
      const wheelRpm = this.rpmFromSpeed(this.speed, this.gear);
      const friction = p.frictionBase + p.frictionRpm * (this.rpm / 1000);
      if (this.locked) {
        if (!manual && wheelRpm < p.idleRpm * 0.98) {
          this.locked = false;
        } else {
          this.rpm = wheelRpm;
        }
      }
      if (manual && this.locked && wheelRpm < p.idleRpm * 0.5) {
        this.stall();
        this.afterStep(dt);
        return;
      }
      if (manual && this.locked && this.clutch < 0.9) this.locked = false;
      if (!this.locked && manual && this.releasedTime > 0.6) {
        this.clutch = 1;
        if (wheelRpm < p.idleRpm * 0.5) {
          this.stall();
          this.afterStep(dt);
          return;
        }
        this.rpm = wheelRpm;
        this.locked = true;
        this.releasedTime = 0;
      }
      if (!this.locked && manual) {
        const bite = clamp((this.clutch - 0.4) / 0.4, 0, 1);
        if (!this.peakTorque) this.peakTorque = Math.max(...Array.from({ length: 41 }, (_, i) => torqueAt(this.engine, p.idleRpm + (i / 40) * (p.redline - p.idleRpm))));
        const peak = this.peakTorque;
        const combustion = this.rpm < p.redline ? this.throttle * torqueAt(this.engine, this.rpm) * this.boostFactor() : 0;
        const governor = peak * (this.brake > 0.05 ? 0.12 : 0.6) * clamp((p.idleRpm - this.rpm) / (p.idleRpm * 0.12), 0, 1);
        const drag = (1 - this.throttle) * friction * clamp((this.rpm - p.idleRpm) / 500, 0, 1);
        const slip = this.rpm - wheelRpm;
        const demand = this.throttle * torqueAt(this.engine, Math.min(this.rpm, p.redline - 1)) * this.boostFactor();
        driveTorque = bite * bite * Math.max(peak * 3, demand * 3) * clamp(slip / 250, -1, 1);
        this.rpm += ((combustion + governor - drag - driveTorque) / peak) * 9000 * dt;
        if (bite > 0 && slip * (this.rpm - wheelRpm) < 0) this.rpm = wheelRpm;
        this.rpm = Math.min(this.rpm, Math.max(p.redline + 120, wheelRpm));
        if (bite > 0.05 && this.rpm < p.idleRpm * 0.6) {
          this.stall();
          this.afterStep(dt);
          return;
        }
        if (bite >= 1 && Math.abs(this.rpm - wheelRpm) < 260) {
          if (wheelRpm < p.idleRpm * 0.5) {
            this.stall();
            this.afterStep(dt);
            return;
          }
          this.rpm = wheelRpm;
          this.locked = true;
          driveTorque = 0;
        }
        this.limiterCut = false;
        this.limiterActive = false;
      } else if (!this.locked) {
        const gearScale = this.gear <= 1 ? 1 : Math.max(0.45, 1 - 0.16 * (this.gear - 1));
        const launchRpm = p.idleRpm + (p.launchRpm - p.idleRpm) * gearScale;
        const launchTarget = p.idleRpm + this.throttle * (launchRpm - p.idleRpm);
        if (wheelRpm >= p.idleRpm) {
          this.rpm = wheelRpm;
          this.locked = true;
        } else {
          const closing = clamp((wheelRpm / p.idleRpm - 0.5) / 0.5, 0, 1);
          const target = this.throttle > 0.02 ? launchTarget + (p.idleRpm - launchTarget) * closing : p.idleRpm;
          const tau = target > this.rpm ? p.launchRiseTau * (0.6 + 0.4 * this.throttle) : p.launchFallTau;
          this.rpm += (target - this.rpm) * (1 - Math.exp(-dt / tau));
          if (this.throttle > 0.025) {
            driveTorque = torqueAt(this.engine, Math.max(this.rpm, launchTarget)) * this.boostFactor() * (0.35 + 0.65 * this.throttle);
          }
        }
        this.limiterCut = false;
        this.limiterActive = false;
      }
      if (this.locked) {
        if (this.limiterCut) {
          this.limiterTimer -= dt;
          if (this.limiterTimer <= 0) {
            if (this.rpm < p.redline - p.limiterDrop) {
              this.limiterCut = false;
              this.limiterActive = false;
            } else {
              this.limiterTimer = p.limiterBounce;
            }
          }
        } else if (this.throttle > 0.4 && this.rpm >= p.redline) {
          this.limiterCut = true;
          this.limiterActive = true;
          this.limiterTimer = p.limiterBounce;
          this.events.push({ type: 'limiter' });
        }
        const thr = this.limiterCut ? 0 : this.throttle;
        const maxTorque = torqueAt(this.engine, this.rpm) * this.boostFactor();
        driveTorque = thr * maxTorque - (1 - thr) * friction;
        if (manual && thr < 0.05 && this.brake < 0.05 && this.rpm < p.idleRpm * 1.15) {
          driveTorque = maxTorque * 0.25 * clamp((p.idleRpm - this.rpm) / (p.idleRpm * 0.15), -0.15, 1);
        }
        if (this.limiterCut) {
          driveTorque -= friction * 1.5 + p.limiterRetard * torqueAt(this.engine, this.rpm);
        }
      }
    }

    this.takeUp = Math.min(1, this.takeUp + dt / 0.06);
    if (this.clutchBurnt && !this.locked && driveTorque > 0) driveTorque *= 0.3;
    else if (this.clutchBurnt && driveTorque > 0) driveTorque *= 0.45;
    if (driveTorque > 0) driveTorque *= 0.2 + 0.8 * this.takeUp;

    let driveForce = 0;
    this.wheelspin = false;
    this.slip = 0;
    if (this.gear > 0 && driveTorque !== 0 && this.shiftTimer <= 0) {
      const total = p.gears[this.gear - 1] * p.finalDrive;
      driveForce = (driveTorque * total * p.efficiency) / p.wheelRadius;
      if (driveForce > 0) {
        const down = p.downforce * this.speed * this.speed;
        const maxForce = p.grip * p.driveShare * (p.mass * 9.81 + down);
        if (driveForce > maxForce) {
          this.slip = clamp((driveForce - maxForce) / maxForce, 0, 2);
          driveForce = maxForce * (1 - 0.07 * Math.min(1, this.slip));
          this.wheelspin = true;
        }
      }
    }

    const v = this.speed;
    const drag = 0.5 * 1.225 * p.CdA * v * v;
    const roll = v > 0.01 ? p.Crr * p.mass * 9.81 : 0;
    const down = p.downforce * v * v;
    const brakeForce = this.brake * p.brakeMu * (p.mass * 9.81 + down * 0.8);
    const force = driveForce - drag - roll - brakeForce;
    let nextSpeed = v + (force / p.mass) * dt;
    if (nextSpeed < 0) nextSpeed = 0;
    if (nextSpeed < 0.03 && driveForce <= roll + brakeForce + 1) nextSpeed = 0;
    this.speed = nextSpeed;
    this.travel += this.speed * dt;

    if (this.gear > 0 && this.shiftTimer <= 0) {
      const wheelRpm = this.rpmFromSpeed(this.speed, this.gear);
      if (this.locked) {
        if (!this.manualClutch && wheelRpm < p.idleRpm * 0.98) this.locked = false;
      }
    }

    if (this.shiftTimer > 0 || shiftBlip) {
      this.torque = 0;
    } else if (this.locked) {
      const thr = this.limiterCut ? 0 : this.throttle;
      const friction = p.frictionBase + p.frictionRpm * (this.rpm / 1000);
      let tq = thr * torqueAt(this.engine, this.rpm) * this.boostFactor() - (1 - thr) * friction;
      if (this.limiterCut) tq -= friction * 1.5 + p.limiterRetard * torqueAt(this.engine, this.rpm);
      this.torque = tq;
    } else if (this.gear > 0) {
      this.torque = driveTorque;
    } else {
      const friction = p.frictionBase + p.frictionRpm * (this.rpm / 1000);
      this.torque = this.throttle * torqueAt(this.engine, this.rpm) * this.boostFactor() - (1 - this.throttle) * friction;
      if (this.limiterCut) this.torque = -(friction * 1.5 + p.limiterRetard * torqueAt(this.engine, this.rpm));
    }
    this.power = (this.torque * this.rpm * Math.PI) / 22500;

    this.overrun = this.throttle < 0.06 && this.gear > 0 && this.shiftTimer <= 0 && this.rpm > Math.max(1600, p.idleRpm * 1.3) && this.engineOn && (this.locked || driveTorque < 0) && !this.limiterActive;
    this.signalBov();
    this.afterStep(dt);
  }

  updateBoost(dt) {
    const turbo = this.p.turbo;
    if (!turbo) {
      this.boost = 0;
      return;
    }
    const ready = smoothstep(turbo.fullRpm, turbo.fullRpm + turbo.spanRpm, this.rpm);
    const target = this.throttle * ready;
    const tau = target > this.boost ? turbo.spoolTau * (1 - 0.35 * ready) : turbo.blowTau;
    this.boost += (target - this.boost) * (1 - Math.exp(-dt / tau));
    this.boost = clamp(this.boost, 0, 1);
  }

  signalBov() {
    const turbo = this.p.turbo;
    if (!turbo) {
      this.prevThrottle = this.throttle;
      return;
    }
    if (!this.engineOn || this.starting) {
      this.bovArmed = false;
      this.prevThrottle = this.throttle;
      return;
    }
    if (this.throttle > 0.45 && this.boost > 0.3) this.bovArmed = true;
    if (this.bovArmed && this.throttle < 0.2 && this.boost > 0.38) {
      this.events.push({ type: 'bov', strength: clamp(this.boost, 0, 1) });
      this.boost *= 0.5;
      this.bovArmed = false;
    }
    if (this.boost < 0.2) this.bovArmed = false;
    this.prevThrottle = this.throttle;
  }

  afterStep(dt) {
    if (this.arcade) this.rpm = Math.min(this.rpm, this.p.redline + 120);
    const p = this.p;
    const load = this.engineOn ? this.throttle * (0.4 + 0.6 * (this.rpm / p.redline)) : 0;
    const target = this.engineOn ? 86 + 9 * load : 18;
    const tau = this.engineOn ? 75 - 40 * load : 140;
    this.coolant += (target - this.coolant) * (1 - Math.exp(-dt / tau));

    if (this.chronoDone) {
      if (this.speed < 0.3) {
        this.chronoDone = false;
        this.chrono = null;
      }
    } else if (this.chrono !== null) {
      this.chrono += dt;
      if (this.speed * 3.6 >= 100) {
        this.chronoDone = true;
        this.lastChrono = this.chrono;
        this.events.push({ type: 'chrono', time: this.chrono });
      } else if (this.speed < 0.15 && this.throttle < 0.05 && this.chrono > 0.3) {
        this.chrono = null;
      }
    } else if (this.engineOn && this.gear > 0 && this.throttle > 0.25 && this.speed < 0.25) {
      this.chrono = 0;
    }
  }

  getState() {
    const p = this.p;
    const turbo = p.turbo;
    const speedKmh = this.speed * 3.6;
    const rpmNorm = clamp(this.rpm / p.redline, 0, 1.2);
    return {
      engineOn: this.engineOn,
      engineHealth: this.engineHealth,
      boxHealth: this.boxHealth,
      clutchTemp: this.clutchTemp,
      clutchBurnt: this.clutchBurnt,
      coldStress: this.coldStress,
      clutchDead: this.clutchDead,
      starterHeat: this.starterHeat / this.engine.audio.starter.limit,
      starterBurnt: this.starterBurnt,
      ignition: this.ignition,
      starting: this.starting,
      rpm: this.rpm,
      rpmNorm,
      gaugeNorm: clamp(this.rpm / p.gaugeMax, 0, 1),
      speed: this.speed,
      speedKmh,
      gear: this.gear,
      gearLabel: this.gear === 0 ? 'N' : String(this.gear),
      gearCount: p.gears.length,
      pendingGear: this.pendingGear,
      shifting: this.shiftTimer > 0,
      shiftStep: this.shiftTimer > 0 && this.pendingGear > 0 && this.gear > 0 ? Math.sign(this.pendingGear - this.gear) : 0,
      shiftProgress: this.shiftTimer > 0 ? 1 - this.shiftTimer / this.shiftTotal : 0,
      shiftSpan: this.shiftTimer > 0 ? this.shiftTotal : 0,
      auto: this.auto,
      throttle: this.throttle,
      brake: this.brake,
      torque: this.torque,
      power: this.power,
      boost: this.boost,
      boostBar: turbo ? this.boost * turbo.maxBar : 0,
      boostMax: turbo ? turbo.maxBar : 0,
      intakeKpa: 30 + 70 * this.throttle * (0.55 + 0.45 * clamp(rpmNorm, 0, 1)),
      limiter: this.limiterActive,
      limiterCut: this.limiterCut,
      overrun: this.overrun,
      wheelspin: this.wheelspin,
      slip: this.slip,
      locked: this.locked,
      clutchSlip: this.engineOn && this.gear > 0 && !this.locked && (this.manualClutch ? this.clutch > 0.4 && this.shiftTimer <= 0 : this.shiftTimer <= 0 || Boolean(p.manual)),
      coolant: this.coolant,
      chrono: this.chrono,
      chronoDone: this.chronoDone,
      lastChrono: this.lastChrono,
      travel: this.travel,
      idleRpm: p.idleRpm,
      redline: p.redline,
      gaugeMax: p.gaugeMax
    };
  }
}

  function estimateZeroToHundred(engine) {
    const sim = new EngineSimulator(engine);
    sim.coolant = 90;
    sim.engineOn = true;
    sim.rpm = engine.physics.idleRpm;
    sim.gear = 1;
    sim.locked = false;
    const dt = 1 / 240;
    let time = 0;
    for (let i = 0; i < 240 * 30; i += 1) {
      sim.update(dt, { throttle: 1, brake: 0 });
      sim.takeEvents();
      time += dt;
      if (sim.rpm > engine.physics.redline * 0.975 && sim.gear > 0) sim.shiftUp();
      if (sim.speed * 3.6 >= 100) return time;
    }
    return Infinity;
  }

  global.EngineSimulator = EngineSimulator;
  global.estimateZeroToHundred = estimateZeroToHundred;
})(window);
