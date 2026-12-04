import { test } from "node:test";
import assert from "node:assert/strict";
import { addMonths, groupByDate, monthRange } from "../src/utils/month.ts";

test("월의 첫날과 마지막 날을 YYYY-MM-DD로 계산한다", () => {
  assert.deepEqual(monthRange({ year: 2026, month: 12 }), { from: "2026-12-01", to: "2026-12-31" });
  assert.deepEqual(monthRange({ year: 2026, month: 4 }), { from: "2026-04-01", to: "2026-04-30" });
});

test("2월 마지막 날은 윤년을 반영한다", () => {
  assert.equal(monthRange({ year: 2027, month: 2 }).to, "2027-02-28");
  assert.equal(monthRange({ year: 2028, month: 2 }).to, "2028-02-29");
});

test("이전·다음 달 이동은 해가 바뀌는 경계를 넘는다", () => {
  assert.deepEqual(addMonths({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 });
  assert.deepEqual(addMonths({ year: 2027, month: 1 }, -1), { year: 2026, month: 12 });
  assert.deepEqual(addMonths({ year: 2026, month: 5 }, -17), { year: 2024, month: 12 });
});

test("일정을 날짜별로 묶고 순서를 유지한다", () => {
  const items = [
    { id: 1, eventDate: "2026-12-01" },
    { id: 2, eventDate: "2026-12-01" },
    { id: 3, eventDate: "2026-12-05" },
  ];
  assert.deepEqual(groupByDate(items).map(([date, list]) => [date, list.map((item) => item.id)]), [
    ["2026-12-01", [1, 2]],
    ["2026-12-05", [3]],
  ]);
  assert.deepEqual(groupByDate([]), []);
});
