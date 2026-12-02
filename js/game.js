/* =========================================================
   合成大数字 · Merge to 2^63
   A small physics merge game — no external dependencies.
   ========================================================= */
(function startMergeBigNumbers() {
  "use strict";

  const C = window.MergeCore;
  if (!C) {
    console.error("MergeCore 未加载，游戏无法启动。");
    return;
  }

  const SAVE_KEY = "merge-big-numbers.save.v1";
  const FIXED_DT = 1 / 120;
  const GRAVITY = 1900;
  const MAX_SPEED = 1850;
  const MAX_BALLS = 180;
  const BALL_COLORS = [
    ["#607a8c", "#e2f4ff", "#152a36"],
    ["#1a8fac", "#c8f8ff", "#082e3c"],
    ["#178f78", "#baffea", "#052e28"],
    ["#78963c", "#f1ffbb", "#23320f"],
    ["#b3852d", "#fff0b2", "#39290b"],
    ["#c16b35", "#ffd5a7", "#3e210f"],
    ["#bb5264", "#ffc6cf", "#3b151d"],
    ["#9b4fa9", "#f2c6ff", "#2f1337"],
    ["#6f5ac2", "#dcd1ff", "#201844"],
    ["#4e76cb", "#cee1ff", "#112040"],
    ["#2c98b0", "#c6f6ff", "#0a2b37"],
    ["#3a9f76", "#c3ffe3", "#0a3022"],
    ["#aa9b3c", "#fff4b8", "#352e0a"],
    ["#bd8337", "#ffe0a7", "#3a270f"],
    ["#b45a5f", "#ffcdd1", "#371618"],
    ["#6b85a5", "#dceafb", "#152533"],
  ];
  const GOLD_MAX = ["#c29b35", "#fff5c3", "#4b3307"];
  const CELEBRATION_COLORS = ["#7dffe1", "#ffd675", "#a8f8af", "#ffffff", "#ff9a88"];

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reducedMotionQuery.matches;

  function byId(id) {
    return document.getElementById(id);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function safeInteger(value, fallback, min, max) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return fallback;
    return clamp(Math.trunc(numeric), min, max);
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function cssEscapeMultiply(hex, alpha) {
    const sanitized = String(hex).replace("#", "");
    const full = sanitized.length === 3
      ? sanitized.split("").map((char) => char + char).join("")
      : sanitized.padEnd(6, "0").slice(0, 6);
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function colorsFor(exp) {
    if (exp >= C.MAX_EXP) return GOLD_MAX;
    return BALL_COLORS[exp % BALL_COLORS.length];
  }

  function displayHtml(exp) {
    if (exp < 0) return "—";
    if (exp < 10) return String(2 ** exp);
    return `2<sup>${exp}</sup>`;
  }

  function displayText(exp) {
    if (exp < 0) return "—";
    if (exp < 10) return String(2 ** exp);
    return `2^${exp}`;
  }

  function compactScientific(exp) {
    const logarithm = exp * Math.log10(2);
    const exponent = Math.floor(logarithm);
    const mantissa = 10 ** (logarithm - exponent);
    return `${mantissa.toFixed(2)} × 10<sup>${exponent}</sup>`;
  }

  function valueSummaryHtml(exp) {
    if (exp < 0) return "—";
    if (exp < 10) return String(2 ** exp);
    if (exp <= 16) return `${displayHtml(exp)} <i>=</i> ${C.exactValue(exp)}`;
    return `${displayHtml(exp)} <i>≈</i> ${compactScientific(exp)}`;
  }

  function makeOrbGradient(exp) {
    const palette = colorsFor(exp);
    return `radial-gradient(circle at 30% 23%, ${palette[1]}, ${palette[0]} 54%, ${palette[2]} 100%)`;
  }

  function roundRectPath(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  function easeOutCubic(value) {
    return 1 - (1 - value) ** 3;
  }

  /* ---------------------------------------------------------
     DOM
     --------------------------------------------------------- */

  const el = {
    canvas: byId("gameCanvas"),
    arenaShell: byId("arenaShell"),
    emptyGuide: byId("emptyGuide"),
    staminaGate: byId("staminaGate"),
    staminaGateText: byId("staminaGateText"),
    comboFloat: byId("comboFloat"),
    comboFloatValue: byId("comboFloatValue"),
    heatFloat: byId("heatFloat"),
    heatPercent: byId("heatPercent"),
    heatFill: byId("heatFill"),
    gameFlash: byId("gameFlash"),
    gameFlashKicker: byId("gameFlashKicker"),
    gameFlashValue: byId("gameFlashValue"),
    launcherOrb: byId("launcherOrb"),
    launcherLevel: byId("launcherLevel"),
    scoreValue: byId("scoreValue"),
    comboValue: byId("comboValue"),
    bestValue: byId("bestValue"),
    staminaPill: byId("staminaPill"),
    staminaValue: byId("staminaValue"),
    staminaTail: byId("staminaTail"),
    soundBtn: byId("soundBtn"),
    helpBtn: byId("helpBtn"),
    mobileOrbBtn: byId("mobileOrbBtn"),
    mobileOrbTitle: byId("mobileOrbTitle"),
    mobileOrbSub: byId("mobileOrbSub"),
    mobilePopBtn: byId("mobilePopBtn"),
    mobilePopSub: byId("mobilePopSub"),
    mobilePopValue: byId("mobilePopValue"),
    dailyPanel: byId("dailyPanel"),
    megaOrb: byId("megaOrb"),
    megaOrbCta: byId("megaOrbCta"),
    megaOrbCopy: document.querySelector("#megaOrb .mega-orb-copy strong"),
    dailyNote: byId("dailyNote"),
    dailyStatus: byId("dailyStatus"),
    countdown: byId("countdown"),
    popupPanel: byId("popupPanel"),
    popLevelChip: byId("popLevelChip"),
    chargeDial: byId("chargeDial"),
    dialProgress: byId("dialProgress"),
    dialTicks: byId("dialTicks"),
    popOrbValue: byId("popOrbValue"),
    popPercent: byId("popPercent"),
    popValueLabel: byId("popValueLabel"),
    chargeText: byId("chargeText"),
    chargeFill: byId("chargeFill"),
    popBtn: byId("popBtn"),
    popButtonLabel: byId("popButtonLabel"),
    bigBest: byId("bigBest"),
    bigBestExact: byId("bigBestExact"),
    recordChip: byId("recordChip"),
    journeyTrack: byId("journeyTrack"),
    journeyTicks: byId("journeyTicks"),
    journeyFill: byId("journeyFill"),
    journeyHead: byId("journeyHead"),
    nextMilestone: byId("nextMilestone"),
    mergeCount: byId("mergeCount"),
    toastStack: byId("toastStack"),
    helpModal: byId("helpModal"),
    helpClose: byId("helpClose"),
    helpStart: byId("helpStart"),
    resetBtn: byId("resetBtn"),
    winModal: byId("winModal"),
    winContinue: byId("winContinue"),
    winStats: byId("winStats"),
    reactorState: byId("reactorState"),
    reactorStateText: byId("reactorStateText"),
  };

  const canvas = el.canvas;
  const context = canvas.getContext("2d");

  /* ---------------------------------------------------------
     Persistence
     --------------------------------------------------------- */

  function makeDefaultState() {
    return {
      version: C.SAVE_VERSION,
      stamina: C.STARTING_STAMINA,
      lastClaimDay: null,
      bestExp: -1,
      score: 0,
      merges: 0,
      launches: 0,
      pops: 0,
      charge: 0,
      sound: true,
      won: false,
      startedAt: Date.now(),
      balls: [],
    };
  }

  function sanitizeSavedBalls(rawBalls) {
    if (!Array.isArray(rawBalls)) return [];
    return rawBalls
      .filter((ball) => ball
        && Number.isInteger(ball.e)
        && ball.e >= 0
        && ball.e <= C.MAX_EXP
        && Number.isFinite(ball.x)
        && Number.isFinite(ball.y))
      .slice(0, MAX_BALLS)
      .map((ball) => ({
        e: ball.e,
        x: clamp(Number(ball.x), 0, 1),
        y: clamp(Number(ball.y), 0, 1),
        vx: clamp(Number(ball.vx) || 0, -3, 3),
        vy: clamp(Number(ball.vy) || 0, -3, 3),
      }));
  }

  function loadGame() {
    let raw = null;
    try {
      const stored = localStorage.getItem(SAVE_KEY);
      if (stored) raw = JSON.parse(stored);
    } catch (error) {
      console.warn("无法读取本地存档，将以临时进度游玩。", error);
    }

    if (!raw || raw.version !== C.SAVE_VERSION) {
      return {
        state: makeDefaultState(),
        savedBalls: [],
        isNew: true,
        storageAvailable: testStorage(),
      };
    }

    const defaults = makeDefaultState();
    const state = {
      ...defaults,
      stamina: safeInteger(raw.stamina, defaults.stamina, 0, 999999999),
      lastClaimDay: typeof raw.lastClaimDay === "string" ? raw.lastClaimDay : null,
      bestExp: safeInteger(raw.bestExp, -1, -1, C.MAX_EXP),
      score: safeInteger(raw.score, 0, 0, Number.MAX_SAFE_INTEGER),
      merges: safeInteger(raw.merges, 0, 0, Number.MAX_SAFE_INTEGER),
      launches: safeInteger(raw.launches, 0, 0, Number.MAX_SAFE_INTEGER),
      pops: safeInteger(raw.pops, 0, 0, Number.MAX_SAFE_INTEGER),
      charge: clamp(Number(raw.charge) || 0, 0, C.POP_CHARGE_MAX),
      sound: raw.sound !== false,
      won: Boolean(raw.won),
      startedAt: Number.isFinite(raw.startedAt) ? Number(raw.startedAt) : Date.now(),
      balls: [],
    };

    const savedBalls = sanitizeSavedBalls(raw.balls);
    if (savedBalls.length > 0) {
      state.bestExp = Math.max(state.bestExp, ...savedBalls.map((ball) => ball.e));
    }
    if (state.bestExp >= C.MAX_EXP) state.won = true;

    return {
      state,
      savedBalls,
      isNew: false,
      storageAvailable: testStorage(),
    };
  }

  function testStorage() {
    try {
      const key = `${SAVE_KEY}.test`;
      localStorage.setItem(key, "1");
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      return false;
    }
  }

  const loaded = loadGame();
  const state = loaded.state;
  let pendingSavedBalls = loaded.savedBalls;
  let currentDayKey = C.dayKey(new Date());
  let lastClockSecond = -1;
  let storageAvailable = loaded.storageAvailable;
  let resetInProgress = false;

  const view = {
    w: 0,
    h: 0,
    dpr: 1,
    chamber: { left: 12, right: 600, top: 70, bottom: 700 },
    dangerY: 150,
    baseRadius: 16,
    railY: 34,
    ready: false,
  };

  const world = {
    balls: [],
    particles: [],
    rings: [],
    floaters: [],
    motes: [],
    heat: 0,
    combo: 1,
    lastMergeAt: -9999,
    lastFrame: 0,
    accumulator: 0,
    shake: 0,
    recoil: 0,
    launchFlash: 0,
    launchFlashX: 0,
    aimX: 300,
    pointerInside: false,
    hasRestored: false,
    hasEverLaunched: persistedHasBalls(loaded.savedBalls),
    showAimUntil: 0,
    lastHeatShown: -1,
    lastHeatClass: "",
    lastComboShown: 1,
    popFlash: 0,
    popFlashX: 0,
  };

  function persistedHasBalls(savedBalls) {
    return Array.isArray(savedBalls) && savedBalls.length > 0;
  }

  function serializeBalls() {
    if (!view.w || !view.h) return [];
    return world.balls
      .filter((ball) => !ball.dead && Number.isFinite(ball.x) && Number.isFinite(ball.y))
      .slice(0, MAX_BALLS)
      .map((ball) => ({
        e: ball.e,
        x: Number((ball.x / view.w).toFixed(5)),
        y: Number((ball.y / view.h).toFixed(5)),
        vx: Number((ball.vx / view.w).toFixed(5)),
        vy: Number((ball.vy / view.h).toFixed(5)),
      }));
  }

  let saveTimer = null;

  function scheduleSave(delay = 450) {
    if (!storageAvailable) return;
    if (saveTimer) return;
    saveTimer = window.setTimeout(() => {
      saveTimer = null;
      persistNow();
    }, delay);
  }

  function persistNow() {
    if (resetInProgress || !storageAvailable || !view.ready) return;
    try {
      const data = {
        version: C.SAVE_VERSION,
        stamina: state.stamina,
        lastClaimDay: state.lastClaimDay,
        bestExp: state.bestExp,
        score: state.score,
        merges: state.merges,
        launches: state.launches,
        pops: state.pops,
        charge: state.charge,
        sound: state.sound,
        won: state.won,
        startedAt: state.startedAt,
        balls: serializeBalls(),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (error) {
      storageAvailable = false;
      console.warn("存档写入失败，后续进度只保留在当前页面。", error);
    }
  }

  /* ---------------------------------------------------------
     Audio
     --------------------------------------------------------- */

  class SoundEngine {
    constructor(enabled) {
      this.enabled = Boolean(enabled);
      this.context = null;
      this.master = null;
      this.noiseBuffer = null;
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      if (!this.enabled) {
        if (this.master && this.context) {
          this.master.gain.setTargetAtTime(0.0001, this.context.currentTime, 0.02);
        }
      } else if (this.context) {
        this.unlock();
      }
    }

    ensure() {
      if (!this.enabled) return null;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!this.context) {
        try {
          this.context = new AudioContextClass();
          this.master = this.context.createGain();
          this.master.gain.value = 0.52;
          this.master.connect(this.context.destination);
        } catch (error) {
          return null;
        }
      }
      if (this.context.state === "suspended") {
        this.context.resume().catch(() => {});
      }
      if (this.master && this.enabled) {
        this.master.gain.setTargetAtTime(0.52, this.context.currentTime, 0.015);
      }
      return this.context;
    }

    unlock() {
      if (!this.enabled) return;
      this.ensure();
    }

    tone(frequency, duration, options = {}) {
      if (!this.enabled) return;
      const audio = this.ensure();
      if (!audio) return;
      const {
        type = "sine",
        volume = 0.04,
        delay = 0,
        endFrequency = null,
        attack = 0.006,
        release = 0.08,
      } = options;
      const start = audio.currentTime + delay;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(Math.max(20, frequency), start);
      if (endFrequency) {
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + Math.min(attack, duration * 0.4));
      gain.gain.setValueAtTime(volume, start + Math.max(attack, duration - release));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.03);
    }

    noise(duration, volume, filterFrequency, options = {}) {
      if (!this.enabled) return;
      const audio = this.ensure();
      if (!audio) return;
      if (!this.noiseBuffer) {
        const length = Math.floor(audio.sampleRate * 0.5);
        const buffer = audio.createBuffer(1, length, audio.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      const delay = options.delay || 0;
      const start = audio.currentTime + delay;
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      const filter = audio.createBiquadFilter();
      source.buffer = this.noiseBuffer;
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(filterFrequency, start);
      filter.Q.value = options.q || 0.8;
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      source.start(start);
      source.stop(start + duration + 0.02);
    }

    launch() {
      this.noise(0.08, 0.022, 800, { q: 1.2 });
      this.tone(300, 0.075, { type: "sine", volume: 0.025, endFrequency: 170 });
    }

    merge(exp, combo) {
      const scale = [0, 2, 4, 7, 9];
      const octave = Math.min(2, Math.floor(exp / 18));
      const semitone = scale[(exp + combo) % scale.length] + octave * 12;
      const frequency = 261.63 * (2 ** (semitone / 12)) * (1 + Math.min(8, combo) * 0.008);
      this.tone(frequency, 0.22, { type: "triangle", volume: 0.035 });
      this.tone(frequency * 2.005, 0.13, { type: "sine", volume: 0.015, delay: 0.015 });
      if (exp >= 40) {
        this.tone(frequency * 0.5, 0.45, { type: "sine", volume: 0.025 });
      }
    }

    chargeReady() {
      this.tone(587.33, 0.15, { type: "sine", volume: 0.035 });
      this.tone(880, 0.28, { type: "sine", volume: 0.03, delay: 0.08 });
      this.tone(1174.66, 0.32, { type: "sine", volume: 0.024, delay: 0.16 });
    }

    pop() {
      this.noise(0.12, 0.035, 520, { q: 0.8 });
      this.tone(170, 0.36, { type: "sine", volume: 0.06, endFrequency: 620 });
      this.tone(660, 0.18, { type: "triangle", volume: 0.03, delay: 0.08, endFrequency: 880 });
    }

    claim() {
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        this.tone(frequency, 0.45, {
          type: "sine",
          volume: 0.04,
          delay: index * 0.075,
        });
        this.tone(frequency * 2, 0.2, {
          type: "sine",
          volume: 0.012,
          delay: index * 0.075 + 0.01,
        });
      });
      this.noise(0.3, 0.012, 3000, { delay: 0.1 });
    }

    upgrade() {
      this.tone(392, 0.25, { type: "triangle", volume: 0.035 });
      this.tone(523.25, 0.3, { type: "triangle", volume: 0.035, delay: 0.09 });
      this.tone(784, 0.5, { type: "sine", volume: 0.03, delay: 0.18 });
    }

    overload() {
      this.noise(0.55, 0.04, 240, { q: 0.5 });
      this.tone(130, 0.45, { type: "sawtooth", volume: 0.018, endFrequency: 55 });
    }

    error() {
      this.tone(190, 0.13, { type: "triangle", volume: 0.02, endFrequency: 140 });
    }

    win() {
      const notes = [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => {
        this.tone(frequency, 1.4, {
          type: "sine",
          volume: 0.038,
          delay: index * 0.12,
        });
      });
      this.noise(1.1, 0.018, 4200, { delay: 0.3 });
    }
  }

  const sound = new SoundEngine(state.sound);

  /* ---------------------------------------------------------
     Clock, daily stamina ball
     --------------------------------------------------------- */

  function isDailyAvailable(now = new Date()) {
    return C.isDailyReady(state.lastClaimDay, now);
  }

  function formatStamina(value) {
    return Number(value).toLocaleString("zh-CN");
  }

  function refreshDailyUI() {
    const now = new Date();
    const available = isDailyAvailable(now);
    el.dailyPanel.classList.toggle("is-ready", available);
    el.dailyPanel.classList.toggle("is-claimed", !available);
    el.megaOrb.disabled = !available;
    el.megaOrb.setAttribute(
      "aria-label",
      available ? "点击领取今日 1024 体力" : "今日体力球已领取，明天零点刷新"
    );
    el.megaOrbCta.textContent = available ? "点击领取" : "明日再来";
    if (el.megaOrbCopy) {
      el.megaOrbCopy.textContent = available ? "+1024" : "已领取";
    }
    el.dailyStatus.textContent = available ? "今日可领取" : "今日已领取";
    el.dailyNote.textContent = available
      ? "今天的巨大体力球正在发光，点它一下。"
      : "今天的体力已入账。明天 0:00，它会再次充满。";
    el.staminaPill.classList.toggle("is-claimable", available);
    el.staminaTail.textContent = available ? "今日可领 +1024" : "每日 +1024";

    const countdown = C.formatCountdown(C.msUntilNextMidnight(now));
    el.countdown.textContent = countdown;

    if (el.mobileOrbBtn) {
      el.mobileOrbBtn.classList.toggle("is-claimed", !available);
      el.mobileOrbBtn.disabled = !available;
      el.mobileOrbTitle.textContent = available ? "领取体力球" : "今日已领取";
      el.mobileOrbSub.textContent = available ? "点击领取 +1024 体力" : "明日 0:00 刷新体力球";
    }

    updateStaminaGate();
  }

  function updateStaminaGate() {
    if (state.stamina >= 1) {
      el.staminaGate.classList.remove("is-visible");
      return;
    }
    el.staminaGate.classList.add("is-visible");
    const available = isDailyAvailable();
    if (available) {
      el.staminaGateText.textContent = "巨大体力球还在，先领取 1024 体力";
    } else {
      el.staminaGateText.textContent = `下一枚体力球将在 ${C.formatCountdown(C.msUntilNextMidnight(new Date()))} 后刷新`;
    }
  }

  function clockTick(force = false) {
    const now = new Date();
    const second = Math.floor(now.getTime() / 1000);
    if (!force && second === lastClockSecond) return;
    lastClockSecond = second;

    const countdownText = C.formatCountdown(C.msUntilNextMidnight(now));
    el.countdown.textContent = countdownText;
    if (state.stamina < 1) updateStaminaGate();

    const today = C.dayKey(now);
    if (today !== currentDayKey) {
      currentDayKey = today;
      const available = isDailyAvailable(now);
      refreshDailyUI();
      if (available) {
        showToast("新的一天 · 巨大体力球已刷新，点击领取 1024 体力", {
          type: "gold",
          icon: "✦",
          duration: 4200,
        });
        sound.chargeReady();
      }
    }
  }

  function claimDaily(sourceElement) {
    const now = new Date();
    if (!isDailyAvailable(now)) {
      pulseElement(el.dailyPanel, "is-nudged");
      showToast("今天的体力球已经领取过了，明天 0:00 再来", {
        type: "info",
        icon: "◷",
        duration: 2600,
      });
      return;
    }

    state.stamina += C.DAILY_GRANT;
    state.lastClaimDay = C.dayKey(now);
    refreshAllUI();
    updateAimCursor();
    el.staminaPill.classList.remove("is-flashing");
    void el.staminaPill.offsetWidth;
    el.staminaPill.classList.add("is-flashing");
    el.dailyPanel.classList.add("is-bursting");
    el.megaOrb.classList.add("is-bursting");
    window.setTimeout(() => {
      el.dailyPanel.classList.remove("is-bursting");
      el.megaOrb.classList.remove("is-bursting");
    }, 800);

    if (sourceElement) {
      createDomBurst(sourceElement, CELEBRATION_COLORS, 26, 1.06);
    }

    sound.claim();
    showToast("领取成功 · 体力 <b>+1,024</b>", {
      type: "gold",
      icon: "⚡",
      duration: 3200,
    });
    persistNow();
  }

  /* ---------------------------------------------------------
     UI refreshes
     --------------------------------------------------------- */

  function refreshAllUI() {
    refreshDailyUI();
    refreshStaminaUI();
    refreshLauncherUI();
    refreshStatsUI();
    refreshChargeUI();
    refreshJourneyUI();
    refreshSoundUI();
    updateStaminaGate();
  }

  function refreshStaminaUI() {
    el.staminaValue.textContent = formatStamina(state.stamina);
    el.staminaTail.textContent = isDailyAvailable() ? "今日可领 +1024" : "每日 +1024";
  }

  function refreshLauncherUI() {
    const exp = C.launchExpFor(state.bestExp);
    el.launcherOrb.innerHTML = exp >= 10 ? `2<sup>${exp}</sup>` : String(2 ** exp);
    el.launcherOrb.classList.toggle("is-wide", exp >= 10);
    el.launcherOrb.style.background = makeOrbGradient(exp);
    const palette = colorsFor(exp);
    el.launcherOrb.style.borderColor = cssEscapeMultiply(palette[1], 0.48);
    el.launcherLevel.textContent = `Lv.${exp} · ${displayText(exp)}`;
    el.bestValue.innerHTML = state.bestExp < 0 ? "—" : displayHtml(state.bestExp);
    el.bestValue.title = state.bestExp < 0 ? "尚未合成数字" : C.exactValue(state.bestExp);
  }

  function refreshStatsUI() {
    el.scoreValue.textContent = Number(state.score).toLocaleString("zh-CN");
    el.comboValue.textContent = `×${world.combo}`;
    el.mergeCount.textContent = Number(state.merges).toLocaleString("zh-CN");
  }

  function refreshChargeUI() {
    const charge = clamp(Number(state.charge) || 0, 0, C.POP_CHARGE_MAX);
    const percent = Math.round(charge);
    const ready = charge >= C.POP_CHARGE_MAX;
    const launchExp = C.launchExpFor(state.bestExp);
    const popupExp = C.popupExpFor(launchExp);
    const circumference = 351.86;

    el.popupPanel.classList.toggle("is-ready", ready);
    el.chargeDial.classList.toggle("is-ready", ready);
    el.dialProgress.style.strokeDashoffset = String(circumference * (1 - charge / C.POP_CHARGE_MAX));
    el.chargeFill.style.width = `${charge}%`;
    el.chargeText.textContent = `${percent} / 100`;
    el.popPercent.textContent = `${percent}%`;
    el.popBtn.disabled = !ready;
    el.popButtonLabel.textContent = ready ? "弹出数字" : "蓄能中";
    el.popLevelChip.innerHTML = displayHtml(popupExp);
    el.popOrbValue.innerHTML = displayText(popupExp);
    el.popOrbValue.classList.toggle("is-wide", popupExp >= 10);
    el.popValueLabel.innerHTML = valueSummaryHtml(popupExp);
    el.popBtn.setAttribute("aria-label", ready ? `弹出数字 ${displayText(popupExp)}` : "弹出型数字发射器正在蓄能");

    if (el.mobilePopBtn) {
      el.mobilePopBtn.disabled = !ready;
      el.mobilePopBtn.classList.toggle("is-ready", ready);
      el.mobilePopSub.textContent = ready ? "已就绪 · 点击弹出" : `充能 ${percent}%`;
      el.mobilePopValue.textContent = popupExp >= 10
        ? `2${C.superscript(popupExp)}`
        : String(2 ** popupExp);
      el.mobilePopValue.title = displayText(popupExp);
    }
  }

  function recordLabel(bestExp) {
    if (bestExp < 0) return "等待启程";
    if (bestExp >= C.MAX_EXP) return "极限抵达";
    if (bestExp >= 55) return "逼近极限";
    if (bestExp >= 45) return "深空数字";
    if (bestExp >= 35) return "指数攀升";
    if (bestExp >= 25) return "越过山巅";
    if (bestExp >= 15) return "数字增殖";
    if (bestExp >= 8) return "初入炉心";
    return "刚刚启程";
  }

  function refreshJourneyUI() {
    const best = state.bestExp;
    const percent = C.progressPercent(best);
    el.bigBest.innerHTML = best < 0 ? "—" : displayHtml(best);
    el.bigBest.title = best < 0 ? "还没有开始" : C.exactValue(best);
    el.bigBestExact.innerHTML = best < 0
      ? "从 1 开始，一步步走向 2<sup>63</sup>"
      : C.exactValue(best);
    el.journeyFill.style.width = `${percent}%`;
    el.journeyHead.style.left = `${percent}%`;
    el.journeyTrack.setAttribute("aria-valuenow", String(Math.max(0, best)));
    el.journeyTrack.setAttribute("aria-valuetext", best < 0 ? "尚未开始" : `最高数字 ${displayText(best)}，进度 ${Math.round(percent)}%`);
    el.recordChip.textContent = recordLabel(best);
    el.recordChip.classList.toggle("is-active", best >= 0);

    const next = C.nextMilestone(best);
    if (best >= C.MAX_EXP) {
      el.nextMilestone.textContent = "MAX";
    } else {
      el.nextMilestone.innerHTML = displayHtml(next);
    }
    el.mergeCount.textContent = Number(state.merges).toLocaleString("zh-CN");
    refreshJourneyBestPulse();
  }

  let lastBestForPulse = state.bestExp;

  function refreshJourneyBestPulse() {
    if (state.bestExp > lastBestForPulse) {
      pulseElement(el.bigBest, "is-bumping");
      pulseElement(el.bestValue, "is-bumping");
    }
    lastBestForPulse = state.bestExp;
  }

  function refreshSoundUI() {
    el.soundBtn.classList.toggle("is-on", state.sound);
    el.soundBtn.classList.toggle("is-off", !state.sound);
    el.soundBtn.setAttribute("aria-label", state.sound ? "关闭音效" : "开启音效");
    el.soundBtn.title = state.sound ? "音效：开" : "音效：关";
  }

  function pulseElement(element, className, duration = 560) {
    if (!element) return;
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    window.setTimeout(() => element.classList.remove(className), duration);
  }

  function updateComboUI(force = false) {
    if (!force && world.combo === world.lastComboShown) return;
    world.lastComboShown = world.combo;
    el.comboValue.textContent = `×${world.combo}`;
    if (world.combo >= 2) {
      el.comboFloatValue.textContent = String(world.combo);
      el.comboFloat.classList.add("is-active");
      pulseElement(el.comboFloat, "is-bumping", 380);
    } else {
      el.comboFloat.classList.remove("is-active");
    }
  }

  function updateHeatUI() {
    const rounded = Math.round(world.heat);
    if (rounded === world.lastHeatShown) return;
    world.lastHeatShown = rounded;
    el.heatPercent.textContent = `${rounded}%`;
    el.heatFill.style.width = `${rounded}%`;
    const visible = world.heat > 3;
    el.heatFloat.classList.toggle("is-visible", visible);
    el.heatFloat.classList.toggle("is-critical", world.heat > 64);
    const stateClass = world.heat > 64 ? "is-danger" : world.heat > 24 ? "is-warning" : "";
    if (stateClass !== world.lastHeatClass) {
      el.reactorState.classList.remove("is-warning", "is-danger");
      if (stateClass) el.reactorState.classList.add(stateClass);
      world.lastHeatClass = stateClass;
    }
    if (world.heat > 64) {
      el.reactorStateText.textContent = "炉压过载 · 自动排障准备中";
    } else if (world.heat > 24) {
      el.reactorStateText.textContent = "数字堆叠升高 · 小心炉压";
    } else if (world.heat > 3) {
      el.reactorStateText.textContent = "炉压微升";
    } else {
      el.reactorStateText.textContent = "反应炉稳定";
    }
  }

  function showGameFlash(kicker, valueHtml, gold = false) {
    el.gameFlashKicker.textContent = kicker;
    el.gameFlashValue.innerHTML = valueHtml;
    el.gameFlash.classList.toggle("is-gold", gold);
    el.gameFlash.classList.remove("is-showing");
    void el.gameFlash.offsetWidth;
    el.gameFlash.classList.add("is-showing");
  }

  function showToast(message, options = {}) {
    if (!el.toastStack) return;
    const { type = "info", icon = "·", duration = 2800 } = options;
    const toast = document.createElement("div");
    toast.className = `toast${type === "gold" ? " toast--gold" : ""}${type === "danger" ? " toast--danger" : ""}`;
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-text">${message}</span>`;
    el.toastStack.appendChild(toast);
    while (el.toastStack.children.length > 3) {
      el.toastStack.firstElementChild.remove();
    }
    window.setTimeout(() => {
      if (!toast.isConnected) return;
      toast.classList.add("is-leaving");
      window.setTimeout(() => toast.remove(), 240);
    }, duration);
  }

  function createDomBurst(element, colors, count = 22, force = 1) {
    if (!element || reduceMotion) return;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const layer = document.createElement("div");
    layer.className = "burst-layer";
    const originX = rect.left + rect.width * 0.5;
    const originY = rect.top + rect.height * 0.48;
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement("i");
      const angle = randomBetween(0, Math.PI * 2);
      const distance = randomBetween(38, 142) * force;
      const size = randomBetween(2, 6);
      const color = colors[Math.floor(Math.random() * colors.length)];
      particle.style.left = `${originX}px`;
      particle.style.top = `${originY}px`;
      particle.style.width = `${size}px`;
      particle.style.height = `${size}px`;
      particle.style.background = color;
      particle.style.boxShadow = `0 0 8px ${cssEscapeMultiply(color, 0.5)}`;
      particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
      particle.style.setProperty("--dy", `${Math.sin(angle) * distance - 24}px`);
      particle.style.setProperty("--delay", `${randomBetween(0, 80)}ms`);
      layer.appendChild(particle);
    }
    document.body.appendChild(layer);
    window.setTimeout(() => layer.remove(), 1100);
  }

  /* ---------------------------------------------------------
     Canvas geometry and restore
     --------------------------------------------------------- */

  function radiusFor(exp) {
    return view.baseRadius * (1 + 1.8 * Math.sqrt(clamp(exp, 0, C.MAX_EXP) / C.MAX_EXP));
  }

  function computeGeometry(oldW, oldH) {
    const w = view.w;
    const h = view.h;
    view.railY = clamp(h * 0.052, 26, 42);
    view.chamber = {
      left: 12,
      right: w - 12,
      top: Math.max(58, view.railY + 28),
      bottom: h - 11,
    };
    view.dangerY = view.chamber.top + clamp(h * 0.11, 48, 82);
    view.baseRadius = clamp(Math.min(w, h) * 0.032, 11, 19);

    if (oldW > 0 && oldH > 0 && world.balls.length > 0) {
      const rx = w / oldW;
      const ry = h / oldH;
      for (const ball of world.balls) {
        ball.x *= rx;
        ball.y *= ry;
        ball.vx *= rx;
        ball.vy *= ry;
        ball.r = radiusFor(ball.e);
        clampBallToChamber(ball);
      }
      world.aimX = clamp(world.aimX * rx, view.chamber.left + 20, view.chamber.right - 20);
    } else {
      world.aimX = w * 0.5;
    }

    createMotes();
  }

  function resizeCanvas() {
    const rect = el.arenaShell.getBoundingClientRect();
    const width = Math.max(260, Math.round(rect.width || el.arenaShell.clientWidth || 320));
    const height = Math.max(320, Math.round(rect.height || el.arenaShell.clientHeight || 460));
    if (width === view.w && height === view.h && view.ready) return;

    const oldW = view.w;
    const oldH = view.h;
    view.w = width;
    view.h = height;
    view.dpr = clamp(window.devicePixelRatio || 1, 1, 2.5);
    view.ready = true;

    canvas.width = Math.max(1, Math.round(width * view.dpr));
    canvas.height = Math.max(1, Math.round(height * view.dpr));
    context.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    computeGeometry(oldW, oldH);

    if (!world.hasRestored && pendingSavedBalls.length > 0) {
      restoreSavedBalls();
    }
    world.hasRestored = true;

    el.emptyGuide.classList.toggle("is-hidden", world.balls.length > 0 || world.hasEverLaunched);
    updateAimCursor();
  }

  function restoreSavedBalls() {
    const rawBalls = pendingSavedBalls;
    pendingSavedBalls = [];
    world.balls = [];
    for (const raw of rawBalls) {
      const radius = radiusFor(raw.e);
      const ball = {
        id: nextBallId(),
        e: raw.e,
        x: clamp(raw.x * view.w, view.chamber.left + radius, view.chamber.right - radius),
        y: clamp(raw.y * view.h, view.chamber.top + radius, view.chamber.bottom - radius),
        vx: raw.vx * view.w,
        vy: raw.vy * view.h,
        r: radius,
        age: 1.2,
        dead: false,
        mergeGlow: 0,
      };
      world.balls.push(ball);
    }
    if (world.balls.length > 0) {
      world.hasEverLaunched = true;
      el.emptyGuide.classList.add("is-hidden");
    }
    if (state.bestExp < 0 && world.balls.length > 0) {
      state.bestExp = Math.max(...world.balls.map((ball) => ball.e));
    }
    // Restored numbers count as the current generation; do not animate a false record.
    lastBestForPulse = state.bestExp;
  }

  function createMotes() {
    world.motes = [];
    if (reduceMotion) return;
    const count = Math.round(clamp(view.w * view.h / 36000, 12, 34));
    for (let i = 0; i < count; i += 1) {
      world.motes.push({
        x: randomBetween(view.chamber.left + 8, view.chamber.right - 8),
        y: randomBetween(view.chamber.top + 6, view.chamber.bottom - 10),
        r: randomBetween(0.45, 1.55),
        speed: randomBetween(2.5, 9),
        alpha: randomBetween(0.08, 0.32),
        phase: randomBetween(0, Math.PI * 2),
      });
    }
  }

  function clampBallToChamber(ball) {
    ball.x = clamp(ball.x, view.chamber.left + ball.r, view.chamber.right - ball.r);
    ball.y = clamp(ball.y, view.chamber.top + ball.r, view.chamber.bottom - ball.r);
  }

  /* ---------------------------------------------------------
     Game actions
     --------------------------------------------------------- */

  let ballCounter = 0;

  function nextBallId() {
    ballCounter += 1;
    return ballCounter;
  }

  function launchExponent() {
    return C.launchExpFor(state.bestExp);
  }

  function popupExponent() {
    return C.popupExpFor(launchExponent());
  }

  function canLaunch() {
    return state.stamina >= C.LAUNCH_COST && !isModalOpen();
  }

  function launchBall(pointerX) {
    if (isModalOpen()) return false;
    if (pointerX !== undefined && Number.isFinite(pointerX)) {
      world.aimX = clamp(pointerX, view.chamber.left + 14, view.chamber.right - 14);
    }
    if (!canLaunch()) {
      if (state.stamina < 1) {
        if (isDailyAvailable()) {
          showToast("体力不足了，今日巨大体力球还在，点它领取 1024 体力", {
            type: "gold",
            icon: "⚡",
            duration: 2600,
          });
          pulseElement(el.megaOrb, "is-nudged");
        } else {
          showToast("体力不足，明天 0:00 体力球刷新后继续", {
            type: "info",
            icon: "◷",
            duration: 2500,
          });
        }
        updateStaminaGate();
        sound.error();
      }
      return false;
    }

    const exp = launchExponent();
    const radius = radiusFor(exp);
    const x = clamp(world.aimX, view.chamber.left + radius + 1, view.chamber.right - radius - 1);
    const y = view.chamber.top + radius + 2;
    state.stamina -= C.LAUNCH_COST;
    state.launches += 1;
    pushBall({
      e: exp,
      x,
      y,
      vx: randomBetween(-14, 14),
      vy: 115,
      age: 0,
    });
    openEmptyGuide();
    world.recoil = 1;
    world.launchFlash = 1;
    world.launchFlashX = x;
    world.showAimUntil = performance.now() + 900;
    el.staminaGate.classList.remove("is-visible");
    refreshStaminaUI();
    updateStaminaGate();
    updateAimCursor();
    sound.launch();
    spawnLaunchParticles(x, exp);
    scheduleSave(600);
    return true;
  }

  function triggerPopup() {
    if (isModalOpen()) return false;
    if (state.charge < C.POP_CHARGE_MAX) {
      showToast(`弹出器充能 ${Math.round(state.charge)} / 100，继续合成来蓄能`, {
        type: "info",
        icon: "↥",
        duration: 2200,
      });
      sound.error();
      pulseElement(el.popupPanel, "is-nudged");
      return false;
    }
    const exp = popupExponent();
    state.charge = 0;
    state.pops += 1;
    const radius = radiusFor(exp);
    const availableWidth = view.chamber.right - view.chamber.left;
    const x = randomBetween(
      view.chamber.left + radius + availableWidth * 0.12,
      view.chamber.right - radius - availableWidth * 0.12
    );
    pushBall({
      e: exp,
      x,
      y: view.chamber.top + radius + 2,
      vx: randomBetween(-32, 32),
      vy: 110,
      age: 0,
    });
    registerRecord(exp, "popup");
    world.popFlash = 1;
    world.popFlashX = x;
    world.shake = Math.max(world.shake, 3.5);
    world.showAimUntil = performance.now() + 850;
    openEmptyGuide();
    refreshChargeUI();
    refreshLauncherUI();
    refreshStatsUI();
    showGameFlash("弹出数字", displayHtml(exp), true);
    spawnBurstAt(x, view.chamber.top + 18, exp, 24);
    sound.pop();
    scheduleSave(250);
    return true;
  }

  function openEmptyGuide() {
    world.hasEverLaunched = true;
    el.emptyGuide.classList.add("is-hidden");
  }

  function pushBall(options) {
    if (world.balls.length >= MAX_BALLS) {
      pruneBallsForSpace(4);
    }
    const exp = clamp(Math.trunc(options.e), 0, C.MAX_EXP);
    const radius = radiusFor(exp);
    const ball = {
      id: nextBallId(),
      e: exp,
      x: clamp(options.x, view.chamber.left + radius, view.chamber.right - radius),
      y: clamp(options.y, view.chamber.top + radius, view.chamber.bottom - radius),
      vx: Number.isFinite(options.vx) ? options.vx : 0,
      vy: Number.isFinite(options.vy) ? options.vy : 0,
      r: radius,
      age: Number.isFinite(options.age) ? options.age : 0,
      dead: false,
      mergeGlow: 0,
    };
    world.balls.push(ball);
    return ball;
  }

  function registerRecord(exp, source) {
    if (exp <= state.bestExp) return false;
    const previousBest = state.bestExp;
    const previousLaunch = launchExponent();
    state.bestExp = exp;
    const newLaunch = launchExponent();
    refreshLauncherUI();
    refreshChargeUI();
    refreshJourneyUI();
    refreshStatsUI();

    if (newLaunch > previousLaunch) {
      world.shake = Math.max(world.shake, 3);
      showGameFlash("发射器升级", displayHtml(newLaunch), true);
      sound.upgrade();
    } else if (source === "merge" && exp >= 4) {
      showGameFlash("新纪录", displayHtml(exp), exp >= 20);
    }

    if ([10, 20, 30, 40, 50, 60].includes(exp)) {
      showToast(`里程碑 · 数字抵达 ${displayText(exp)}`, {
        type: "gold",
        icon: "✦",
        duration: 2800,
      });
    }
    if (exp >= C.MAX_EXP) {
      triggerWin();
    }
    return previousBest < exp;
  }

  /* ---------------------------------------------------------
     Physics
     --------------------------------------------------------- */

  function constrainBall(ball) {
    const c = view.chamber;
    if (!Number.isFinite(ball.x) || !Number.isFinite(ball.y)) {
      ball.x = (c.left + c.right) / 2;
      ball.y = c.top + 80;
      ball.vx = 0;
      ball.vy = 0;
    }
    if (ball.x - ball.r < c.left) {
      ball.x = c.left + ball.r;
      if (ball.vx < 0) ball.vx = -ball.vx * 0.24;
    } else if (ball.x + ball.r > c.right) {
      ball.x = c.right - ball.r;
      if (ball.vx > 0) ball.vx = -ball.vx * 0.24;
    }
    if (ball.y - ball.r < c.top) {
      ball.y = c.top + ball.r;
      if (ball.vy < 0) ball.vy = -ball.vy * 0.16;
    } else if (ball.y + ball.r > c.bottom) {
      ball.y = c.bottom - ball.r;
      if (ball.vy > 0) {
        ball.vy = -ball.vy * 0.16;
        if (Math.abs(ball.vy) < 34) ball.vy = 0;
      }
      ball.vx *= 0.965;
    }
  }

  function resolveCollision(a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const minDistance = a.r + b.r;
    if (Math.abs(dx) > minDistance || Math.abs(dy) > minDistance) return;
    let distanceSq = dx * dx + dy * dy;
    if (distanceSq >= minDistance * minDistance) return;
    if (distanceSq < 0.0001) {
      distanceSq = 0.0001;
    }
    const distance = Math.sqrt(distanceSq);
    const nx = dx / distance || (Math.random() - 0.5);
    const ny = dy / distance || 0.02;
    const overlap = minDistance - distance;
    const massA = Math.max(1, a.r * a.r);
    const massB = Math.max(1, b.r * b.r);
    const invA = 1 / massA;
    const invB = 1 / massB;
    const inverseTotal = invA + invB;
    const correction = (overlap * 0.9) / inverseTotal;
    a.x -= nx * correction * invA;
    a.y -= ny * correction * invA;
    b.x += nx * correction * invB;
    b.y += ny * correction * invB;

    const rvx = b.vx - a.vx;
    const rvy = b.vy - a.vy;
    const velocityAlongNormal = rvx * nx + rvy * ny;
    if (velocityAlongNormal < 0) {
      const restitution = 0.13;
      const impulse = (-(1 + restitution) * velocityAlongNormal) / inverseTotal;
      a.vx -= nx * impulse * invA;
      a.vy -= ny * impulse * invA;
      b.vx += nx * impulse * invB;
      b.vy += ny * impulse * invB;

      const tx = -ny;
      const ty = nx;
      const tangentVelocity = rvx * tx + rvy * ty;
      const frictionImpulse = (-tangentVelocity / inverseTotal) * 0.075;
      a.vx -= tx * frictionImpulse * invA;
      a.vy -= ty * frictionImpulse * invA;
      b.vx += tx * frictionImpulse * invB;
      b.vy += ty * frictionImpulse * invB;
    }
  }

  function physicsStep(dt) {
    if (world.balls.length === 0) return;
    const balls = world.balls;
    const count = balls.length;

    for (let i = 0; i < count; i += 1) {
      const ball = balls[i];
      if (ball.dead) continue;
      ball.age += dt;
      ball.vy += GRAVITY * dt;
      ball.vx *= 0.9985;
      ball.vy *= 0.999;
      if (ball.vx > MAX_SPEED) ball.vx = MAX_SPEED;
      if (ball.vx < -MAX_SPEED) ball.vx = -MAX_SPEED;
      if (ball.vy > MAX_SPEED) ball.vy = MAX_SPEED;
      if (ball.vy < -MAX_SPEED) ball.vy = -MAX_SPEED;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.mergeGlow = Math.max(0, ball.mergeGlow - dt * 2.8);
    }

    for (let pass = 0; pass < 3; pass += 1) {
      for (let i = 0; i < count; i += 1) {
        const a = balls[i];
        if (a.dead) continue;
        for (let j = i + 1; j < count; j += 1) {
          const b = balls[j];
          if (b.dead) continue;
          resolveCollision(a, b);
        }
      }
      for (let i = 0; i < count; i += 1) {
        if (!balls[i].dead) constrainBall(balls[i]);
      }
    }

    // Merge equal numbers after resolution, using the post-collision distance.
    for (let i = 0; i < count; i += 1) {
      const a = balls[i];
      if (a.dead) continue;
      for (let j = i + 1; j < count; j += 1) {
        const b = balls[j];
        if (b.dead) continue;
        if (a.e !== b.e || a.e >= C.MAX_EXP) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const threshold = a.r + b.r + 2.2;
        if (dx * dx + dy * dy <= threshold * threshold) {
          a.dead = true;
          b.dead = true;
          mergeBalls(a, b);
          break;
        }
      }
    }

    if (world.balls.some((ball) => ball.dead)) {
      world.balls = world.balls.filter((ball) => !ball.dead);
    }

    if (world.balls.length > MAX_BALLS) {
      pruneBallsForSpace(world.balls.length - MAX_BALLS);
    }
  }

  function mergeBalls(a, b) {
    const resultExp = Math.min(C.MAX_EXP, a.e + 1);
    const now = performance.now();
    world.combo = now - world.lastMergeAt <= C.COMBO_WINDOW_MS
      ? Math.min(99, world.combo + 1)
      : 1;
    world.lastMergeAt = now;
    const scoreGain = C.mergeScore(resultExp, world.combo);
    const chargeGain = C.mergeCharge(world.combo);
    const previousCharge = state.charge;
    state.score += scoreGain;
    state.merges += 1;
    state.charge = Math.min(C.POP_CHARGE_MAX, state.charge + chargeGain);

    const x = (a.x + b.x) * 0.5;
    const y = (a.y + b.y) * 0.5;
    const vx = (a.vx + b.vx) * 0.22;
    const vy = Math.min(a.vy, b.vy) * 0.18 - 32;
    const merged = pushBall({
      e: resultExp,
      x,
      y,
      vx,
      vy,
      age: 0.03,
    });
    merged.mergeGlow = 1;
    merged.bornAt = now;

    world.shake = Math.max(world.shake, clamp(0.8 + resultExp * 0.12 + world.combo * 0.18, 1, 7));
    updateComboUI(true);
    refreshStatsUI();
    refreshChargeUI();
    updateLauncherProgress();
    registerRecord(resultExp, "merge");
    spawnMergeEffects(x, y, resultExp, scoreGain, world.combo);
    addFloatingText(x, y - radiusFor(resultExp) - 4, `+${scoreGain.toLocaleString("zh-CN")}`, colorsFor(resultExp)[1], resultExp);
    sound.merge(resultExp, world.combo);

    if (
      previousCharge < C.POP_CHARGE_MAX
      && state.charge >= C.POP_CHARGE_MAX
    ) {
      window.setTimeout(() => {
        sound.chargeReady();
        showToast("弹出型数字发射器已充满 · 点击弹出数字", {
          type: "gold",
          icon: "↑",
          duration: 2800,
        });
        pulseElement(el.popBtn, "is-ready-pulse");
      }, 180);
    }

    scheduleSave(700);
  }

  function updateLauncherProgress() {
    // Keep the visible level labels in sync with records even when no merge animates.
    refreshLauncherUI();
    refreshChargeUI();
  }

  function updateHeat(dt) {
    let aboveCount = 0;
    let highestExponentAbove = -1;
    for (const ball of world.balls) {
      if (ball.dead || ball.age < 1.1) continue;
      if (ball.y - ball.r < view.dangerY) {
        aboveCount += 1;
        highestExponentAbove = Math.max(highestExponentAbove, ball.e);
      }
    }

    if (aboveCount > 0) {
      const rise = 12 + aboveCount * 3.8 + Math.max(0, highestExponentAbove) * 0.12;
      world.heat = Math.min(100, world.heat + rise * dt);
      if (world.heat >= 100) {
        purgeBallsForSpace();
      }
    } else {
      world.heat = Math.max(0, world.heat - 18 * dt);
    }
    updateHeatUI();
  }

  function pruneBallsForSpace(count) {
    const removable = world.balls
      .filter((ball) => !ball.dead)
      .sort((a, b) => a.e - b.e);
    if (removable.length <= 1) return;
    const maxExp = Math.max(...removable.map((ball) => ball.e));
    let remaining = Math.max(1, Math.min(count, removable.length - 1));
    let index = 0;
    while (remaining > 0 && index < removable.length) {
      const ball = removable[index];
      index += 1;
      if (ball.e === maxExp && removable.filter((item) => item.e === maxExp && !item.dead).length <= 1) {
        continue;
      }
      ball.dead = true;
      spawnMeltEffect(ball);
      remaining -= 1;
    }
    if (world.balls.some((ball) => ball.dead)) {
      world.balls = world.balls.filter((ball) => !ball.dead);
    }
  }

  function purgeBallsForSpace() {
    if (world.balls.length === 0) {
      world.heat = 0;
      return;
    }
    const count = Math.max(2, Math.ceil(world.balls.length * 0.22));
    const before = world.balls.length;
    pruneBallsForSpace(count);
    const removed = before - world.balls.length;
    world.heat = 4;
    world.shake = Math.max(world.shake, 5);
    updateHeatUI();
    if (removed > 0) {
      sound.overload();
      showToast(`炉压过载 · 自动熔解 <b>${removed}</b> 枚低阶数字`, {
        type: "danger",
        icon: "!",
        duration: 3200,
      });
      scheduleSave(250);
    }
  }

  function spawnLaunchParticles(x, exp) {
    const colors = colorsFor(exp);
    for (let i = 0; i < 7; i += 1) {
      world.particles.push({
        x,
        y: view.chamber.top + 10,
        vx: randomBetween(-65, 65),
        vy: randomBetween(35, 140),
        life: randomBetween(0.25, 0.55),
        maxLife: 0.55,
        size: randomBetween(1.2, 2.8),
        color: colors[1],
        gravity: 210,
        drag: 0.98,
      });
    }
  }

  function spawnMergeEffects(x, y, exp, score, combo) {
    const palette = colorsFor(exp);
    const particleCount = reduceMotion ? 5 : Math.round(clamp(8 + exp * 0.8 + combo * 1.2, 8, 30));
    for (let i = 0; i < particleCount; i += 1) {
      const angle = randomBetween(0, Math.PI * 2);
      const speed = randomBetween(45, 170 + Math.min(exp, 30) * 4);
      world.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: randomBetween(0.24, 0.68),
        maxLife: 0.7,
        size: randomBetween(1.2, 3.6),
        color: Math.random() > 0.5 ? palette[1] : palette[0],
        gravity: 380,
        drag: 0.985,
      });
    }
    world.rings.push({
      x,
      y,
      radius: radiusFor(exp) * 0.6,
      maxRadius: radiusFor(exp) * (1.7 + Math.min(combo, 8) * 0.12),
      life: 0.5,
      maxLife: 0.5,
      color: palette[1],
      width: 1.8,
    });
    if (combo >= 3) {
      world.rings.push({
        x,
        y,
        radius: 6,
        maxRadius: 55 + combo * 3,
        life: 0.7,
        maxLife: 0.7,
        color: "#ffd675",
        width: 1.1,
      });
    }
    if (exp >= 40 && !reduceMotion) {
      for (let i = 0; i < 12; i += 1) {
        world.particles.push({
          x,
          y,
          vx: randomBetween(-260, 260),
          vy: randomBetween(-260, 120),
          life: randomBetween(0.4, 1),
          maxLife: 1,
          size: randomBetween(1, 2.4),
          color: "#ffe8a4",
          gravity: 110,
          drag: 0.99,
        });
      }
    }
  }

  function spawnBurstAt(x, y, exp, count = 16) {
    const palette = colorsFor(exp);
    for (let i = 0; i < count; i += 1) {
      const angle = randomBetween(0, Math.PI * 2);
      const speed = randomBetween(50, 280);
      world.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: randomBetween(0.3, 0.9),
        maxLife: 0.9,
        size: randomBetween(1, 3.2),
        color: i % 3 === 0 ? "#ffecb0" : palette[1],
        gravity: 260,
        drag: 0.986,
      });
    }
    world.rings.push({
      x,
      y,
      radius: 10,
      maxRadius: 80,
      life: 0.6,
      maxLife: 0.6,
      color: "#ffe7a3",
      width: 1.5,
    });
  }

  function spawnMeltEffect(ball) {
    if (reduceMotion) return;
    const palette = colorsFor(ball.e);
    for (let i = 0; i < 5; i += 1) {
      world.particles.push({
        x: ball.x + randomBetween(-ball.r * 0.5, ball.r * 0.5),
        y: ball.y + randomBetween(-ball.r * 0.5, ball.r * 0.5),
        vx: randomBetween(-25, 25),
        vy: randomBetween(-50, 10),
        life: randomBetween(0.35, 0.8),
        maxLife: 0.8,
        size: randomBetween(1, 3),
        color: palette[1],
        gravity: -20,
        drag: 0.99,
      });
    }
    world.rings.push({
      x: ball.x,
      y: ball.y,
      radius: ball.r * 0.4,
      maxRadius: ball.r * 1.45,
      life: 0.55,
      maxLife: 0.55,
      color: "#ffc2a8",
      width: 1.2,
    });
  }

  function addFloatingText(x, y, text, color, exp) {
    if (reduceMotion) return;
    world.floaters.push({
      x,
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
      size: clamp(10 + exp * 0.18, 10, 18),
    });
  }

  /* ---------------------------------------------------------
     Win and modals
     --------------------------------------------------------- */

  let helpTrigger = null;
  let winTrigger = null;
  let resetArmTimer = null;

  function isModalOpen() {
    return !el.helpModal.hidden || !el.winModal.hidden;
  }

  function openHelp(source) {
    if (isModalOpen()) return;
    helpTrigger = source || document.activeElement;
    el.helpModal.hidden = false;
    document.body.classList.add("modal-open");
    const card = el.helpModal.querySelector(".help-card");
    if (card) {
      card.tabIndex = -1;
      card.scrollTop = 0;
      card.focus({ preventScroll: true });
      card.scrollTop = 0;
    }
  }

  function closeHelp() {
    if (el.helpModal.hidden) return;
    el.helpModal.hidden = true;
    document.body.classList.remove("modal-open");
    if (helpTrigger && typeof helpTrigger.focus === "function") {
      helpTrigger.focus({ preventScroll: true });
    }
    helpTrigger = null;
  }

  function openWin() {
    if (!el.winModal.hidden) return;
    closeHelp();
    winTrigger = document.activeElement;
    el.winStats.innerHTML = [
      ["合成次数", Number(state.merges).toLocaleString("zh-CN")],
      ["发射次数", Number(state.launches).toLocaleString("zh-CN")],
      ["总得分", Number(state.score).toLocaleString("zh-CN")],
    ].map(([label, value]) => `<div class="win-stat"><span>${label}</span><strong>${value}</strong></div>`).join("");
    el.winModal.hidden = false;
    document.body.classList.add("modal-open");
    const card = el.winModal.querySelector(".win-card");
    if (card) {
      card.tabIndex = -1;
      card.focus({ preventScroll: true });
    }
  }

  function closeWin() {
    el.winModal.hidden = true;
    document.body.classList.remove("modal-open");
    if (winTrigger && typeof winTrigger.focus === "function") {
      winTrigger.focus({ preventScroll: true });
    }
    winTrigger = null;
    sound.unlock();
  }

  function triggerWin() {
    if (state.won) return;
    state.won = true;
    persistNow();
    sound.win();
    showGameFlash("极限达成", displayHtml(C.MAX_EXP), true);
    window.setTimeout(() => {
      openWin();
      createDomBurst(el.winContinue, CELEBRATION_COLORS, 44, 1.7);
    }, 1200);
  }

  function armReset() {
    if (el.resetBtn.classList.contains("is-confirming")) {
      resetInProgress = true;
      window.clearTimeout(resetArmTimer);
      if (saveTimer) {
        window.clearTimeout(saveTimer);
        saveTimer = null;
      }
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch (error) {
        // Ignore storage errors; a memory reset still works.
      }
      closeHelp();
      window.location.reload();
      return;
    }
    el.resetBtn.classList.add("is-confirming");
    el.resetBtn.textContent = "再点一次，确认清空";
    window.clearTimeout(resetArmTimer);
    resetArmTimer = window.setTimeout(() => {
      el.resetBtn.classList.remove("is-confirming");
      el.resetBtn.textContent = "重置存档";
    }, 3600);
  }

  /* ---------------------------------------------------------
     Input
     --------------------------------------------------------- */

  function pointToCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * view.w;
    return clamp(x, view.chamber.left + 8, view.chamber.right - 8);
  }

  function updateAimCursor() {
    canvas.style.cursor = state.stamina >= 1 ? "crosshair" : "not-allowed";
  }

  function handlePointerMove(event) {
    if (event.pointerType === "touch") return;
    world.pointerInside = true;
    world.aimX = pointToCanvas(event);
    updateAimCursor();
  }

  function handlePointerDown(event) {
    if (isModalOpen()) return;
    if (event.button !== undefined && event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    world.pointerInside = true;
    const nextAim = pointToCanvas(event);
    canvas.focus({ preventScroll: true });
    launchBall(nextAim);
    world.showAimUntil = performance.now() + 1100;
  }

  function handlePointerLeave() {
    world.pointerInside = false;
    updateAimCursor();
  }

  function moveAimBy(delta) {
    world.aimX = clamp(world.aimX + delta, view.chamber.left + 18, view.chamber.right - 18);
    world.showAimUntil = performance.now() + 1000;
  }

  function trapModalFocus(event) {
    const layer = !el.helpModal.hidden ? el.helpModal : el.winModal;
    if (!layer) return;
    const card = layer.querySelector(".help-card, .win-card");
    if (!card) return;
    const focusables = [...card.querySelectorAll("button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex=\"-1\"])")]
      .filter((element) => element.getClientRects().length > 0);
    if (focusables.length === 0) {
      event.preventDefault();
      card.focus({ preventScroll: true });
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || active === card || !card.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !card.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      if (!el.helpModal.hidden) {
        closeHelp();
        event.preventDefault();
      } else if (!el.winModal.hidden) {
        closeWin();
        event.preventDefault();
      }
      return;
    }

    if (event.key === "Tab" && isModalOpen()) {
      trapModalFocus(event);
      return;
    }

    if (isModalOpen()) return;
    const target = event.target;
    const tagName = target && target.tagName ? target.tagName.toLowerCase() : "";
    if (tagName === "button" || tagName === "input" || tagName === "textarea" || tagName === "a") return;

    if (event.code === "Space" || event.key === " ") {
      event.preventDefault();
      launchBall();
    } else if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      event.preventDefault();
      moveAimBy(-24);
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      event.preventDefault();
      moveAimBy(24);
    } else if (event.key === "p" || event.key === "P") {
      event.preventDefault();
      triggerPopup();
    }
  }

  function bindEvents() {
    canvas.addEventListener("pointermove", handlePointerMove, { passive: true });
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointerleave", handlePointerLeave);
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", "数字反应炉。移动鼠标选择位置，点击或按空格投放数字，相同数字会合成。");

    el.megaOrb.addEventListener("click", () => claimDaily(el.megaOrb));
    el.mobileOrbBtn.addEventListener("click", () => claimDaily(el.mobileOrbBtn));
    el.popBtn.addEventListener("click", () => triggerPopup());
    el.mobilePopBtn.addEventListener("click", () => triggerPopup());
    el.helpBtn.addEventListener("click", () => openHelp(el.helpBtn));
    el.soundBtn.addEventListener("click", toggleSound);
    el.helpClose.addEventListener("click", closeHelp);
    el.helpStart.addEventListener("click", closeHelp);
    el.resetBtn.addEventListener("click", armReset);
    el.winContinue.addEventListener("click", closeWin);

    const closeHelpBackdrop = el.helpModal.querySelector("[data-close-help]");
    if (closeHelpBackdrop) closeHelpBackdrop.addEventListener("click", closeHelp);

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", () => sound.unlock(), { once: true, passive: true });
    window.addEventListener("resize", resizeCanvas, { passive: true });
    window.addEventListener("orientationchange", () => window.setTimeout(resizeCanvas, 160), { passive: true });
    window.addEventListener("pagehide", persistNow);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        persistNow();
      } else {
        clockTick(true);
        world.lastFrame = 0;
        sound.unlock();
      }
    });

    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(() => resizeCanvas());
      observer.observe(el.arenaShell);
    }

    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener("change", (event) => {
        reduceMotion = event.matches;
        createMotes();
      });
    }
  }

  function toggleSound() {
    state.sound = !state.sound;
    sound.setEnabled(state.sound);
    refreshSoundUI();
    scheduleSave(80);
    if (state.sound) {
      sound.ensure();
      sound.pop();
      showToast("音效已开启", { type: "info", icon: "♪", duration: 1400 });
    } else {
      showToast("音效已关闭", { type: "info", icon: "×", duration: 1400 });
    }
  }

  /* ---------------------------------------------------------
     Drawing
     --------------------------------------------------------- */

  function drawFrame(timestamp) {
    if (!view.ready) return;
    const { w, h, chamber } = view;
    context.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    context.clearRect(0, 0, w, h);

    let shakeX = 0;
    let shakeY = 0;
    if (world.shake > 0.1 && !reduceMotion) {
      shakeX = randomBetween(-world.shake, world.shake) * 0.45;
      shakeY = randomBetween(-world.shake, world.shake) * 0.34;
    }

    context.save();
    context.translate(shakeX, shakeY);

    const background = context.createLinearGradient(0, 0, 0, h);
    background.addColorStop(0, "#071d27");
    background.addColorStop(0.48, "#04131c");
    background.addColorStop(1, "#020c13");
    context.fillStyle = background;
    context.fillRect(0, 0, w, h);

    drawChamberBackdrop(timestamp);
    drawAmbientMotes(timestamp);
    drawDangerLine(timestamp);
    drawBalls(timestamp);
    drawParticles();
    drawRings();
    drawFloaters();
    drawLauncher(timestamp);
    drawPopFlash(timestamp);
    drawGlassReflection();

    context.restore();

    if (world.launchFlash > 0) {
      world.launchFlash = Math.max(0, world.launchFlash - 0.06);
    }
    if (world.popFlash > 0) {
      world.popFlash = Math.max(0, world.popFlash - 0.035);
    }
  }

  function drawChamberBackdrop(timestamp) {
    const { w, h, chamber, railY } = view;

    // Top rail glow, kept behind the live launcher.
    const railGlow = context.createRadialGradient(w * 0.5, railY, 2, w * 0.5, railY, w * 0.6);
    railGlow.addColorStop(0, "rgba(61, 237, 209, 0.075)");
    railGlow.addColorStop(0.55, "rgba(27, 126, 130, 0.02)");
    railGlow.addColorStop(1, "rgba(4, 18, 25, 0)");
    context.fillStyle = railGlow;
    context.fillRect(0, 0, w, railY + 36);

    context.save();
    roundRectPath(context, 7, railY + 5, w - 14, h - railY - 12, 22);
    context.clip();

    const chamberGlow = context.createRadialGradient(w * 0.5, chamber.top + 80, 8, w * 0.5, chamber.top + 120, Math.max(w, h) * 0.82);
    chamberGlow.addColorStop(0, "rgba(20, 91, 91, 0.18)");
    chamberGlow.addColorStop(0.5, "rgba(7, 34, 42, 0.08)");
    chamberGlow.addColorStop(1, "rgba(1, 8, 13, 0)");
    context.fillStyle = chamberGlow;
    context.fillRect(0, railY, w, h - railY);

    // Fine engineering grid.
    context.strokeStyle = "rgba(112, 220, 209, 0.052)";
    context.lineWidth = 1;
    const gridSize = clamp(w / 10, 45, 78);
    context.beginPath();
    for (let x = chamber.left + gridSize; x < chamber.right; x += gridSize) {
      context.moveTo(x, chamber.top);
      context.lineTo(x, chamber.bottom);
    }
    for (let y = chamber.top + gridSize; y < chamber.bottom; y += gridSize) {
      context.moveTo(chamber.left, y);
      context.lineTo(chamber.right, y);
    }
    context.stroke();

    // A dormant calibration target fills the reaction chamber before play begins.
    const coreX = w * 0.5;
    const coreY = chamber.top + (chamber.bottom - chamber.top) * 0.42;
    const coreBase = Math.min(chamber.right - chamber.left, chamber.bottom - chamber.top);
    const coreRadius = coreBase * 0.205;
    context.save();
    context.strokeStyle = "rgba(109, 230, 215, 0.075)";
    context.lineWidth = 1;
    context.setLineDash([2, 10]);
    context.beginPath();
    context.arc(coreX, coreY, coreRadius, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([1, 5]);
    context.strokeStyle = "rgba(109, 230, 215, 0.045)";
    context.beginPath();
    context.arc(coreX, coreY, coreRadius * 1.34, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.strokeStyle = "rgba(109, 230, 215, 0.08)";
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const inner = coreRadius * 0.92;
      const outer = coreRadius * (i % 2 === 0 ? 1.05 : 0.99);
      context.beginPath();
      context.moveTo(coreX + Math.cos(angle) * inner, coreY + Math.sin(angle) * inner);
      context.lineTo(coreX + Math.cos(angle) * outer, coreY + Math.sin(angle) * outer);
      context.stroke();
    }
    context.strokeStyle = "rgba(109, 230, 215, 0.055)";
    context.beginPath();
    context.moveTo(coreX - coreRadius * 0.06, coreY);
    context.lineTo(coreX + coreRadius * 0.06, coreY);
    context.moveTo(coreX, coreY - coreRadius * 0.06);
    context.lineTo(coreX, coreY + coreRadius * 0.06);
    context.stroke();
    context.font = '600 8px "Bahnschrift", "Segoe UI", sans-serif';
    context.fillStyle = "rgba(145, 225, 215, 0.16)";
    context.textAlign = "center";
    context.fillText("REACTOR CORE · 64-BIT", coreX, coreY + coreRadius + 20);
    context.restore();

    // Small technical stencils on the glass walls add scale to the empty chamber.
    context.save();
    context.font = '600 8px "Bahnschrift", "Segoe UI", sans-serif';
    context.fillStyle = "rgba(139, 226, 213, 0.13)";
    context.textAlign = "left";
    context.translate(chamber.left + 18, chamber.bottom - 34);
    context.rotate(-Math.PI / 2);
    context.fillText("DIGITAL REACTOR / CORE 01", 0, 0);
    context.restore();
    context.save();
    context.font = '600 8px "Bahnschrift", "Segoe UI", sans-serif';
    context.fillStyle = "rgba(139, 226, 213, 0.11)";
    context.textAlign = "right";
    context.translate(chamber.right - 15, chamber.top + 112);
    context.rotate(Math.PI / 2);
    context.fillText("LIMIT 2⁶³ / 9.22E18", 0, 0);
    context.restore();

    // Faint concentric scanning arcs suggest a live reactor.
    context.save();
    context.translate(w * 0.5, chamber.bottom - 20);
    context.scale(1, 0.34);
    for (let i = 0; i < 4; i += 1) {
      context.beginPath();
      context.arc(0, 0, w * (0.15 + i * 0.09), Math.PI, Math.PI * 2);
      context.strokeStyle = `rgba(104, 243, 218, ${0.025 - i * 0.003})`;
      context.lineWidth = 1;
      context.stroke();
    }
    context.restore();

    // Bottom floor vent.
    const floorGradient = context.createLinearGradient(0, chamber.bottom - 46, 0, chamber.bottom);
    floorGradient.addColorStop(0, "rgba(1, 10, 14, 0)");
    floorGradient.addColorStop(1, "rgba(1, 7, 11, 0.8)");
    context.fillStyle = floorGradient;
    context.fillRect(chamber.left, chamber.bottom - 46, chamber.right - chamber.left, 46);
    context.strokeStyle = "rgba(104, 222, 208, 0.16)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(chamber.left + 9, chamber.bottom - 1);
    context.lineTo(chamber.right - 9, chamber.bottom - 1);
    context.stroke();
    const ventCount = Math.max(5, Math.floor((chamber.right - chamber.left) / 64));
    const ventWidth = (chamber.right - chamber.left - 58) / ventCount;
    context.strokeStyle = "rgba(107, 225, 211, 0.13)";
    for (let i = 0; i < ventCount; i += 1) {
      const x = chamber.left + 29 + i * ventWidth;
      context.beginPath();
      context.moveTo(x, chamber.bottom - 10);
      context.lineTo(x + ventWidth * 0.48, chamber.bottom - 10);
      context.stroke();
    }

    context.restore();

    // Inner bezel line.
    roundRectPath(context, 7.5, railY + 5.5, w - 15, h - railY - 13, 22);
    context.strokeStyle = "rgba(129, 237, 222, 0.075)";
    context.lineWidth = 1;
    context.stroke();

    // Side wall shades and tick marks.
    const leftWall = context.createLinearGradient(7, 0, 40, 0);
    leftWall.addColorStop(0, "rgba(0, 4, 7, 0.5)");
    leftWall.addColorStop(1, "rgba(0, 4, 7, 0)");
    context.fillStyle = leftWall;
    context.fillRect(7, railY + 6, 33, h - railY - 18);
    context.save();
    context.translate(w - 7, 0);
    context.scale(-1, 1);
    context.fillStyle = leftWall;
    context.fillRect(7, railY + 6, 33, h - railY - 18);
    context.restore();

    context.strokeStyle = "rgba(129, 232, 218, 0.1)";
    context.lineWidth = 1;
    const tickCount = 8;
    for (let i = 1; i <= tickCount; i += 1) {
      const y = chamber.top + ((chamber.bottom - chamber.top) * i) / (tickCount + 1);
      context.beginPath();
      context.moveTo(chamber.left, y);
      context.lineTo(chamber.left + 5, y);
      context.moveTo(chamber.right, y);
      context.lineTo(chamber.right - 5, y);
      context.stroke();
    }

    // Rail itself.
    context.strokeStyle = "rgba(133, 240, 225, 0.14)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(chamber.left + 15, railY + 7);
    context.lineTo(chamber.right - 15, railY + 7);
    context.stroke();
    context.strokeStyle = "rgba(102, 219, 207, 0.07)";
    for (let x = chamber.left + 27; x < chamber.right - 12; x += 22) {
      context.beginPath();
      context.moveTo(x, railY + 4);
      context.lineTo(x, railY + 11);
      context.stroke();
    }

    // A slow sweeping shine inside the glass.
    if (!reduceMotion) {
      const sweepX = ((timestamp * 0.012) % (w + 300)) - 150;
      const sweep = context.createLinearGradient(sweepX - 160, 0, sweepX + 160, 0);
      sweep.addColorStop(0, "rgba(130, 255, 235, 0)");
      sweep.addColorStop(0.5, "rgba(130, 255, 235, 0.018)");
      sweep.addColorStop(1, "rgba(130, 255, 235, 0)");
      context.fillStyle = sweep;
      context.fillRect(0, railY, w, h - railY);
    }
  }

  function drawAmbientMotes(timestamp) {
    const { chamber } = view;
    context.save();
    context.beginPath();
    context.rect(chamber.left, chamber.top, chamber.right - chamber.left, chamber.bottom - chamber.top);
    context.clip();
    for (const mote of world.motes) {
      const y = chamber.bottom - (((timestamp * 0.001 * mote.speed) + mote.y - chamber.top) % (chamber.bottom - chamber.top));
      const x = mote.x + Math.sin(timestamp * 0.0004 + mote.phase) * 8;
      context.beginPath();
      context.arc(x, y, mote.r, 0, Math.PI * 2);
      context.fillStyle = `rgba(166, 255, 237, ${mote.alpha})`;
      context.fill();
    }
    context.restore();
  }

  function drawDangerLine(timestamp) {
    if (world.heat < 1) return;
    const { chamber } = view;
    const intensity = clamp(world.heat / 100, 0, 1);
    context.save();
    context.setLineDash([5, 9]);
    context.lineDashOffset = -(timestamp * 0.02);
    context.strokeStyle = `rgba(255, 132, 111, ${0.09 + intensity * 0.4})`;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(chamber.left + 10, view.dangerY);
    context.lineTo(chamber.right - 10, view.dangerY);
    context.stroke();
    context.setLineDash([]);
    context.font = '600 8px "Bahnschrift", "Segoe UI", sans-serif';
    context.textAlign = "right";
    context.fillStyle = `rgba(255, 159, 134, ${0.35 + intensity * 0.45})`;
    context.fillText("炉压临界线", chamber.right - 12, view.dangerY - 7);
    context.restore();
  }

  function drawBalls(timestamp) {
    const balls = world.balls;
    if (!balls.length) return;
    const sorted = balls.slice().sort((a, b) => a.y - b.y);

    // Soft shadows on the floor of the chamber.
    context.save();
    for (const ball of sorted) {
      const shadowY = view.chamber.bottom - 2;
      const proximity = clamp(1 - (shadowY - ball.y) / (view.chamber.bottom - view.chamber.top), 0, 1);
      if (proximity <= 0.05) continue;
      context.beginPath();
      context.ellipse(
        clamp(ball.x, view.chamber.left + 20, view.chamber.right - 20),
        shadowY,
        ball.r * (0.7 + proximity * 0.4),
        ball.r * 0.16,
        0,
        0,
        Math.PI * 2
      );
      context.fillStyle = `rgba(0, 4, 7, ${0.06 + proximity * 0.2})`;
      context.fill();
    }
    context.restore();

    for (const ball of sorted) {
      drawBall(ball, timestamp);
    }
  }

  function drawBall(ball, timestamp) {
    const palette = colorsFor(ball.e);
    const radius = ball.r;
    const x = ball.x;
    const y = ball.y;

    // Aura for recent merges, rare numbers, and the ultimate number.
    const auraStrength = ball.mergeGlow > 0 ? ball.mergeGlow : ball.e >= 50 ? 0.4 + Math.sin(timestamp * 0.003) * 0.1 : 0;
    if (auraStrength > 0) {
      context.save();
      context.beginPath();
      context.arc(x, y, radius * (1.1 + auraStrength * 0.18), 0, Math.PI * 2);
      context.strokeStyle = cssEscapeMultiply(palette[1], 0.14 + auraStrength * 0.36);
      context.lineWidth = 1 + auraStrength;
      context.shadowColor = palette[1];
      context.shadowBlur = 14;
      context.stroke();
      context.restore();
    }

    // Sphere cast shadow / grounding.
    context.save();
    context.beginPath();
    context.arc(x, y + radius * 0.1, radius * 0.98, 0, Math.PI * 2);
    context.fillStyle = "rgba(0, 4, 8, 0.18)";
    context.fill();

    const gradient = context.createRadialGradient(
      x - radius * 0.34,
      y - radius * 0.4,
      radius * 0.08,
      x + radius * 0.04,
      y + radius * 0.18,
      radius * 1.08
    );
    gradient.addColorStop(0, palette[1]);
    gradient.addColorStop(0.22, cssEscapeMultiply(palette[1], 0.92));
    gradient.addColorStop(0.47, palette[0]);
    gradient.addColorStop(0.82, cssEscapeMultiply(palette[0], 0.82));
    gradient.addColorStop(1, palette[2]);
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = gradient;
    context.fill();

    // Bottom rim light, making the glass feel thick.
    context.beginPath();
    context.arc(x, y, radius - 1, Math.PI * 0.18, Math.PI * 0.84);
    context.strokeStyle = cssEscapeMultiply(palette[1], 0.34);
    context.lineWidth = 1.1;
    context.stroke();

    context.beginPath();
    context.arc(x, y, radius - 0.8, 0, Math.PI * 2);
    context.strokeStyle = cssEscapeMultiply(palette[1], 0.54);
    context.lineWidth = 1.2;
    context.stroke();

    // Top gloss.
    context.beginPath();
    context.ellipse(x - radius * 0.31, y - radius * 0.4, radius * 0.28, radius * 0.14, -0.5, 0, Math.PI * 2);
    context.fillStyle = "rgba(255, 255, 255, 0.3)";
    context.fill();
    context.beginPath();
    context.arc(x - radius * 0.15, y - radius * 0.22, radius * 0.54, Math.PI * 1.03, Math.PI * 1.47);
    context.strokeStyle = "rgba(255, 255, 255, 0.16)";
    context.lineWidth = 1;
    context.stroke();

    // A micro ring for higher powers.
    if (ball.e >= 20) {
      context.beginPath();
      context.arc(x, y, radius * 0.79, 0, Math.PI * 2);
      context.strokeStyle = cssEscapeMultiply(palette[1], 0.12);
      context.lineWidth = 0.8;
      context.stroke();
    }

    // Number label.
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "rgba(1, 17, 19, 0.28)";
    if (ball.e < 10) {
      const label = String(2 ** ball.e);
      const fontSize = clamp(radius * (label.length === 1 ? 0.95 : label.length === 2 ? 0.8 : label.length === 3 ? 0.62 : 0.5), 8, 31);
      context.font = `700 ${fontSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      context.fillText(label, x, y + radius * 0.06 + fontSize * 0.055);
      context.fillStyle = "rgba(252, 255, 248, 0.94)";
      context.shadowColor = "rgba(3, 23, 22, 0.34)";
      context.shadowBlur = 2;
      context.fillText(label, x, y + radius * 0.06);
    } else {
      const exponentText = String(ball.e);
      const twoSize = clamp(radius * 0.72, 9, 29);
      const exponentSize = clamp(radius * 0.4, 6, 16);
      context.font = `700 ${twoSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      const twoWidth = context.measureText("2").width;
      context.font = `600 ${exponentSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      const exponentWidth = context.measureText(exponentText).width;
      const gap = Math.max(1, radius * 0.04);
      const totalWidth = twoWidth + gap + exponentWidth;
      const left = x - totalWidth / 2;
      const baselineY = y + radius * 0.06;
      context.textAlign = "left";
      context.font = `700 ${twoSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      context.fillStyle = "rgba(1, 17, 19, 0.28)";
      context.fillText("2", left + 0.5, baselineY + 0.8);
      context.fillStyle = "rgba(252, 255, 248, 0.94)";
      context.shadowColor = "rgba(3, 23, 22, 0.4)";
      context.shadowBlur = 2;
      context.fillText("2", left, baselineY);
      context.font = `600 ${exponentSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      context.fillStyle = "rgba(252, 255, 248, 0.86)";
      context.shadowBlur = 1;
      context.fillText(exponentText, left + twoWidth + gap, baselineY - radius * 0.18);
    }
    context.restore();

    // Newly merged ball glint.
    if (ball.mergeGlow > 0) {
      context.save();
      context.globalAlpha = ball.mergeGlow * 0.5;
      context.beginPath();
      context.arc(x, y, radius * 0.54, -0.6, 1.4);
      context.strokeStyle = "#ffffff";
      context.lineWidth = 1.2;
      context.stroke();
      context.restore();
    }

    if (ball.e >= C.MAX_EXP) {
      context.save();
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = '600 7px "Bahnschrift", "Segoe UI", sans-serif';
      context.fillStyle = "rgba(67, 46, 4, 0.68)";
      context.fillText("MAX", x, y + radius * 0.57);
      context.restore();
    }
  }

  function drawParticles() {
    if (!world.particles.length) return;
    context.save();
    for (const particle of world.particles) {
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      context.globalAlpha = alpha;
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size * (0.6 + alpha * 0.4), 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawRings() {
    if (!world.rings.length) return;
    context.save();
    for (const ring of world.rings) {
      const progress = 1 - ring.life / ring.maxLife;
      const radius = ring.radius + (ring.maxRadius - ring.radius) * easeOutCubic(progress);
      context.globalAlpha = clamp(ring.life / ring.maxLife, 0, 1) * 0.7;
      context.beginPath();
      context.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      context.strokeStyle = ring.color;
      context.lineWidth = ring.width * (1 - progress * 0.5);
      context.stroke();
    }
    context.restore();
  }

  function drawFloaters() {
    if (!world.floaters.length) return;
    context.save();
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (const floater of world.floaters) {
      const progress = 1 - floater.life / floater.maxLife;
      context.globalAlpha = clamp(floater.life / floater.maxLife, 0, 1) * 0.92;
      context.fillStyle = floater.color;
      context.shadowColor = "rgba(0, 0, 0, 0.4)";
      context.shadowBlur = 4;
      context.font = `600 ${floater.size}px "Bahnschrift", "Segoe UI", sans-serif`;
      context.fillText(floater.text, floater.x, floater.y - easeOutCubic(progress) * 28);
    }
    context.restore();
  }

  function drawLauncher(timestamp) {
    const { w, chamber, railY } = view;
    const exp = launchExponent();
    const palette = colorsFor(exp);
    const targetX = clamp(world.aimX, chamber.left + 22, chamber.right - 22);
    const pulse = reduceMotion ? 0 : Math.sin(timestamp * 0.0025) * 0.5 + 0.5;
    const aimActive = world.pointerInside || performance.now() < world.showAimUntil || !world.hasEverLaunched;
    const disabled = state.stamina < 1;
    const previewRadius = clamp(view.baseRadius * 1.06, 12, 20);

    context.save();
    // Aim beam.
    if (aimActive) {
      const beamGradient = context.createLinearGradient(0, chamber.top, 0, chamber.bottom);
      beamGradient.addColorStop(0, disabled ? "rgba(255, 143, 124, 0.18)" : "rgba(102, 242, 216, 0.26)");
      beamGradient.addColorStop(0.7, disabled ? "rgba(255, 143, 124, 0.06)" : "rgba(102, 242, 216, 0.08)");
      beamGradient.addColorStop(1, "rgba(102, 242, 216, 0)");
      context.setLineDash([3, 8]);
      context.lineDashOffset = -(timestamp * 0.008);
      context.strokeStyle = beamGradient;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(targetX, chamber.top + 2);
      context.lineTo(targetX, chamber.bottom - 22);
      context.stroke();
      context.setLineDash([]);

      context.beginPath();
      context.ellipse(targetX, chamber.bottom - 12, view.baseRadius * 1.7, view.baseRadius * 0.4, 0, 0, Math.PI * 2);
      context.strokeStyle = disabled ? "rgba(255, 140, 121, 0.11)" : "rgba(100, 241, 213, 0.13)";
      context.lineWidth = 1;
      context.stroke();
    }

    // Aim target brackets.
    if (aimActive) {
      context.strokeStyle = disabled ? "rgba(255, 157, 138, 0.2)" : "rgba(156, 255, 237, 0.27)";
      context.lineWidth = 1;
      const bracketY = chamber.top + 18;
      context.beginPath();
      context.moveTo(targetX - 8, bracketY - 5);
      context.lineTo(targetX - 8, bracketY);
      context.lineTo(targetX - 3, bracketY);
      context.moveTo(targetX + 8, bracketY - 5);
      context.lineTo(targetX + 8, bracketY);
      context.lineTo(targetX + 3, bracketY);
      context.stroke();
    }

    // Rail carriage.
    const carriageWidth = Math.max(45, Math.min(66, w * 0.08));
    const carriageY = railY + 7;
    const recoilOffset = world.recoil > 0 ? Math.sin(world.recoil * Math.PI) * 4 : 0;
    context.save();
    context.translate(targetX, carriageY - recoilOffset);
    context.beginPath();
    roundRectPath(context, -carriageWidth / 2, -11, carriageWidth, 22, 6);
    const carriageFill = context.createLinearGradient(0, -11, 0, 11);
    carriageFill.addColorStop(0, "rgba(30, 68, 73, 0.96)");
    carriageFill.addColorStop(0.48, "rgba(12, 35, 43, 0.98)");
    carriageFill.addColorStop(1, "rgba(5, 19, 26, 0.98)");
    context.fillStyle = carriageFill;
    context.fill();
    context.strokeStyle = disabled ? "rgba(255, 142, 124, 0.2)" : "rgba(139, 246, 226, 0.22)";
    context.stroke();

    context.beginPath();
    context.moveTo(-carriageWidth * 0.18, -2);
    context.lineTo(0, 4);
    context.lineTo(carriageWidth * 0.18, -2);
    context.strokeStyle = disabled ? "rgba(255, 151, 132, 0.35)" : "rgba(151, 255, 235, 0.55)";
    context.lineWidth = 1.2;
    context.stroke();

    // Three tiny status lights.
    for (let i = 0; i < 3; i += 1) {
      context.beginPath();
      context.arc(-carriageWidth / 2 + 8 + i * 6, 0, 1.2, 0, Math.PI * 2);
      context.fillStyle = i === 0 ? `rgba(103, 255, 221, ${0.35 + pulse * 0.45})` : "rgba(107, 200, 192, 0.2)";
      context.fill();
    }
    context.restore();

    // Preview orb riding under the rail.
    const previewY = railY + 25;
    context.save();
    context.globalAlpha = disabled ? 0.38 : 1;
    const previewGradient = context.createRadialGradient(
      targetX - previewRadius * 0.35,
      previewY - previewRadius * 0.4,
      1,
      targetX,
      previewY,
      previewRadius
    );
    previewGradient.addColorStop(0, palette[1]);
    previewGradient.addColorStop(0.5, palette[0]);
    previewGradient.addColorStop(1, palette[2]);
    context.beginPath();
    context.arc(targetX, previewY, previewRadius, 0, Math.PI * 2);
    context.fillStyle = previewGradient;
    context.fill();
    context.strokeStyle = cssEscapeMultiply(palette[1], disabled ? 0.2 : 0.6);
    context.lineWidth = 1;
    context.stroke();
    context.beginPath();
    context.ellipse(targetX - previewRadius * 0.28, previewY - previewRadius * 0.4, previewRadius * 0.26, previewRadius * 0.13, -0.5, 0, Math.PI * 2);
    context.fillStyle = "rgba(255,255,255,.36)";
    context.fill();

    // The number currently loaded in the click launcher.
    context.textBaseline = "middle";
    context.textAlign = "center";
    if (exp < 10) {
      const label = String(2 ** exp);
      const labelSize = clamp(previewRadius * (label.length > 2 ? 0.62 : 0.86), 7, 15);
      context.font = `700 ${labelSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      context.fillStyle = "rgba(3, 25, 28, 0.3)";
      context.fillText(label, targetX + 0.5, previewY + 0.8);
      context.fillStyle = disabled ? "rgba(255,255,255,0.45)" : "rgba(255,255,252,0.94)";
      context.fillText(label, targetX, previewY);
    } else {
      const exponentText = String(exp);
      const twoSize = clamp(previewRadius * 0.68, 7, 14);
      const exponentSize = clamp(previewRadius * 0.38, 5, 9);
      context.font = `700 ${twoSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      const twoWidth = context.measureText("2").width;
      context.font = `600 ${exponentSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      const exponentWidth = context.measureText(exponentText).width;
      const totalWidth = twoWidth + exponentWidth + 1;
      const startX = targetX - totalWidth * 0.5;
      context.textAlign = "left";
      context.font = `700 ${twoSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      context.fillStyle = disabled ? "rgba(255,255,255,0.4)" : "rgba(255,255,252,0.94)";
      context.fillText("2", startX, previewY + 1);
      context.font = `600 ${exponentSize}px "Bahnschrift", "Segoe UI", sans-serif`;
      context.fillStyle = disabled ? "rgba(255,255,255,0.32)" : "rgba(255,255,252,0.8)";
      context.fillText(exponentText, startX + twoWidth + 1, previewY - previewRadius * 0.24);
    }
    context.restore();

    // Remaining stamina dots next to the preview are a nice glanceable cue.
    if (!disabled && state.stamina <= 12) {
      context.save();
      context.font = '500 7px "Bahnschrift", "Segoe UI", sans-serif';
      context.textAlign = "left";
      context.fillStyle = "rgba(255, 211, 117, 0.55)";
      context.fillText(`体力 ${state.stamina}`, targetX + previewRadius + 8, previewY + 2);
      context.restore();
    }

    // Launch flash.
    if (world.launchFlash > 0) {
      const alpha = world.launchFlash;
      context.save();
      context.globalAlpha = alpha * 0.55;
      context.beginPath();
      context.arc(world.launchFlashX, chamber.top + 4, 4 + (1 - alpha) * 22, 0, Math.PI * 2);
      context.strokeStyle = palette[1];
      context.lineWidth = 1.5;
      context.stroke();
      context.restore();
    }

    context.restore();
  }

  function drawPopFlash(timestamp) {
    if (world.popFlash <= 0) return;
    const x = world.popFlashX;
    const y = view.chamber.top + 16;
    context.save();
    context.globalAlpha = world.popFlash * 0.7;
    context.setLineDash([4, 5]);
    context.strokeStyle = "rgba(255, 224, 132, 0.8)";
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(x, y, 8 + (1 - world.popFlash) * 48, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.font = '600 8px "Bahnschrift", "Segoe UI", sans-serif';
    context.textAlign = "center";
    context.fillStyle = "rgba(255, 236, 173, 0.9)";
    context.fillText("POP!", x, y - 23 - (1 - world.popFlash) * 16);
    context.restore();
  }

  function drawGlassReflection() {
    const { w, h, railY } = view;
    context.save();
    const leftShine = context.createLinearGradient(12, 0, 72, 0);
    leftShine.addColorStop(0, "rgba(183, 255, 243, 0)");
    leftShine.addColorStop(0.28, "rgba(183, 255, 243, 0.026)");
    leftShine.addColorStop(1, "rgba(183, 255, 243, 0)");
    context.fillStyle = leftShine;
    context.fillRect(10, railY + 12, 64, h - railY - 30);

    const topShine = context.createLinearGradient(0, railY, 0, railY + 80);
    topShine.addColorStop(0, "rgba(217, 255, 248, 0.055)");
    topShine.addColorStop(0.16, "rgba(217, 255, 248, 0.01)");
    topShine.addColorStop(1, "rgba(217, 255, 248, 0)");
    context.fillStyle = topShine;
    context.fillRect(10, railY + 5, w - 20, 90);
    context.restore();

    // Top and bottom dark vignettes keep the HUD readable.
    const topVignette = context.createLinearGradient(0, 0, 0, 80);
    topVignette.addColorStop(0, "rgba(1, 7, 11, 0.22)");
    topVignette.addColorStop(1, "rgba(1, 7, 11, 0)");
    context.fillStyle = topVignette;
    context.fillRect(0, 0, w, 82);
    const bottomVignette = context.createLinearGradient(0, h - 80, 0, h);
    bottomVignette.addColorStop(0, "rgba(1, 7, 11, 0)");
    bottomVignette.addColorStop(1, "rgba(1, 7, 11, 0.27)");
    context.fillStyle = bottomVignette;
    context.fillRect(0, h - 80, w, 80);
  }

  /* ---------------------------------------------------------
     Frame loop
     --------------------------------------------------------- */

  function updateEffects(dt) {
    for (const particle of world.particles) {
      particle.life -= dt;
      if (particle.life <= 0) continue;
      particle.vy += particle.gravity * dt;
      particle.vx *= particle.drag;
      particle.vy *= particle.drag;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
    }
    world.particles = world.particles.filter((particle) => particle.life > 0);
    if (world.particles.length > 260) {
      world.particles.splice(0, world.particles.length - 260);
    }

    for (const ring of world.rings) ring.life -= dt;
    world.rings = world.rings.filter((ring) => ring.life > 0);

    for (const floater of world.floaters) {
      floater.life -= dt;
      floater.y -= dt * 12;
    }
    world.floaters = world.floaters.filter((floater) => floater.life > 0);

    world.recoil = Math.max(0, world.recoil - dt * 5.2);
    world.shake = Math.max(0, world.shake - dt * 22);
    world.popFlash = Math.max(0, world.popFlash - dt * 1.8);
  }

  function update(dt) {
    const now = performance.now();
    world.accumulator = Math.min(world.accumulator + dt, FIXED_DT * 8);
    let steps = 0;
    while (world.accumulator >= FIXED_DT && steps < 8) {
      physicsStep(FIXED_DT);
      world.accumulator -= FIXED_DT;
      steps += 1;
    }

    updateHeat(dt);
    updateEffects(dt);
    updateComboTimer(now);

    if (!state.won && state.bestExp >= C.MAX_EXP) {
      state.won = true;
      scheduleSave(100);
    }
  }

  function updateComboTimer(now) {
    if (world.combo > 1 && now - world.lastMergeAt > C.COMBO_WINDOW_MS) {
      world.combo = 1;
      updateComboUI(true);
    }
  }

  function frame(timestamp) {
    if (!world.lastFrame) world.lastFrame = timestamp;
    let dt = (timestamp - world.lastFrame) / 1000;
    world.lastFrame = timestamp;
    if (document.hidden) {
      requestAnimationFrame(frame);
      return;
    }

    if (!isModalOpen()) {
      dt = clamp(dt, 0, 0.05);
      update(dt);
    } else {
      // Keep effects alive but suspend the simulation beneath a modal.
      updateEffects(Math.min(dt, 0.03));
    }
    drawFrame(timestamp);
    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------
     Debug hooks (only with ?debug=1) and boot
     --------------------------------------------------------- */

  function installDebugApi() {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("debug")) return;
    window.__mergeGame = {
      get state() {
        return {
          stamina: state.stamina,
          bestExp: state.bestExp,
          score: state.score,
          merges: state.merges,
          charge: state.charge,
          balls: world.balls.map((ball) => ({ e: ball.e, x: ball.x, y: ball.y })),
          heat: world.heat,
          launchExp: launchExponent(),
          popupExp: popupExponent(),
          dailyAvailable: isDailyAvailable(),
        };
      },
      launch: launchBall,
      claim: () => claimDaily(el.megaOrb),
      pop: triggerPopup,
      addBall(exp, xPercent = 0.5, yPercent = 0.2) {
        const e = clamp(Math.trunc(exp), 0, C.MAX_EXP);
        const ball = pushBall({
          e,
          x: view.chamber.left + (view.chamber.right - view.chamber.left) * clamp(xPercent, 0.06, 0.94),
          y: view.chamber.top + (view.chamber.bottom - view.chamber.top) * clamp(yPercent, 0.04, 0.85),
          vx: 0,
          vy: 0,
          age: 2,
        });
        registerRecord(e, "debug");
        world.hasEverLaunched = true;
        el.emptyGuide.classList.add("is-hidden");
        refreshStatsUI();
        refreshJourneyUI();
        refreshLauncherUI();
        refreshChargeUI();
        return ball;
      },
      setStamina(value) {
        state.stamina = Math.max(0, Math.trunc(value));
        refreshStaminaUI();
        refreshAllUI();
        updateAimCursor();
      },
      setCharge(value) {
        state.charge = clamp(value, 0, C.POP_CHARGE_MAX);
        refreshChargeUI();
      },
      setBest(exp) {
        state.bestExp = clamp(exp, -1, C.MAX_EXP);
        refreshLauncherUI();
        refreshChargeUI();
        refreshJourneyUI();
      },
      setHeat(value) {
        world.heat = clamp(Number(value) || 0, 0, 100);
        updateHeatUI();
      },
      purgeNow() {
        purgeBallsForSpace();
      },
      clearBalls() {
        world.balls = [];
        world.heat = 0;
        updateHeatUI();
        scheduleSave(80);
      },
      resetDay() {
        state.lastClaimDay = null;
        refreshAllUI();
      },
      mergeSome(exp = 4, count = 2) {
        for (let i = 0; i < count; i += 1) {
          this.addBall(exp, 0.35 + (i % 2) * 0.1, 0.5);
        }
      },
      save: persistNow,
    };
  }

  function boot() {
    bindEvents();
    buildJourneyTicks();
    buildDialTicks();
    resizeCanvas();
    refreshAllUI();
    updateComboUI(true);
    updateHeatUI();
    if (loaded.isNew) {
      window.setTimeout(() => {
        showToast("欢迎来到合成大数字 · 先领取今天的巨大体力球", {
          type: "gold",
          icon: "✦",
          duration: 4200,
        });
        pulseElement(el.dailyPanel, "is-nudged");
      }, 850);
    } else if (!storageAvailable) {
      window.setTimeout(() => {
        showToast("当前浏览器无法保存进度，关闭页面后进度会丢失", {
          type: "danger",
          icon: "!",
          duration: 4200,
        });
      }, 900);
    }
    if (state.charge >= C.POP_CHARGE_MAX) {
      window.setTimeout(() => {
        showToast("弹出型数字发射器已经充满，点击弹出数字", {
          type: "gold",
          icon: "↑",
          duration: 2600,
        });
      }, 1400);
    }
    installDebugApi();
    requestAnimationFrame(frame);
    window.setInterval(clockTick, 500);
    window.setInterval(() => {
      if (!isModalOpen()) {
        clockTick(true);
        scheduleSave(1000);
      }
    }, 5000);
    clockTick(true);
    updateAimCursor();
  }

  function buildJourneyTicks() {
    if (!el.journeyTicks || el.journeyTicks.children.length) return;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < C.MAX_EXP + 1; i += 1) {
      const tick = document.createElement("i");
      fragment.appendChild(tick);
    }
    el.journeyTicks.appendChild(fragment);
  }

  function buildDialTicks() {
    if (!el.dialTicks || el.dialTicks.children.length) return;
    const svgNamespace = "http://www.w3.org/2000/svg";
    for (let i = 0; i < 36; i += 1) {
      const angle = (i / 36) * Math.PI * 2 - Math.PI / 2;
      const outer = 47;
      const inner = i % 3 === 0 ? 41 : 44;
      const line = document.createElementNS(svgNamespace, "line");
      line.setAttribute("x1", String(66 + Math.cos(angle) * inner));
      line.setAttribute("y1", String(66 + Math.sin(angle) * inner));
      line.setAttribute("x2", String(66 + Math.cos(angle) * outer));
      line.setAttribute("y2", String(66 + Math.sin(angle) * outer));
      el.dialTicks.appendChild(line);
    }
  }

  boot();
})();
