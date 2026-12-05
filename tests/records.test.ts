import { test } from "node:test";
import assert from "node:assert/strict";
import {
  excerpt,
  recordMatches,
  recordPayload,
  sortRecords,
  validateRecordBody,
  validateRecordPassword,
  validateRecordTarget,
  type RecordFormValues,
} from "../src/utils/records.ts";
import type { PlayRecord } from "../src/types/index.ts";

const values = (patch: Partial<RecordFormValues> = {}): RecordFormValues =>
  ({ sessionId: "", eventId: "5", body: " 본문 ", visibility: "public", password: "", ...patch });
const saved: PlayRecord = {
  id: 1, sessionId: null, eventId: 5, body: "본문", visibility: "protected", createdAt: "2026-12-01T00:00:00Z", updatedAt: "",
};

test("연결 대상은 세션이나 일정 중 하나 이상 필요하다", () => {
  assert.notEqual(validateRecordTarget("", ""), true);
  assert.equal(validateRecordTarget("3", ""), true);
  assert.equal(validateRecordTarget("", "5"), true);
  assert.equal(validateRecordTarget("3", "5"), true);
});

test("본문은 공백만 있으면 안 되고 공백을 뺀 10000자까지 된다", () => {
  assert.notEqual(validateRecordBody("   "), true);
  assert.equal(validateRecordBody(` ${"가".repeat(10000)} `), true);
  assert.match(String(validateRecordBody("가".repeat(10001))), /10000자/);
});

test("비밀번호는 보호일 때만 검사하고, 기존 보호글 수정은 비워 두면 유지된다", () => {
  assert.equal(validateRecordPassword("public", "", false), true);
  assert.equal(validateRecordPassword("private", "", false), true);
  assert.notEqual(validateRecordPassword("protected", "", false), true); // 새로 보호
  assert.equal(validateRecordPassword("protected", "", true), true); // 기존 보호글, 안 바꿈
  assert.equal(validateRecordPassword("protected", "a", false), true); // 1자 가능
  assert.equal(validateRecordPassword("protected", " a ", false), true); // 앞뒤 공백 포함 가능
  assert.equal(validateRecordPassword("protected", "a".repeat(100), false), true);
  assert.match(String(validateRecordPassword("protected", "a".repeat(101), false)), /1~100자/);
  assert.match(String(validateRecordPassword("protected", "   ", false)), /공백/); // 공백만 불가
  assert.match(String(validateRecordPassword("protected", "  ", true)), /공백/); // 수정에서도 공백만은 불가
});

test("새 기록 요청은 공백을 지운 본문과 숫자 id를 보내고, 비밀번호는 보호일 때만 넣는다", () => {
  assert.deepEqual(recordPayload(values()), { body: "본문", sessionId: null, eventId: 5, visibility: "public" });
  assert.deepEqual(recordPayload(values({ password: "abcd" })), { body: "본문", sessionId: null, eventId: 5, visibility: "public" });
  assert.deepEqual(recordPayload(values({ visibility: "protected", password: "abcd", sessionId: "3" })),
    { body: "본문", sessionId: 3, eventId: 5, visibility: "protected", password: "abcd" });
});

test("수정 요청은 바뀐 항목만 보내고, 비밀번호는 입력했을 때만 보낸다", () => {
  assert.deepEqual(recordPayload(values({ visibility: "protected" }), saved), {});
  assert.deepEqual(recordPayload(values({ visibility: "protected", password: "newpw" }), saved), { password: "newpw" });
  assert.deepEqual(recordPayload(values({ visibility: "private", body: "고침", password: "ignored" }), saved),
    { body: "고침", visibility: "private" });
  assert.deepEqual(recordPayload(values({ visibility: "protected", eventId: "", sessionId: "2" }), saved),
    { sessionId: 2, eventId: null });
});

test("목록 도우미: 본문 일부, 검색, 정렬", () => {
  assert.equal(excerpt("한 줄\n두 줄", 120), "한 줄 두 줄");
  assert.equal(excerpt("가".repeat(5), 3), "가가가…");
  assert.equal(recordMatches(saved, "", {}), true);
  assert.equal(recordMatches(saved, "본", {}), true);
  assert.equal(recordMatches(saved, "coc", { session: "CoC 캠페인" }), true);
  assert.equal(recordMatches(saved, "없음", { event: "1화" }), false);
  const older = { ...saved, id: 2, createdAt: "2026-11-01T00:00:00Z" };
  assert.deepEqual(sortRecords([older, saved], "newest").map((r) => r.id), [1, 2]);
  assert.deepEqual(sortRecords([saved, older], "oldest").map((r) => r.id), [2, 1]);
});
