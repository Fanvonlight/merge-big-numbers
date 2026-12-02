/*!
 * 合成大数字 · Core rules
 * Shared by the browser game and the Node test suite.
 */
(function initCore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.MergeCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function buildCore() {
  "use strict";

  const MAX_EXP = 63;
  const DAILY_GRANT = 1024;
  const STARTING_STAMINA = 64;
  const LAUNCH_COST = 1;
  const LAUNCH_LAG = 3;
  const POPUP_OFFSET = 2;
  const POP_CHARGE_MAX = 100;
  const COMBO_WINDOW_MS = 1600;
  const SAVE_VERSION = 1;

  const MILESTONE_EXPS = [0, 4, 8, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 63];

  const SUPERSCRIPT_DIGITS = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"];

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function pow2(exp) {
    const safeExp = Math.trunc(Number(exp));
    if (!Number.isFinite(safeExp) || safeExp < 0) return 0n;
    return 1n << BigInt(Math.min(safeExp, MAX_EXP));
  }

  function groupDigits(digits) {
    return String(digits).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function exactValue(exp) {
    return groupDigits(pow2(exp).toString());
  }

  function superscript(value) {
    return String(value)
      .split("")
      .map((char) => (char >= "0" && char <= "9" ? SUPERSCRIPT_DIGITS[Number(char)] : char))
      .join("");
  }

  function powerText(exp) {
    const safeExp = Math.trunc(Number(exp));
    if (safeExp < 0) return "—";
    if (safeExp === 0) return "1";
    return `2^${safeExp}`;
  }

  function powerHtml(exp) {
    const safeExp = Math.trunc(Number(exp));
    if (safeExp < 0) return "—";
    if (safeExp === 0) return "1";
    return `2<sup>${safeExp}</sup>`;
  }

  function ballLabel(exp) {
    const safeExp = Math.trunc(Number(exp));
    if (safeExp < 0) return "—";
    if (safeExp < 10) return String(2 ** safeExp);
    return `2^${safeExp}`;
  }

  function launchExpFor(bestExp) {
    const safeBest = Number.isFinite(bestExp) ? Math.trunc(bestExp) : -1;
    return clamp(safeBest - LAUNCH_LAG, 0, MAX_EXP);
  }

  function popupExpFor(launchExp) {
    return clamp(Math.trunc(Number(launchExp) || 0) + POPUP_OFFSET, 0, MAX_EXP);
  }

  function mergeScore(resultExp, combo) {
    const exp = clamp(Math.trunc(Number(resultExp) || 0), 0, MAX_EXP);
    const chain = clamp(Math.trunc(Number(combo) || 1), 1, 12);
    return (exp + 1) * 10 * chain;
  }

  function mergeCharge(combo) {
    const chain = clamp(Math.trunc(Number(combo) || 1), 1, 12);
    return 7 + Math.min(8, Math.max(0, chain - 1) * 2);
  }

  function progressPercent(bestExp) {
    const safeBest = Number.isFinite(bestExp) ? Math.trunc(bestExp) : -1;
    if (safeBest < 0) return 0;
    return clamp(((safeBest + 1) / (MAX_EXP + 1)) * 100, 0, 100);
  }

  function nextMilestone(bestExp) {
    const safeBest = Number.isFinite(bestExp) ? Math.trunc(bestExp) : -1;
    for (let i = 0; i < MILESTONE_EXPS.length; i += 1) {
      if (MILESTONE_EXPS[i] > safeBest) return MILESTONE_EXPS[i];
    }
    return MAX_EXP;
  }

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function dayKey(date) {
    const d = date instanceof Date ? date : new Date(date);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function nextMidnight(date) {
    const d = date instanceof Date ? new Date(date.getTime()) : new Date(date);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
  }

  function msUntilNextMidnight(date) {
    const now = date instanceof Date ? date : new Date(date);
    return Math.max(0, nextMidnight(now).getTime() - now.getTime());
  }

  function formatCountdown(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }

  function isDailyReady(lastClaimDay, now) {
    return lastClaimDay !== dayKey(now);
  }

  function formatDuration(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) return `${hours}小时${minutes}分`;
    if (minutes > 0) return `${minutes}分${seconds}秒`;
    return `${seconds}秒`;
  }

  return {
    MAX_EXP,
    DAILY_GRANT,
    STARTING_STAMINA,
    LAUNCH_COST,
    LAUNCH_LAG,
    POPUP_OFFSET,
    POP_CHARGE_MAX,
    COMBO_WINDOW_MS,
    SAVE_VERSION,
    MILESTONE_EXPS,
    clamp,
    pow2,
    groupDigits,
    exactValue,
    superscript,
    powerText,
    powerHtml,
    ballLabel,
    launchExpFor,
    popupExpFor,
    mergeScore,
    mergeCharge,
    progressPercent,
    nextMilestone,
    dayKey,
    nextMidnight,
    msUntilNextMidnight,
    formatCountdown,
    isDailyReady,
    formatDuration,
  };
});
