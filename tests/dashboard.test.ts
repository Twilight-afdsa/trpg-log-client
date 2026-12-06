import { test } from "node:test";
import assert from "node:assert/strict";
import { countMonthPlays, countOpenPolls, countRecordsToWrite, recentRange } from "../src/utils/dashboard.ts";
import type { PlayEvent, PlayRecord, Poll } from "../src/types/index.ts";

const event = (id: number, status: PlayEvent["status"]) => ({ id, status } as PlayEvent);
const record = (id: number, eventId: number | null, sessionId: number | null = null) =>
  ({ id, eventId, sessionId } as PlayRecord);

test("이번 달 플레이는 이번 달 일정 중 완료(done)만 센다", () => {
  assert.equal(countMonthPlays([event(1, "done"), event(2, "planned"), event(3, "in_progress"), event(4, "done")]), 2);
  assert.equal(countMonthPlays([]), 0);
});

test("조율 중은 open 조율만 센다", () => {
  const polls = (["open", "confirmed", "closed", "open"] as const).map((status, id) => ({ id, status } as Poll));
  assert.equal(countOpenPolls(polls), 2);
});

test("작성할 기록은 완료 일정 중 그 일정에 연결된 기록이 없는 수다", () => {
  const events = [event(1, "done"), event(2, "done"), event(3, "planned"), event(4, "done")];
  // 1번 일정은 기록 있음, 3번은 예정이라 제외, 세션에만 연결된 기록은 일정 기록으로 보지 않음
  const records = [record(10, 1), record(11, 3), record(12, null, 99)];
  assert.equal(countRecordsToWrite(events, records), 2);
  assert.equal(countRecordsToWrite(events, []), 3);
  assert.equal(countRecordsToWrite([], records), 0);
});

test("작성할 기록 조회 범위는 오늘까지 92일(서버 한도)이다", () => {
  assert.deepEqual(recentRange("2026-12-05"), { from: "2026-09-05", to: "2026-12-05" });
});

import { upcomingEvents, UPCOMING_LIMIT } from "../src/utils/dashboard.ts";

const at = (id: number, eventDate: string, startTime: string, status: PlayEvent["status"] = "planned") =>
  ({ id, eventDate, startTime, status } as PlayEvent);

test("다가오는 일정: 오늘 포함 이후, 완료 제외, 날짜·시각 순 최대 5개", () => {
  const events = [
    at(1, "2026-12-05", "20:00"), // 어제
    at(2, "2026-12-06", "09:00", "done"), // 오늘이지만 완료
    at(3, "2026-12-06", "21:00"),
    at(4, "2026-12-06", "13:00", "in_progress"),
    at(5, "2026-12-20", "20:00"),
    at(6, "2026-12-10", "20:00"),
    at(7, "2026-12-10", "19:00"),
    at(8, "2027-01-02", "20:00"),
    at(9, "2026-12-31", "20:00"),
  ];
  assert.deepEqual(upcomingEvents(events, "2026-12-06").map((e) => e.id), [4, 3, 7, 6, 5]);
  assert.equal(UPCOMING_LIMIT, 5);
  assert.deepEqual(upcomingEvents(events, "2026-12-06", 10).map((e) => e.id), [4, 3, 7, 6, 5, 9, 8]);
  assert.deepEqual(upcomingEvents([], "2026-12-06"), []);
  assert.deepEqual(upcomingEvents([at(1, "2026-12-01", "20:00")], "2026-12-06"), []);
});
