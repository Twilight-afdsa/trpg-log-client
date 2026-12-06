import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOGO_HEXAGON, LOGO_NAVY, LOGO_NIB, LOGO_NIB_SLIT, logoSvg } from "../src/utils/logo.ts";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("public/favicon.svg는 로고 아이콘(LogoIcon)과 같은 모양이다", () => {
  const favicon = read("../public/favicon.svg");
  assert.equal(favicon.trim(), logoSvg().trim());
  for (const shape of [LOGO_HEXAGON, LOGO_NIB, LOGO_NIB_SLIT]) assert.ok(favicon.includes(shape));
});

test("로고는 테마 남색(--color-primary) 한 색이고 금색 점이 없다", () => {
  const theme = read("../src/styles/theme.css");
  assert.match(theme, new RegExp(`--color-primary: ${LOGO_NAVY};`));
  const colors = new Set(logoSvg().match(/#[0-9a-fA-F]{3,6}\b/g));
  assert.deepEqual([...colors].sort(), ["#1e2a5a", "#fff"], "남색·흰색만 사용(금색 없음)");
});

test("index.html이 favicon.svg를 아이콘으로 연결한다", () => {
  assert.match(read("../index.html"), /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg" \/>/);
});

test("LogoIcon 컴포넌트가 로고 모양 값을 그대로 쓴다", () => {
  const source = read("../src/components/LogoIcon.tsx");
  for (const name of ["LOGO_HEXAGON", "LOGO_NIB", "LOGO_NIB_SLIT", "LOGO_NAVY"]) assert.ok(source.includes(`{${name}}`), name);
});
