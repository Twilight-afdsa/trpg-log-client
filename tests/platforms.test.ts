import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPlatforms, parsePlatforms, validatePlatforms } from "../src/utils/platforms.ts";

test("쉼표로 나누고 앞뒤 공백·빈 칸·중복을 정리한다", () => {
  assert.deepEqual(parsePlatforms(" Discord, Roll20 ,, Discord ,"), ["Discord", "Roll20"]);
  assert.deepEqual(parsePlatforms(""), []);
  assert.deepEqual(parsePlatforms(" , , "), []);
});

test("배열을 다시 쉼표 글자로 바꾸면 같은 배열로 돌아온다", () => {
  const list = ["Discord", "오프라인"];
  assert.deepEqual(parsePlatforms(formatPlatforms(list)), list);
});

test("10개 이하·각 40자 이하만 통과한다", () => {
  assert.equal(validatePlatforms(Array.from({ length: 10 }, (_, i) => `p${i}`).join(",")), true);
  assert.match(String(validatePlatforms(Array.from({ length: 11 }, (_, i) => `p${i}`).join(","))), /10개/);
  assert.equal(validatePlatforms("a".repeat(40)), true);
  assert.match(String(validatePlatforms("a".repeat(41))), /40자/);
});
