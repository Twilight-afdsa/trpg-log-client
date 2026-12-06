import { test } from "node:test";
import assert from "node:assert/strict";
import { LANDING_PREVIEW, previewCellKind, previewGrid } from "../src/utils/landing.ts";

const cell = (date: string, inMonth = true) => ({ date, day: Number(date.slice(8)), inMonth });

test("미리보기 칸: 다른 달·기간 밖·기간 안·공통 가능일·미정 포함을 구분한다", () => {
  assert.equal(previewCellKind(cell("2026-11-30", false), LANDING_PREVIEW), "out");
  assert.equal(previewCellKind(cell("2026-12-06"), LANDING_PREVIEW), "idle");
  assert.equal(previewCellKind(cell("2026-12-07"), LANDING_PREVIEW), "period");
  assert.equal(previewCellKind(cell("2026-12-12"), LANDING_PREVIEW), "common");
  assert.equal(previewCellKind(cell("2026-12-13"), LANDING_PREVIEW), "maybe");
  assert.equal(previewCellKind(cell("2026-12-20"), LANDING_PREVIEW), "period");
  assert.equal(previewCellKind(cell("2026-12-21"), LANDING_PREVIEW), "idle");
});

test("미리보기 달력은 2026년 12월 격자이고 예시 공통 가능일이 모두 기간 안에 표시된다", () => {
  const cells = previewGrid().flat();
  assert.equal(cells.length % 7, 0);
  assert.equal(cells.filter((c) => c.inMonth).length, 31);
  assert.deepEqual(cells.filter((c) => c.kind === "common").map((c) => c.date), [...LANDING_PREVIEW.commonDates]);
  assert.equal(cells.filter((c) => c.kind === "maybe").length, LANDING_PREVIEW.maybeDates.length);
});
