// 월간 달력에 쓰는 순수 함수입니다. 날짜는 항상 'YYYY-MM-DD' 문자열로 다룹니다.
// toISOString은 UTC로 바꾸므로 한국 시간(UTC+9) 0~9시에 하루 전 날짜가 나옵니다. 그래서 쓰지 않습니다.
import type { YearMonth } from './month';
import type { PlayEvent } from '../types';

const pad = (value: number) => String(value).padStart(2, '0');

// 브라우저의 현지 시각 기준 날짜 문자열(오늘 표시용)
export function localDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// 날짜 문자열에 days일을 더합니다. 계산만 UTC로 해서 시간대·서머타임 영향을 받지 않습니다.
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const value = new Date(Date.UTC(year, month - 1, day + days));
  return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`;
}

export interface CalendarCell {
  date: string; // YYYY-MM-DD
  day: number; // 1~31
  inMonth: boolean; // 이번 달 날짜인지(앞뒤 달 날짜는 흐리게)
}

// 일요일 시작 월간 격자. 첫 주는 1일이 있는 주, 마지막 주는 말일이 있는 주라서 4~6주입니다.
export function monthGrid({ year, month }: YearMonth): CalendarCell[][] {
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0=일
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weekCount = Math.ceil((firstWeekday + daysInMonth) / 7);
  const start = addDays(`${year}-${pad(month)}-01`, -firstWeekday);
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const date = addDays(start, week * 7 + weekday);
      const [y, m, d] = date.split('-').map(Number) as [number, number, number];
      return { date, day: d, inMonth: y === year && m === month };
    }),
  );
}

// 격자의 첫 칸~마지막 칸 날짜(최대 42일). 앞뒤 달 칸의 일정도 함께 조회합니다.
export function gridRange(grid: CalendarCell[][]): { from: string; to: string } {
  const first = grid[0]?.[0];
  const last = grid.at(-1)?.at(-1);
  if (!first || !last) throw new Error('빈 달력입니다.');
  return { from: first.date, to: last.date };
}

// 여러 날짜 선택: 있으면 빼고, 없으면 넣습니다. 결과는 항상 날짜순(문자열 정렬 = 날짜순)입니다.
export function toggleDate(selected: readonly string[], date: string): string[] {
  return selected.includes(date)
    ? selected.filter((item) => item !== date)
    : [...selected, date].sort();
}

// 날짜 목록을 중복 없이 날짜순으로 정리합니다(문자열 정렬 = 날짜순).
export function sortUniqueDates(dates: readonly string[]): string[] {
  return [...new Set(dates)].sort();
}

// 반복 등록 미리보기: 서버 create_recurring_events와 같은 규칙(시작일 + i × 7 × 간격, i = 0..count-1).
// 규칙이 서버 한도(간격 1·2주, 1~52회)를 벗어나면 빈 배열을 돌려 미리보기를 그리지 않습니다.
export function recurringDates(startDate: string, intervalWeeks: number, count: number): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return [];
  if (intervalWeeks !== 1 && intervalWeeks !== 2) return [];
  if (!Number.isInteger(count) || count < 1 || count > 52) return [];
  return Array.from({ length: count }, (_, index) => addDays(startDate, index * 7 * intervalWeeks));
}

// 'YYYY-MM' ↔ 연월. 주소(?month=2026-12)에 달력 위치를 남길 때 씁니다. 잘못된 값이면 null.
export function parseYearMonth(text: string | null): YearMonth | null {
  const match = text ? /^(\d{4})-(\d{2})$/.exec(text) : null;
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? { year, month } : null;
}
export function formatYearMonth({ year, month }: YearMonth): string {
  return `${year}-${pad(month)}`;
}

// 주소의 ?dates=2026-12-01,2026-12-03 → 올바른 날짜만 중복 없이 날짜순으로
export function parseDateList(text: string | null): string[] {
  if (!text) return [];
  const valid = text.split(',').map((item) => item.trim()).filter((item) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item)) return false;
    return addDays(item, 0) === item; // 2026-02-30처럼 없는 날짜는 다른 날로 바뀌므로 제외
  });
  return sortUniqueDates(valid);
}

// 일정 상태를 화면 글자로 바꿉니다. 서버 값 in_progress는 이 화면에서 바꾸지 않지만 표시는 합니다.
export const EVENT_STATUS_LABEL = { planned: '예정', in_progress: '진행 중', done: '완료' } as const;

// 종료 시각 검사(react-hook-form validate 형식). 비어 있으면 종료 시각 없음으로 통과합니다.
// HH:MM은 글자 비교가 곧 시각 비교입니다.
export function validateEndTime(startTime: string, endTime: string): true | string {
  if (!endTime) return true;
  if (!startTime) return true;
  return endTime > startTime ? true : '종료 시각은 시작 시각 이후여야 합니다.';
}

// select 값('' 또는 숫자 글자) → 서버로 보낼 ID(null 또는 숫자)
export function idOrNull(value: string): number | null {
  return value ? Number(value) : null;
}

// 등록 방식 자동 판단: 반복 사용 → recurring, 날짜 1개 → single, 2개 이상 → bulk
export const MAX_BULK = 60; // 서버 bulkCreateEvents의 items 한도
export type CreateKind = 'single' | 'bulk' | 'recurring';
export function createKind(dateCount: number, repeat: boolean): CreateKind {
  if (repeat) return 'recurring';
  return dateCount <= 1 ? 'single' : 'bulk';
}

/** 조율 확정으로 만들어진 일정인지: 서버 confirm_poll이 events.poll_id를 채우고, 응답의 pollId로 옵니다. */
export function isFromPoll(event: Pick<PlayEvent, 'pollId'>): boolean {
  return event.pollId !== null && event.pollId !== undefined;
}

/** 달력 일정 칩의 클래스: 완료면 done(흐리게), 조율로 확정이면 from-poll(점선 테두리 + 표시) */
export function eventChipClass(event: Pick<PlayEvent, 'status' | 'pollId'>): string | undefined {
  const names = [event.status === 'done' && 'done', isFromPoll(event) && 'from-poll'].filter(Boolean);
  return names.length ? names.join(' ') : undefined;
}
