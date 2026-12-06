import { test } from "node:test";
import assert from "node:assert/strict";
import { countUpAt, easeOutCubic, prefersReducedMotion } from "../src/utils/motion.ts";

test("easeOutCubic은 0에서 시작해 1에서 끝나고 범위 밖 값은 자른다", () => {
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.equal(easeOutCubic(-1), 0);
  assert.equal(easeOutCubic(2), 1);
  assert.ok(easeOutCubic(0.5) > 0.5, "처음이 빠르다");
});

test("숫자 올라가는 효과: 0에서 시작해 끝나면 정확히 목표값이고 중간값은 줄지 않는다", () => {
  assert.equal(countUpAt(12, 0, 700), 0);
  assert.equal(countUpAt(12, 700, 700), 12);
  assert.equal(countUpAt(12, 5000, 700), 12);
  assert.equal(countUpAt(0, 100, 700), 0);
  let previous = 0;
  for (let t = 0; t <= 700; t += 50) {
    const value = countUpAt(12, t, 700);
    assert.ok(Number.isInteger(value) && value >= previous && value <= 12);
    previous = value;
  }
  assert.equal(countUpAt(7, 10, 0), 7, "시간이 0이면 바로 목표값");
});

test("브라우저가 아닌 곳에서는 움직임 줄이기를 false로 본다", () => {
  assert.equal(prefersReducedMotion(), false);
});
