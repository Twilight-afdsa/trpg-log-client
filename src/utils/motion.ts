// 화면 움직임 계산(순수 함수). 화면과 무관하므로 tests/motion.test.ts에서 바로 검사합니다.

export const COUNT_UP_MS = 700;

/** 처음엔 빠르고 끝에서 천천히 멈추는 곡선(ease-out cubic). t: 0~1 */
export function easeOutCubic(t: number): number {
  const clamped = Math.min(Math.max(t, 0), 1);
  return 1 - (1 - clamped) ** 3;
}

/** 숫자 올라가는 효과: 시작 후 elapsed(ms)일 때 보여 줄 정수. 0에서 target까지 올라가고, 끝나면 정확히 target */
export function countUpAt(target: number, elapsed: number, duration = COUNT_UP_MS): number {
  if (duration <= 0 || elapsed >= duration) return target;
  return Math.round(target * easeOutCubic(elapsed / duration));
}

/** 사용자가 운영체제에서 "움직임 줄이기"를 켰는지(브라우저가 아니면 false) */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
