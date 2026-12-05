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
