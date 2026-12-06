import { addDays } from './calendar';
import type { PlayEvent, PlayRecord, Poll } from '../types';

// 대시보드 숫자 계산(순수 함수). 화면은 서버에서 받은 목록을 넣기만 합니다.

/** 서버 일정 목록 조회는 한 번에 최대 92일이라, "작성할 기록"은 오늘까지 최근 92일 안의 일정만 셉니다. */
export const RECORD_LOOKBACK_DAYS = 92;
export function recentRange(today: string): { from: string; to: string } {
  return { from: addDays(today, -(RECORD_LOOKBACK_DAYS - 1)), to: today };
}

/** 이번 달 플레이 = 이번 달(1일~말일) 일정 중 상태가 완료(done)인 일정 수. events는 이번 달 범위로 조회한 목록 */
export function countMonthPlays(monthEvents: readonly PlayEvent[]): number {
  return monthEvents.filter((event) => event.status === 'done').length;
}

/** 조율 중 = 내 조율 중 상태가 open(응답 받는 중)인 수 */
export function countOpenPolls(polls: readonly Poll[]): number {
  return polls.filter((poll) => poll.status === 'open').length;
}

/**
 * 작성할 기록 = 완료(done) 일정 중, 그 일정(event_id)에 연결된 내 기록이 하나도 없는 일정 수.
 * 세션에만 연결된 기록은 특정 일정의 기록으로 보지 않습니다(일정 상세의 "이 일정의 기록 쓰기"와 같은 기준).
 */
export function countRecordsToWrite(events: readonly PlayEvent[], records: readonly PlayRecord[]): number {
  const written = new Set(records.map((record) => record.eventId).filter((id) => id !== null));
  return events.filter((event) => event.status === 'done' && !written.has(event.id)).length;
}

export const UPCOMING_LIMIT = 5;
/**
 * 다가오는 일정 = 오늘 이후(오늘 포함) 일정 중 완료(done)가 아닌 것을 날짜·시작 시각 순으로 최대 5개.
 * 오늘 일정은 시각이 지났어도 아직 완료 처리 전이면 보여 줍니다(진행 중일 수 있음).
 * events는 대시보드 달력이 이미 조회한 목록(이번 달 달력 범위)이라, 그 범위 밖 일정은 들어오지 않습니다.
 */
export function upcomingEvents(events: readonly PlayEvent[], today: string, limit = UPCOMING_LIMIT): PlayEvent[] {
  return events
    .filter((event) => event.eventDate >= today && event.status !== 'done')
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.startTime.localeCompare(b.startTime) || a.id - b.id)
    .slice(0, limit);
}
