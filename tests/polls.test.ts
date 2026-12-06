import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answerKey,
  answerMap,
  answersPayload,
  commonDays,
  datesBetween,
  initialAnswers,
  initialMemoMode,
  MAX_MEMO,
  memoText,
  validateMemo,
  nextAnswer,
  respondedMemberIds,
  memberAnswers,
  parseMemberNames,
  recallMember,
  rememberMember,
  validateMemberNames,
} from "../src/utils/polls.ts";

const responses = [
  { memberId: 1, pollDateId: 10, answer: "yes" as const },
  { memberId: 1, pollDateId: 11, answer: "no" as const },
  { memberId: 2, pollDateId: 10, answer: "maybe" as const },
];

test("응답을 멤버×날짜로 찾고, 한 멤버의 응답만 꺼낸다", () => {
  const map = answerMap(responses);
  assert.equal(map.get(answerKey(1, 11)), "no");
  assert.equal(map.get(answerKey(2, 11)), undefined);
  assert.deepEqual(memberAnswers(responses, 1), { 10: "yes", 11: "no" });
  assert.deepEqual(memberAnswers(responses, 3), {});
});

test("참여자 이름은 줄바꿈·쉼표로 나누고 공백·빈 칸을 정리한다", () => {
  assert.deepEqual(parseMemberNames(" 세리\n민준, 하늘 ,,\n\n"), ["세리", "민준", "하늘"]);
});

test("참여자 이름 검사: 1~30명, 40자 이하, 중복 금지", () => {
  assert.equal(validateMemberNames("세리, 민준"), true);
  assert.match(String(validateMemberNames(" , ")), /한 명 이상/);
  assert.match(String(validateMemberNames("세리, 세리")), /두 번/);
  assert.match(String(validateMemberNames("a".repeat(41))), /40자/);
  assert.match(String(validateMemberNames(Array.from({ length: 31 }, (_, i) => `p${i}`).join(","))), /30명/);
});

test("기간은 시작일~종료일을 모두 포함하고 93일까지만 허용한다", () => {
  assert.deepEqual(datesBetween("2026-12-30", "2027-01-02"), {
    dates: ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"],
  });
  assert.deepEqual(datesBetween("2026-12-05", "2026-12-05"), { dates: ["2026-12-05"] });
  // 2027-01-01 + 92일 = 2027-04-03 → 93일(경계), 하루 더 → 94일
  const max = datesBetween("2027-01-01", "2027-04-03");
  assert.ok("dates" in max && max.dates.length === 93 && max.dates.at(-1) === "2027-04-03");
  const over = datesBetween("2027-01-01", "2027-04-04");
  assert.ok("error" in over && /93일/.test(over.error));
  assert.ok("error" in datesBetween("2027-01-02", "2027-01-01"));
  assert.ok("error" in datesBetween("", "2027-01-01"));
});

test("칸 클릭 순환: 기본은 가능↔불가능, 미정 모드는 미정↔가능", () => {
  assert.equal(nextAnswer("yes", false), "no");
  assert.equal(nextAnswer("no", false), "yes");
  assert.equal(nextAnswer("maybe", false), "yes");
  assert.equal(nextAnswer("yes", true), "maybe");
  assert.equal(nextAnswer("no", true), "maybe");
  assert.equal(nextAnswer("maybe", true), "yes");
});

test("처음 응답은 모두 가능, 저장한 값이 있으면 그 값이고, 저장 본문은 모든 날짜를 담는다", () => {
  const answers = initialAnswers([10, 11, 12], { 11: "no" });
  assert.deepEqual(answers, { 10: "yes", 11: "no", 12: "yes" });
  assert.deepEqual(answersPayload([10, 11, 12], answers), [
    { pollDateId: 10, answer: "yes" },
    { pollDateId: 11, answer: "no" },
    { pollDateId: 12, answer: "yes" },
  ]);
});

test("공통 가능일은 응답한 참여자만 기준으로 계산하고 미응답 수를 따로 센다", () => {
  const dates = [{ id: 10 }, { id: 11 }, { id: 12 }];
  const members = [
    { id: 1, name: "가가", claimed: false },
    { id: 2, name: "나나", claimed: false },
    { id: 3, name: "다다", claimed: false }, // 미응답
  ];
  const answers = [
    { memberId: 1, pollDateId: 10, answer: "yes" as const },
    { memberId: 2, pollDateId: 10, answer: "yes" as const },
    { memberId: 1, pollDateId: 11, answer: "yes" as const },
    { memberId: 2, pollDateId: 11, answer: "maybe" as const },
    { memberId: 1, pollDateId: 12, answer: "no" as const },
    { memberId: 2, pollDateId: 12, answer: "yes" as const },
  ];
  const result = commonDays(dates, members, answers);
  assert.equal(result.respondedCount, 2);
  assert.equal(result.noAnswerCount, 1);
  assert.equal(result.days.get(10)?.level, "all");
  assert.equal(result.days.get(11)?.level, "maybe");
  assert.equal(result.days.get(12)?.level, "none");
  assert.deepEqual([...respondedMemberIds(answers)].sort(), [1, 2]);
  // 아무도 응답하지 않았으면 공통 가능일도 없다
  assert.equal(commonDays(dates, members, []).days.get(10)?.level, "none");
});

test("고른 멤버를 저장소에 기억하고, 저장소가 실패해도 예외를 내지 않는다", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
  rememberMember(storage, "tok", 7);
  assert.equal(recallMember(storage, "tok"), 7);
  assert.equal(recallMember(storage, "other"), null);
  rememberMember(storage, "tok", null);
  assert.equal(recallMember(storage, "tok"), null);

  const broken = {
    getItem: () => { throw new Error("blocked"); },
    setItem: () => { throw new Error("blocked"); },
    removeItem: () => { throw new Error("blocked"); },
  };
  assert.doesNotThrow(() => rememberMember(broken, "tok", 1));
  assert.equal(recallMember(broken, "tok"), null);
  assert.equal(recallMember(undefined, "tok"), null);
});

test("메모는 앞뒤 공백을 뺀 500자까지 허용하고, 비어 있으면 표에 '-'로 보인다", () => {
  assert.equal(MAX_MEMO, 500);
  assert.equal(validateMemo(""), true);
  assert.equal(validateMemo(`  ${"가".repeat(500)}  `), true);
  assert.match(String(validateMemo("가".repeat(501))), /500자/);
  assert.equal(memoText(null), "-");
  assert.equal(memoText(undefined), "-");
  assert.equal(memoText("   "), "-");
  assert.equal(memoText(" 주말만\n가능 "), "주말만\n가능");
});

test("내 줄 메모는 응답·메모가 모두 없을 때만 바로 입력 상태이고, 그 외는 보기 상태다", () => {
  assert.equal(initialMemoMode(false, null), "edit");
  assert.equal(initialMemoMode(false, undefined), "edit");
  assert.equal(initialMemoMode(false, "   "), "edit");
  assert.equal(initialMemoMode(false, "주말만 가능"), "view");
  assert.equal(initialMemoMode(true, null), "view"); // 응답했는데 메모가 비어 있으면 "-" + 수정
  assert.equal(initialMemoMode(true, "주말만 가능"), "view");
});

import { confirmExtras, mergeApplied } from "../src/utils/polls.ts";
import type { PlayEvent } from "../src/types/index.ts";

test("확정 일괄 지정: 선택 안 하면 null(수정 요청 없음), 고른 것만 숫자로 보낸다", () => {
  assert.equal(confirmExtras("", ""), null);
  assert.deepEqual(confirmExtras("3", ""), { categoryId: 3 });
  assert.deepEqual(confirmExtras("", "5"), { sessionId: 5 });
  assert.deepEqual(confirmExtras("3", "5"), { categoryId: 3, sessionId: 5 });
});

test("확정 일괄 지정 결과: 성공한 일정은 수정값으로, 실패한 일정은 확정 값 그대로 두고 실패 수를 센다", () => {
  const event = (id: number, categoryId: number | null = null) => ({ id, categoryId } as PlayEvent);
  const created = [event(1), event(2), event(3)];
  const all = mergeApplied(created, created.map((e) => ({ status: "fulfilled", value: event(e.id, 9) } as const)));
  assert.equal(all.failed, 0);
  assert.deepEqual(all.events.map((e) => e.categoryId), [9, 9, 9]);
  const partial = mergeApplied(created, [
    { status: "fulfilled", value: event(1, 9) },
    { status: "rejected", reason: new Error("404") },
    { status: "fulfilled", value: event(3, 9) },
  ]);
  assert.equal(partial.failed, 1);
  assert.deepEqual(partial.events.map((e) => [e.id, e.categoryId]), [[1, 9], [2, null], [3, 9]]);
  assert.deepEqual(mergeApplied([], []), { events: [], failed: 0 });
});

import { confirmedDateRows } from "../src/utils/polls.ts";

test("확정된 날짜: 필드가 없거나 비면 [](영역 숨김)", () => {
  assert.deepEqual(confirmedDateRows(undefined), []);
  assert.deepEqual(confirmedDateRows(null), []);
  assert.deepEqual(confirmedDateRows([]), []);
  assert.deepEqual(confirmedDateRows("2027-01-02"), []);
});

test("확정된 날짜: 날짜·시간 순으로 정렬하고 endTime이 null이면 시작 시간만 보여 준다", () => {
  const rows = confirmedDateRows([
    { date: "2027-01-09", startTime: "19:30", endTime: null },
    { date: "2027-01-02", startTime: "20:00", endTime: "23:00" },
  ]);
  assert.deepEqual(rows.map(({ date, time }) => [date, time]), [
    ["2027년 1월 2일 (토)", "20:00 ~ 23:00"],
    ["2027년 1월 9일 (토)", "19:30"],
  ]);
  assert.equal(new Set(rows.map((row) => row.key)).size, 2);
});

test("확정된 날짜: 형식이 틀린 항목은 건너뛴다", () => {
  const rows = confirmedDateRows([{ date: "2027-01-02", startTime: "20:00", endTime: "23:00" }, { date: "bad", startTime: "20:00" }, null, {}]);
  assert.equal(rows.length, 1);
});

import { pollConfirmedDates, pollEventRanges } from "../src/utils/polls.ts";

test("조율 상세 확정 날짜 조회 범위: 조율 기간을 덮고 서버 한도(92일 차이)를 넘지 않게 나눈다", () => {
  assert.deepEqual(pollEventRanges([]), []);
  assert.deepEqual(pollEventRanges([{ date: "2027-01-09" }, { date: "2027-01-02" }]), [{ from: "2027-01-02", to: "2027-01-09" }]);
  // 최대 조율 기간 93일(차이 92일)은 한 번에 조회
  assert.deepEqual(pollEventRanges([{ date: "2027-01-01" }, { date: "2027-04-03" }]), [{ from: "2027-01-01", to: "2027-04-03" }]);
  // 그보다 길면 겹치지 않게 나눔
  assert.deepEqual(pollEventRanges([{ date: "2027-01-01" }, { date: "2027-01-10" }], 4), [
    { from: "2027-01-01", to: "2027-01-05" },
    { from: "2027-01-06", to: "2027-01-10" },
  ]);
});

test("조율 상세 확정 날짜: 이 조율(pollId)의 일정만, 중복 없이 날짜·시각만 뽑는다", () => {
  const ev = (id: number, pollId: number | null, eventDate: string, endTime: string | null = null) =>
    ({ id, pollId, eventDate, startTime: "20:00", endTime, title: "비밀 제목", categoryId: 1 } as unknown as PlayEvent);
  const events = [ev(1, 7, "2027-01-02", "23:00"), ev(2, 8, "2027-01-03"), ev(3, null, "2027-01-04"), ev(4, 7, "2027-01-09"), ev(1, 7, "2027-01-02", "23:00")];
  assert.deepEqual(pollConfirmedDates(events, 7), [
    { date: "2027-01-02", startTime: "20:00", endTime: "23:00" },
    { date: "2027-01-09", startTime: "20:00", endTime: null },
  ]);
  assert.deepEqual(pollConfirmedDates(events, 99), []);
});
