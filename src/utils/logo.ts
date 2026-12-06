// TRPG Log 로고(32×32 기준): 남색 육각형 주사위 외곽선 안에 남색 펜촉("기록"). 16px에서도 보이도록 선은 굵고 모양은 단순합니다.
// LogoIcon 컴포넌트와 public/favicon.svg가 같은 값을 쓰는지 tests/logo.test.ts에서 확인합니다.
// favicon은 CSS 변수를 읽지 못하므로 남색은 theme.css의 --color-primary와 같은 값을 직접 둡니다.
export const LOGO_VIEWBOX = '0 0 32 32';
export const LOGO_NAVY = '#1e2a5a';
/** 바깥 육각형(주사위) 외곽선. 안은 흰색으로 채워 어두운 탭에서도 보이게 합니다. */
export const LOGO_HEXAGON = 'M16 2.6 L27.6 9.3 L27.6 22.7 L16 29.4 L4.4 22.7 L4.4 9.3 Z';
/** 펜촉: 아래로 뾰족한 촉(남색 면) */
export const LOGO_NIB = 'M16 24.2 L10.9 15.4 L13 9.6 L19 9.6 L21.1 15.4 Z';
/** 펜촉 가운데 갈라진 선과 숨구멍(흰색) */
export const LOGO_NIB_SLIT = 'M16 23.4 L16 17.6';
export const LOGO_NIB_HOLE = { cx: 16, cy: 16.2, r: 1.5 } as const;

/** 첫 화면 장식(떠다니는 주사위)용 면 선. 로고에는 쓰지 않습니다. */
export const LOGO_FACETS =
  'M16 9.6 L22.6 20.6 L9.4 20.6 Z M16 2.6 L16 9.6 M4.4 9.3 L16 9.6 L27.6 9.3 M9.4 20.6 L4.4 9.3 M22.6 20.6 L27.6 9.3 M4.4 22.7 L9.4 20.6 M27.6 22.7 L22.6 20.6 M9.4 20.6 L16 29.4 L22.6 20.6';

/** favicon.svg와 같은 내용의 SVG 문자열 */
export function logoSvg(): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}">`,
    `  <path d="${LOGO_HEXAGON}" fill="#fff" stroke="${LOGO_NAVY}" stroke-width="2.6" stroke-linejoin="round"/>`,
    `  <path d="${LOGO_NIB}" fill="${LOGO_NAVY}" stroke="${LOGO_NAVY}" stroke-width="0.8" stroke-linejoin="round"/>`,
    `  <path d="${LOGO_NIB_SLIT}" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`,
    `  <circle cx="${LOGO_NIB_HOLE.cx}" cy="${LOGO_NIB_HOLE.cy}" r="${LOGO_NIB_HOLE.r}" fill="#fff"/>`,
    `</svg>`,
  ].join('\n');
}
