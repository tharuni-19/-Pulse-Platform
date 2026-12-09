import { LEVELS } from "./levels.js";

export const CANVAS_W = 960;
export const CANVAS_H = 540;

const GRAVITY = 1650;
const MOVE_SPEED = 290;
const JUMP_VEL = -620;
const COYOTE_TIME = 0.095;
const JUMP_BUFFER = 0.115;

export class PulseGame {
  constructor(canvas, audio, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.audio = audio;
    this.cb = callbacks; // { onHudUpdate, onWin, onLose, onBeatUpdate }

    this.levelIndex = 0;
    this.level = LEVELS[0];
    this.state = "idle"; // idle | playing | paused | win | lose

    this.score = 0;
    this.levelScore = 0;
    this.combo = 1;
    this.clearedLevels = new Set();

    this.elapsed = 0;
    this.timeLeft = null;
    this.lastBeatCounter = -1;
    this.beatFlash = 0;

    this.keys = { left: false, right: false, jumpHeld: false };
    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;

    this.player = null;
    this.orbs = [];
    this.particles = [];
    this.floatingTexts = [];

    this._rafId = null;
    this._lastFrameTs = 0;
    this._bindInputs();
  }

  _bindInputs() {
    window.addEventListener("keydown", (e) => {
      this.audio.unlock();
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.keys.left = true;
      if (e.code === "ArrowRight" || e.code === "KeyD") this.keys.right = true;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        if (!this.keys.jumpHeld) {
          this.jumpBufferTimer = JUMP_BUFFER;
        }
        this.keys.jumpHeld = true;
      }
      if (e.code === "KeyR" && !e.repeat) {
        this.cb.onShortcut?.("restart");
      }
      if (e.code === "KeyM" && !e.repeat) {
        this.cb.onShortcut?.("mute");
      }
      if (e.code === "KeyL" && !e.repeat) {
        this.cb.onShortcut?.("levels");
      }
      if (e.code === "Enter" && !e.repeat && (this.state === "win" || this.state === "lose" || this.state === "idle")) {
        this.cb.onShortcut?.("confirm");
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") this.keys.left = false;
      if (e.code === "ArrowRight" || e.code === "KeyD") this.keys.right = false;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        this.keys.jumpHeld = false;
      }
    });
  }

  loadLevel(index, autoStart = true) {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.level = LEVELS[this.levelIndex];

    this.elapsed = 0;
    this.timeLeft = this.level.timeLimit;
    this.lastBeatCounter = -1;
    this.beatFlash = 0;
    this.levelScore = 0;
    this.combo = 1;
    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;

    this.player = {
      x: this.level.spawn.x,
      y: this.level.spawn.y,
      w: 24,
      h: 32,
      vx: 0,
      vy: 0,
      grounded: false,
      facing: 1,
      runPhase: 0,
      squashX: 1,
      squashY: 1,
      trail: []
    };

    this.orbs = (this.level.orbs || []).map((o) => ({
      x: o.x,
      y: o.y,
      r: 9,
      collected: false
    }));

    this.particles = [];
    this.floatingTexts = [];

    this.state = autoStart ? "playing" : "idle";
    this._syncHud();
  }

  startLoop() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._lastFrameTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.035, Math.max(0.001, (ts - this._lastFrameTs) / 1000));
      this._lastFrameTs = ts;
      this.update(dt);
      this.render();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  setPaused(paused) {
    if (paused && this.state === "playing") {
      this.state = "paused";
    } else if (!paused && this.state === "paused") {
      this.state = "playing";
    }
  }

  getBeatState() {
    const beatDuration = 60 / this.level.bpm;
    const totalBeats = this.elapsed / beatDuration;
    const beatCounter = Math.floor(totalBeats);
    const currentBeat = (beatCounter % 4) + 1;
    const nextBeat = (currentBeat % 4) + 1;
    const beatPhase = totalBeats - beatCounter; // 0..1
    return { beatDuration, beatCounter, currentBeat, nextBeat, beatPhase };
  }

  isPlatformActive(plat, beatState) {
    if (plat.type === "solid") {
      return { active: true, warning: false, incoming: false, charge: 1 };
    }
    const { currentBeat, nextBeat, beatPhase } = beatState;
    const duty = plat.duty ?? this.level.duty ?? 1.0;
    const onCurrent = plat.beats.includes(currentBeat);
    const onNext = plat.beats.includes(nextBeat);

    const active = onCurrent && (beatPhase <= duty || onNext);
    const warning = onCurrent && !onNext && beatPhase >= Math.max(0.55, duty - 0.22);
    const incoming = !onCurrent && onNext && beatPhase >= 0.45;
    const charge = onCurrent ? 1 : incoming ? (beatPhase - 0.45) / 0.55 : 0;

    return { active, warning, incoming, charge };
  }

  getBlockerRect(b) {
    const t = 0.5 - 0.5 * Math.cos(((this.elapsed / b.period) + (b.phase || 0)) * Math.PI * 2);
    return {
      x: b.x + b.dx * t,
      y: b.y + b.dy * t,
      w: b.w,
      h: b.h
    };
  }

  update(dt) {
    // Particles & floating texts keep animating even after win/lose
    this._updateEffects(dt);

    if (this.state !== "playing") return;

    this.elapsed += dt;
    if (this.timeLeft !== null) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this._triggerLose("TIME UP", "The rhythm clock ran out before you reached the goal!");
        return;
      }
    }

    const beatState = this.getBeatState();
    if (beatState.beatCounter !== this.lastBeatCounter) {
      this.lastBeatCounter = beatState.beatCounter;
      this.beatFlash = 1.0;
      this.audio.playBeat(beatState.currentBeat);
    }
    this.beatFlash = Math.max(0, this.beatFlash - dt * 3.5);

    this.cb.onBeatUpdate?.(beatState);

    this._updatePlayer(dt, beatState);
    this._checkCollisions(beatState);
    this._syncHud();
  }

  _updatePlayer(dt, beatState) {
    const p = this.player;
    const prevY = p.y;
    const prevBottom = prevY + p.h;

    // Horizontal movement
    let moveDir = 0;
    if (this.keys.left) moveDir -= 1;
    if (this.keys.right) moveDir += 1;

    p.vx = moveDir * MOVE_SPEED;
    if (moveDir !== 0) {
      p.facing = moveDir;
      p.runPhase += dt * 14;
    } else {
      p.runPhase = 0;
    }

    // Timers
    if (p.grounded) {
      this.coyoteTimer = COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    // Jump execution
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      p.vy = JUMP_VEL;
      p.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      p.squashX = 0.78;
      p.squashY = 1.26;

      // On-beat jump bonus window (first 24% or last 20% of a beat)
      const onBeat = beatState.beatPhase <= 0.24 || beatState.beatPhase >= 0.80;
      this.audio.playJump(onBeat);
      if (onBeat) {
        this.combo = Math.min(8, this.combo + 1);
        const bonus = 50 * this.combo;
        this.score += bonus;
        this.levelScore += bonus;
        this._spawnFloatingText(p.x + p.w / 2, p.y - 8, `ON BEAT +${bonus}`, "#2cf6ff");
        this._spawnBurst(p.x + p.w / 2, p.y + p.h, "#2cf6ff", 10);
      } else {
        this.combo = 1;
        this._spawnBurst(p.x + p.w / 2, p.y + p.h, "#9aa7cc", 5);
      }
    }

    // Variable jump height if player releases early
    if (!this.keys.jumpHeld && p.vy < -220) {
      p.vy += GRAVITY * 1.45 * dt;
    } else {
      p.vy += GRAVITY * dt;
    }
    p.vy = Math.min(p.vy, 900);

    // Integrate X with solid wall checks
    p.x += p.vx * dt;
    p.x = Math.max(0, Math.min(CANVAS_W - p.w, p.x));
    for (const plat of this.level.platforms) {
      if (plat.type !== "solid") continue;
      if (this._rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
        if (p.vx > 0) p.x = plat.x - p.w;
        else if (p.vx < 0) p.x = plat.x + plat.w;
      }
    }

    // Integrate Y
    p.y += p.vy * dt;
    const wasGrounded = p.grounded;
    p.grounded = false;

    for (const plat of this.level.platforms) {
      const { active } = this.isPlatformActive(plat, beatState);
      if (!active) continue;

      const horizOverlap = p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2;
      if (!horizOverlap) continue;

      if (plat.type === "solid") {
        // Full vertical collision for solid anchors
        if (this._rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
          if (p.vy >= 0 && prevBottom <= plat.y + 12) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.grounded = true;
          } else if (p.vy < 0 && prevY >= plat.y + plat.h - 10) {
            p.y = plat.y + plat.h;
            p.vy = 0;
          }
        }
      } else {
        // One-way top landing for pulse platforms so jumping up feels crisp
        if (p.vy >= 0 && prevBottom <= plat.y + 10 && p.y + p.h >= plat.y) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.grounded = true;
        }
      }
    }

    if (!wasGrounded && p.grounded) {
      p.squashX = 1.24;
      p.squashY = 0.78;
    }

    // Relax squash & stretch
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

    // Motion trail
    p.trail.push({ x: p.x + p.w / 2, y: p.y + p.h / 2, alpha: 0.55 });
    if (p.trail.length > 9) p.trail.shift();
    for (const tr of p.trail) tr.alpha -= dt * 2.2;

    if (p.y > CANVAS_H + 40) {
      this._triggerLose("FELL INTO VOID", "Watch the beat counter and jump onto active platforms!");
    }
  }

  _checkCollisions() {
    const p = this.player;

    // Orbs
    for (const orb of this.orbs) {
      if (orb.collected) continue;
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      const dist = Math.hypot(cx - orb.x, cy - orb.y);
      if (dist < orb.r + 14) {
        orb.collected = true;
        const pts = 100 * this.combo;
        this.score += pts;
        this.levelScore += pts;
        this.audio.playOrb();
        this._spawnBurst(orb.x, orb.y, "#ffc845", 14);
        this._spawnFloatingText(orb.x, orb.y - 12, `+${pts}`, "#ffc845");
      }
    }

    // Moving blockers (3px forgiving inset)
    for (const b of this.level.blockers) {
      const r = this.getBlockerRect(b);
      if (this._rectsOverlap(p.x + 2, p.y + 2, p.w - 4, p.h - 4, r.x + 3, r.y + 3, r.w - 6, r.h - 6)) {
        this._spawnBurst(p.x + p.w / 2, p.y + p.h / 2, "#ff4b6e", 22);
        this._triggerLose("HIT BLOCKER", "A moving blocker intercepted you — time your crossing!");
        return;
      }
    }

    // Goal Portal
    const g = this.level.goal;
    if (this._rectsOverlap(p.x, p.y, p.w, p.h, g.x + 4, g.y + 4, g.w - 8, g.h - 8)) {
      this._triggerWin();
    }
  }

  _triggerWin() {
    this.state = "win";
    this.clearedLevels.add(this.level.id);
    const timeBonus = this.timeLeft !== null ? Math.ceil(this.timeLeft) * 25 : 200;
    const clearBonus = 500;
    const totalAdded = timeBonus + clearBonus;
    this.score += totalAdded;
    this.levelScore += totalAdded;
    this.audio.playWin();
    this._spawnBurst(this.level.goal.x + 19, this.level.goal.y + 24, "#3dff9e", 32);
    this._syncHud();

    this.cb.onWin?.({
      level: this.level,
      isFinalLevel: this.levelIndex === LEVELS.length - 1,
      levelScore: this.levelScore,
      totalScore: this.score,
      timeBonus,
      orbsCollected: this.orbs.filter((o) => o.collected).length,
      orbsTotal: this.orbs.length
    });
  }

  _triggerLose(reason, message) {
    this.state = "lose";
    this.audio.playFail();
    this._syncHud();
    this.cb.onLose?.({
      level: this.level,
      reason,
      message,
      score: this.score
    });
  }

  _syncHud() {
    this.cb.onHudUpdate?.({
      levelNum: this.level.id,
      totalLevels: LEVELS.length,
      levelName: this.level.name,
      subtitle: this.level.subtitle,
      bpm: this.level.bpm,
      timeLeft: this.timeLeft,
      score: this.score,
      combo: this.combo
    });
  }

  _spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        r: 2.2 + Math.random() * 2.5,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }
  }

  _spawnFloatingText(x, y, text, color) {
    this.floatingTexts.push({ x, y, text, color, life: 0.75, maxLife: 0.75 });
  }

  _updateEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 34 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  _rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  render() {
    const ctx = this.ctx;
    const beatState = this.getBeatState();

    // Background gradient + beat pulse glow
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, "#090d1f");
    grad.addColorStop(1, "#050711");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle synth grid
    ctx.strokeStyle = `rgba(44, 246, 255, ${0.04 + this.beatFlash * 0.05})`;
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= CANVAS_W; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, CANVAS_H);
      ctx.stroke();
    }
    for (let gy = 0; gy <= CANVAS_H; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(CANVAS_W, gy);
      ctx.stroke();
    }

    // Center expanding beat ring
    const ringRadius = 40 + (1 - this.beatFlash) * 180;
    if (this.beatFlash > 0.02) {
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, CANVAS_H / 2, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle =
        beatState.currentBeat === 1
          ? `rgba(255, 62, 157, ${this.beatFlash * 0.22})`
          : `rgba(44, 246, 255, ${this.beatFlash * 0.16})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Danger void floor glow
    const voidGrad = ctx.createLinearGradient(0, CANVAS_H - 36, 0, CANVAS_H);
    voidGrad.addColorStop(0, "rgba(255, 75, 110, 0)");
    voidGrad.addColorStop(1, "rgba(255, 75, 110, 0.28)");
    ctx.fillStyle = voidGrad;
    ctx.fillRect(0, CANVAS_H - 36, CANVAS_W, 36);

    this._renderPlatforms(ctx, beatState);
    this._renderGoal(ctx);
    this._renderOrbs(ctx);
    this._renderBlockers(ctx);
    this._renderPlayer(ctx);
    this._renderEffects(ctx);
  }

  _renderPlatforms(ctx, beatState) {
    for (const plat of this.level.platforms) {
      if (plat.type === "solid") {
        // Solid anchor platform
        ctx.fillStyle = "#1c2647";
        ctx.strokeStyle = "#5c7cff";
        ctx.lineWidth = 2;
        this._roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 6, true, true);

        ctx.fillStyle = "rgba(92, 124, 255, 0.25)";
        ctx.fillRect(plat.x + 6, plat.y + 4, plat.w - 12, 4);
        continue;
      }

      const { active, warning, incoming, charge } = this.isPlatformActive(plat, beatState);
      const label = plat.beats.join("·");
      const flicker = warning && Math.floor(this.elapsed * 22) % 2 === 0;

      if (active) {
        const baseColor = warning
          ? flicker
            ? "rgba(255, 200, 69, 0.45)"
            : "rgba(255, 200, 69, 0.9)"
          : "rgba(44, 246, 255, 0.92)";

        ctx.save();
        ctx.shadowColor = warning ? "#ffc845" : "#2cf6ff";
        ctx.shadowBlur = warning ? 10 : 16;
        ctx.fillStyle = warning ? "#332812" : "#0b2d3b";
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = 2.5;
        this._roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 6, true, true);

        // Top neon strip
        ctx.fillStyle = baseColor;
        ctx.fillRect(plat.x + 4, plat.y + 2, plat.w - 8, 4);
        ctx.restore();
      } else {
        // Inactive ghost outline + incoming telegraph fill
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = incoming ? "rgba(44, 246, 255, 0.65)" : "rgba(154, 167, 204, 0.28)";
        ctx.lineWidth = 1.6;
        this._roundRect(ctx, plat.x, plat.y, plat.w, plat.h, 6, false, true);
        ctx.setLineDash([]);

        if (incoming && charge > 0) {
          ctx.fillStyle = "rgba(44, 246, 255, 0.22)";
          ctx.fillRect(plat.x + 3, plat.y + 3, (plat.w - 6) * charge, plat.h - 6);
        }
        ctx.restore();
      }

      // Beat badge centered on platform
      ctx.font = "800 11px Inter, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = active ? "#ffffff" : incoming ? "#2cf6ff" : "rgba(180, 195, 235, 0.55)";
      ctx.fillText(label, plat.x + plat.w / 2, plat.y + plat.h / 2 + 1);
    }
  }

  _renderBlockers(ctx) {
    for (const b of this.level.blockers) {
      // Patrol rail track
      const x1 = b.x + b.w / 2;
      const y1 = b.y + b.h / 2;
      const x2 = x1 + b.dx;
      const y2 = y1 + b.dy;
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = "rgba(255, 75, 110, 0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Blocker sprite
      const r = this.getBlockerRect(b);
      ctx.shadowColor = "#ff3e6c";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#3a0e1d";
      ctx.strokeStyle = "#ff4b6e";
      ctx.lineWidth = 2.2;
      this._roundRect(ctx, r.x, r.y, r.w, r.h, 5, true, true);

      // Animated hazard core
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 10);
      ctx.fillStyle = `rgba(255, 92, 128, ${pulse})`;
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _renderOrbs(ctx) {
    for (const orb of this.orbs) {
      if (orb.collected) continue;
      const bob = Math.sin(this.elapsed * 4.5 + orb.x * 0.05) * 4;
      ctx.save();
      ctx.translate(orb.x, orb.y + bob);
      ctx.rotate(this.elapsed * 2.4);
      ctx.shadowColor = "#ffc845";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#ffc845";
      ctx.beginPath();
      ctx.moveTo(0, -orb.r);
      ctx.lineTo(orb.r * 0.75, 0);
      ctx.lineTo(0, orb.r);
      ctx.lineTo(-orb.r * 0.75, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  _renderGoal(ctx) {
    const g = this.level.goal;
    const cx = g.x + g.w / 2;
    const cy = g.y + g.h / 2;

    ctx.save();
    ctx.shadowColor = "#3dff9e";
    ctx.shadowBlur = 18;

    // Outer portal frame
    ctx.strokeStyle = "#3dff9e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, g.w * 0.45, g.h * 0.48, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner swirling core
    ctx.rotate(0);
    const innerR = 8 + Math.sin(this.elapsed * 5) * 2.5;
    ctx.fillStyle = "rgba(61, 255, 158, 0.35)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, g.w * 0.32, g.h * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d9ffec";
    ctx.beginPath();
    ctx.arc(cx, cy, innerR * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "800 10px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#3dff9e";
    ctx.fillText("GOAL", cx, g.y - 8);
    ctx.restore();
  }

  _renderPlayer(ctx) {
    const p = this.player;

    // Motion trail
    for (const tr of p.trail) {
      if (tr.alpha <= 0) continue;
      ctx.fillStyle = `rgba(44, 246, 255, ${tr.alpha * 0.25})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    const anchorX = p.x + p.w / 2;
    const anchorY = p.y + p.h;
    ctx.translate(anchorX, anchorY);
    ctx.scale(p.squashX, p.squashY);

    // Body (cyber runner sprite)
    ctx.shadowColor = "#2cf6ff";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#16264a";
    ctx.strokeStyle = "#2cf6ff";
    ctx.lineWidth = 2;
    this._roundRect(ctx, -p.w / 2, -p.h, p.w, p.h - 4, 6, true, true);

    // Glowing visor
    ctx.fillStyle = "#ff3e9d";
    const visorX = p.facing > 0 ? 1 : -11;
    this._roundRect(ctx, visorX, -p.h + 7, 10, 6, 3, true, false);

    // Animated feet
    const step = p.grounded ? Math.sin(p.runPhase) * 3.5 : 2;
    ctx.fillStyle = "#2cf6ff";
    ctx.fillRect(-8, -5 + (step > 0 ? -step * 0.4 : 0), 6, 5);
    ctx.fillRect(2, -5 + (step < 0 ? step * 0.4 : 0), 6, 5);

    ctx.restore();
  }

  _renderEffects(ctx) {
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.font = "800 12px Inter, sans-serif";
    ctx.textAlign = "center";
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  _roundRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }
}
