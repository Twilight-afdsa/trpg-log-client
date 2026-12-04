import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldClearQueryCache } from "../src/utils/queryCache.ts";

test("처음 세션 복원(undefined → id)에서는 캐시를 비우지 않는다", () => {
  assert.equal(shouldClearQueryCache(undefined, "user-a"), false);
});

test("로그인하지 않은 상태가 이어지면(undefined → undefined) 비우지 않는다", () => {
  assert.equal(shouldClearQueryCache(undefined, undefined), false);
});

test("로그아웃(id → undefined)하면 캐시를 비운다", () => {
  assert.equal(shouldClearQueryCache("user-a", undefined), true);
});

test("계정 전환(A → B)하면 캐시를 비우고, 같은 사용자면 비우지 않는다", () => {
  assert.equal(shouldClearQueryCache("user-a", "user-b"), true);
  assert.equal(shouldClearQueryCache("user-a", "user-a"), false);
});
