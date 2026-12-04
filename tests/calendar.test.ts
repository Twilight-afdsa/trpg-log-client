import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  formatYearMonth,
  gridRange,
  localDateString,
  monthGrid,
  parseDateList,
  parseYearMonth,
  toggleDate,
} from "../src/utils/calendar.ts";
import { addMonths } from "../src/utils/month.ts";

test("월 격자는 일요일에 시작하고 1일·말일이 있는 주까지만 만든다", () => {
  // 2026-12-01은 화요일 → 첫 칸은 11-29(일)
  const grid = monthGrid({ year: 2026, month: 12 });
  assert.equal(grid.length, 5);
  assert.ok(grid.every((week) => week.length === 7));
  assert.deepEqual(grid[0]?.[0], { date: "2026-11-29", day: 29, inMonth: false });
  assert.deepEqual(grid[0]?.[2], { date: "2026-12-01", day: 1, inMonth: true });
  assert.deepEqual(gridRange(grid), { from: "2026-11-29", to: "2027-01-02" });
});

test("6주가 필요한 달과 4주로 끝나는 달", () => {
  // 2026-08-01은 토요일, 31일 → 6주
  assert.equal(monthGrid({ year: 2026, month: 8 }).length, 6);
  // 2026-02-01은 일요일, 28일 → 4주
  const feb = monthGrid({ year: 2026, month: 2 });
  assert.equal(feb.length, 4);
  assert.deepEqual(gridRange(feb), { from: "2026-02-01", to: "2026-02-28" });
});

test("날짜 더하기는 달·해·윤년 경계를 넘는다", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-03-01", -1), "2028-02-29");
  assert.equal(addDays("2026-01-01", -1), "2025-12-31");
});

test("현지 날짜 문자열은 시간대 변환 없이 만든다", () => {
  // 현지 시각 2026-12-05 00:30 → toISOString이면 한국에서 12-04가 되지만 여기서는 12-05
  assert.equal(localDateString(new Date(2026, 11, 5, 0, 30)), "2026-12-05");
});

test("날짜 선택 토글: 넣으면 날짜순, 다시 누르면 빠진다", () => {
  const one = toggleDate([], "2026-12-10");
  const two = toggleDate(one, "2026-12-03");
  assert.deepEqual(two, ["2026-12-03", "2026-12-10"]);
  assert.deepEqual(toggleDate(two, "2026-12-10"), ["2026-12-03"]);
  assert.deepEqual(one, ["2026-12-10"]); // 원래 배열은 바꾸지 않는다
});

test("월 이동과 주소의 연월 값", () => {
  assert.deepEqual(addMonths({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 });
  assert.equal(formatYearMonth({ year: 2027, month: 1 }), "2027-01");
  assert.deepEqual(parseYearMonth("2026-03"), { year: 2026, month: 3 });
  assert.equal(parseYearMonth("2026-13"), null);
  assert.equal(parseYearMonth(null), null);
});

test("주소의 날짜 목록은 올바른 날짜만 중복 없이 정렬한다", () => {
  assert.deepEqual(parseDateList("2026-12-10,2026-12-03,2026-12-10,2026-02-30,abc"), [
    "2026-12-03",
    "2026-12-10",
  ]);
  assert.deepEqual(parseDateList(null), []);
});

import { validateEndTime } from "../src/utils/calendar.ts";

test("종료 시각은 비어 있거나 시작보다 늦어야 한다", () => {
  assert.equal(validateEndTime("19:00", ""), true);
  assert.equal(validateEndTime("19:00", "22:30"), true);
  assert.match(String(validateEndTime("19:00", "19:00")), /이후/);
  assert.match(String(validateEndTime("19:00", "18:59")), /이후/);
});

import { idOrNull } from "../src/utils/calendar.ts";

test("선택 상자 값을 서버 ID로 바꾼다", () => {
  assert.equal(idOrNull(""), null);
  assert.equal(idOrNull("12"), 12);
});
