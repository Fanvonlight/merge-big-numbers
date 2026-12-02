"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const Core = require("../js/core.js");

test("大数运算精确到 2^63", () => {
  assert.equal(Core.pow2(0), 1n);
  assert.equal(Core.pow2(10), 1024n);
  assert.equal(Core.pow2(63), 9223372036854775808n);
  assert.equal(Core.exactValue(63), "9,223,372,036,854,775,808");
  assert.equal(Core.exactValue(-1), "0");
  assert.equal(Core.pow2(99), Core.pow2(63), "超过上限时钳制在 2^63");
});

test("球面标签与幂次文本", () => {
  assert.equal(Core.ballLabel(0), "1");
  assert.equal(Core.ballLabel(9), "512");
  assert.equal(Core.ballLabel(10), "2^10");
  assert.equal(Core.ballLabel(63), "2^63");
  assert.equal(Core.powerText(0), "1");
  assert.equal(Core.powerText(-1), "—");
  assert.equal(Core.superscript(63), "⁶³");
  assert.equal(Core.powerHtml(63), "2<sup>63</sup>");
});

test("点击发射器等级：最高纪录向前 3 级", () => {
  assert.equal(Core.launchExpFor(-1), 0);
  assert.equal(Core.launchExpFor(0), 0);
  assert.equal(Core.launchExpFor(3), 0);
  assert.equal(Core.launchExpFor(4), 1);
  assert.equal(Core.launchExpFor(20), 17);
  assert.equal(Core.launchExpFor(63), 60);
});

test("弹出数字等级与 2^63 上限", () => {
  assert.equal(Core.popupExpFor(0), 2);
  assert.equal(Core.popupExpFor(10), 12);
  assert.equal(Core.popupExpFor(61), 63);
  assert.equal(Core.popupExpFor(63), 63);
});

test("连击得分与弹出充能随连击提高", () => {
  assert.ok(Core.mergeScore(1, 1) > 0);
  assert.ok(Core.mergeScore(10, 4) > Core.mergeScore(10, 1));
  assert.equal(Core.mergeScore(63, 1), 640);
  assert.equal(Core.mergeCharge(1), 7);
  assert.equal(Core.mergeCharge(5), 15);
  assert.equal(Core.mergeCharge(99), 15);
});

test("每日刷新以本地零点为界", () => {
  const late = new Date(2026, 11, 2, 23, 59, 59, 500);
  const after = new Date(2026, 11, 3, 0, 0, 0, 0);
  assert.equal(Core.dayKey(late), "2026-12-02");
  assert.equal(Core.dayKey(after), "2026-12-03");
  assert.equal(Core.msUntilNextMidnight(late), 500);
  assert.equal(Core.formatCountdown(500), "00:00:01");
  assert.equal(Core.formatCountdown(3661_000), "01:01:01");
  assert.equal(Core.isDailyReady("2026-12-02", late), false);
  assert.equal(Core.isDailyReady("2026-12-02", after), true);
  assert.equal(Core.isDailyReady(null, after), true);
});

test("跨月与闰年刷新", () => {
  const leap = new Date(2028, 1, 28, 12, 0, 0);
  assert.equal(Core.dayKey(Core.nextMidnight(leap)), "2028-02-29");
  const leapEnd = new Date(2028, 1, 29, 23, 59, 0);
  assert.equal(Core.dayKey(Core.nextMidnight(leapEnd)), "2028-03-01");
});

test("进度与里程碑", () => {
  assert.equal(Core.progressPercent(-1), 0);
  assert.equal(Core.progressPercent(63), 100);
  assert.ok(Core.progressPercent(10) > Core.progressPercent(9));
  assert.equal(Core.nextMilestone(-1), 0);
  assert.equal(Core.nextMilestone(5), 8);
  assert.equal(Core.nextMilestone(62), 63);
  assert.equal(Core.nextMilestone(63), 63);
});
