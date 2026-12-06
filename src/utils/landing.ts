import { monthGrid, type CalendarCell } from './calendar';

// 첫 화면(LandingPage)의 "예시" 미리보기 데이터. 실제 API는 부르지 않는 고정 값입니다.
// 조율 기간 안의 날짜 중 모두 가능한 날(공통 가능일)과 미정이 섞인 날을 달력에 표시합니다.
export const LANDING_PREVIEW = {
  month: { year: 2026, month: 12 },
  period: { from: '2026-12-07', to: '2026-12-20' },
  commonDates: ['2026-12-12', '2026-12-19'],
  maybeDates: ['2026-12-13', '2026-12-18'],
  events: [
    { date: '12월 12일 (토)', time: '20:00 – 23:00', title: '검은 별 아래에서 · 3회차', status: '확정' },
    { date: '12월 19일 (토)', time: '20:00 – 24:00', title: '검은 별 아래에서 · 4회차', status: '예정' },
  ],
} as const;

// 히어로 뒤에서 천천히 떠다니는 주사위 장식의 위치·크기·움직임(장식용 고정 값). tone: navy = 연한 남색, gold = 금색 윤곽선
export const LANDING_DECOR = [
  { top: '8%', left: '2%', size: 72, rotate: -12, duration: 9, delay: 0, tone: 'navy' },
  { top: '70%', left: '6%', size: 40, rotate: 18, duration: 7, delay: -2, tone: 'gold' },
  { top: '4%', left: '52%', size: 36, rotate: 8, duration: 8, delay: -4, tone: 'gold' },
  { top: '74%', left: '46%', size: 88, rotate: 24, duration: 11, delay: -1, tone: 'navy' },
  { top: '12%', left: '90%', size: 52, rotate: -20, duration: 10, delay: -3, tone: 'navy' },
] as const;

export type PreviewCellKind = 'out' | 'idle' | 'period' | 'common' | 'maybe';

/** 미리보기 칸 모양: 다른 달(out) / 기간 밖(idle) / 기간 안(period) / 공통 가능일(common) / 미정 포함(maybe) */
export function previewCellKind(
  cell: CalendarCell,
  preview: { period: { from: string; to: string }; commonDates: readonly string[]; maybeDates: readonly string[] },
): PreviewCellKind {
  if (!cell.inMonth) return 'out';
  if (cell.date < preview.period.from || cell.date > preview.period.to) return 'idle';
  if (preview.commonDates.includes(cell.date)) return 'common';
  if (preview.maybeDates.includes(cell.date)) return 'maybe';
  return 'period';
}

export function previewGrid() {
  return monthGrid(LANDING_PREVIEW.month).map((week) =>
    week.map((cell) => ({ ...cell, kind: previewCellKind(cell, LANDING_PREVIEW) })));
}
