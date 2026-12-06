import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const filesIn = (dir: string): string[] => readdirSync(path.join(root, dir)).flatMap((name) => {
  const rel = path.join(dir, name);
  return statSync(path.join(root, rel)).isDirectory() ? filesIn(rel) : [rel];
});
const sources = filesIn("src").filter((file) => /\.(tsx?|css)$/.test(file));
// 주석을 지운 코드(사용자에게 보이는 글자·스타일 값만 남김)
const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:'"`])\/\/.*$/gm, "$1").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");

test("디자인 토큰은 theme.css 한 곳에 있고 남색·금색·바탕색이 컨셉 값이다", () => {
  const theme = read("src/styles/theme.css");
  for (const token of ["--color-primary: #1e2a5a", "--color-accent: #cfbc61", "--color-bg: #f5f6f8", "--color-surface: #ffffff",
    "--radius-lg: 16px", "--shadow-card", "--shadow-hover", "--font-size-base", "--space-4", "--duration-base"])
    assert.ok(theme.includes(token), token);
  assert.ok(read("src/index.css").includes("@import './styles/theme.css'"));
  assert.ok(theme.includes("Pretendard Variable"), "글꼴 대체 목록");
  assert.match(read("index.html"), /pretendard@v[\d.]+\/dist\/web\/variable\/pretendardvariable/);
});

test("색 값(#hex·rgba)은 theme.css에만 두고 공용 컴포넌트·화면은 토큰을 쓴다", () => {
  // 예외: 로그인 공급자 브랜드 색, 카테고리 기본 색(사용자 데이터 값), 로고 SVG(favicon과 같은 값)
  const allowed = new Set(["src/styles/theme.css", "src/components/SocialLoginButtons.tsx", "src/components/CategoryPanel.tsx",
    "src/components/LogoIcon.tsx", "src/utils/logo.ts"].map(path.normalize));
  for (const file of sources.filter((f) => !allowed.has(path.normalize(f)))) {
    const found = code(read(file)).match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g);
    assert.equal(found, null, `${file}: ${found?.join(", ")}`);
  }
});

test("금색 변형은 #cfbc61에서 파생하고, 금색은 글자색·3px 넘는 선으로 쓰지 않는다", () => {
  const theme = read("src/styles/theme.css");
  assert.match(theme, /--color-accent-soft: color-mix\(in srgb, var\(--color-accent\)/);
  assert.match(theme, /--color-accent-strong: color-mix\(in srgb, var\(--color-accent\)/);
  for (const file of sources) {
    const text = code(read(file));
    assert.doesNotMatch(text, /(^|[^-])color:\s*var\(--color-(accent|common)\b/m, `${file}: 금색 글자`);
    for (const [, width] of text.matchAll(/(\d+(?:\.\d+)?)px (?:solid|dashed) var\(--color-(?:accent|common)\)/g))
      assert.ok(Number(width) <= 3, `${file}: ${width}px 금색 선`);
  }
});

test("움직임 줄이기 설정이면 애니메이션·전환을 끈다", () => {
  assert.match(read("src/index.css"), /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation-duration: 0\.01ms[\s\S]*transition-duration: 0\.01ms/);
});

test("사용자에게 보이는 확장 예고 문구가 src 어디에도 없다", () => {
  for (const file of sources) {
    const text = code(read(file));
    for (const phrase of ["단계 예정", "다음 단계", "공수표", "공동 기록", "준비 중", "추후", "지원 예정", "곧 지원", "이 자리에 표시"])
      assert.ok(!text.includes(phrase), `${file}: ${phrase}`);
  }
});
