// 일정 조율 화면에서 쓰는 순수 함수입니다(브라우저·서버와 무관하게 tests/에서 검사).
import type { ConfirmedDate, EventInput, PlayEvent, PollAnswer, PollAnswerValue, PollDateSummary, PollMember } from '../types';
import { addDays } from './calendar';

export const ANSWER_LABEL: Record<PollAnswerValue, string> = { yes: '가능', maybe: '미정', no: '불가' };
export const POLL_STATUS_LABEL = { open: '조율 중', confirmed: '확정', closed: '종료' } as const;

// 서버 createPoll 한도와 같게 맞춥니다(후보 날짜 최대 93개 = 약 3개월).
export const MAX_POLL_DATES = 93;
export const MAX_POLL_MEMBERS = 30;
export const MAX_MEMBER_NAME = 40;
export const MAX_MEMO = 500; // 서버 poll_members.memo CHECK와 같음(앞뒤 공백 제거 후 500자)

/** 메모 입력 검사: 앞뒤 공백을 뺀 길이가 500자 이하면 true */
export function validateMemo(text: string): true | string {
  return text.trim().length <= MAX_MEMO ? true : `메모는 ${MAX_MEMO}자 이하로 입력하세요.`;
}
/** 표에 보여 줄 메모: 비어 있으면 "-" */
export const memoText = (memo: string | null | undefined) => memo?.trim() || '-';
export type MemoMode = 'view' | 'edit';
/**
 * 공유 페이지 내 줄 메모의 처음 상태: 응답한 적도 메모도 없으면 바로 입력(edit),
 * 그 외(응답을 저장했거나 메모가 있음)는 보기(view, 비어 있으면 "-" + 수정).
 */
export function initialMemoMode(responded: boolean, memo: string | null | undefined): MemoMode {
  return !responded && !memo?.trim() ? 'edit' : 'view';
}

// "멤버 × 날짜" 응답을 찾기 쉽게 Map으로 바꿉니다. 키는 "멤버id:날짜id"
export const answerKey = (memberId: number, pollDateId: number) => `${memberId}:${pollDateId}`;
export function answerMap(responses: readonly PollAnswer[]): Map<string, PollAnswerValue> {
  return new Map(responses.map((item) => [answerKey(item.memberId, item.pollDateId), item.answer]));
}

// 한 멤버의 응답만 { 날짜id: 응답 } 으로 꺼냅니다(공유 페이지에서 내 응답 불러오기).
export function memberAnswers(responses: readonly PollAnswer[], memberId: number): Record<number, PollAnswerValue> {
  const result: Record<number, PollAnswerValue> = {};
  for (const item of responses) if (item.memberId === memberId) result[item.pollDateId] = item.answer;
  return result;
}

// 멤버 이름 입력(줄바꿈 또는 쉼표로 구분) → 앞뒤 공백 제거, 빈 칸 제외. 중복은 검사에서 알려 줍니다.
export function parseMemberNames(text: string): string[] {
  return text.split(/[\n,]/).map((name) => name.trim()).filter(Boolean);
}
export function validateMemberNames(text: string): true | string {
  const names = parseMemberNames(text);
  if (names.length < 1) return '참여자 이름을 한 명 이상 입력하세요.';
  if (names.length > MAX_POLL_MEMBERS) return `참여자는 최대 ${MAX_POLL_MEMBERS}명까지 입력할 수 있습니다.`;
  const long = names.find((name) => name.length > MAX_MEMBER_NAME);
  if (long) return `이름은 ${MAX_MEMBER_NAME}자 이하로 입력하세요: ${long.slice(0, 10)}...`;
  const seen = new Set<string>();
  for (const name of names) {
    if (seen.has(name)) return `같은 이름이 두 번 있습니다: ${name}`;
    seen.add(name);
  }
  return true;
}

// 기간(시작일~종료일, 둘 다 포함) → 후보 날짜 목록. 93일을 넘거나 순서가 거꾸로면 오류 문구를 돌려줍니다.
export function datesBetween(startDate: string, endDate: string): { dates: string[] } | { error: string } {
  const pattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!pattern.test(startDate) || !pattern.test(endDate)) return { error: '시작일과 종료일을 입력하세요.' };
  if (endDate < startDate) return { error: '종료일은 시작일과 같거나 이후여야 합니다.' };
  const dates: string[] = [];
  for (let date = startDate; date <= endDate; date = addDays(date, 1)) {
    if (dates.length === MAX_POLL_DATES) return { error: `기간은 최대 ${MAX_POLL_DATES}일(약 3개월)까지입니다.` };
    dates.push(date);
  }
  return { dates };
}

// 응답 달력의 칸 클릭 규칙
// - 기본 모드: 가능 → 불가능, 불가능·미정 → 가능
// - 미정 모드: 미정 → 가능, 가능·불가능 → 미정
export function nextAnswer(current: PollAnswerValue, maybeMode: boolean): PollAnswerValue {
  if (maybeMode) return current === 'maybe' ? 'yes' : 'maybe';
  return current === 'yes' ? 'no' : 'yes';
}

// 응답 달력의 처음 값: 모든 날짜 "가능", 이미 저장한 응답이 있으면 그 값
export function initialAnswers(dateIds: readonly number[], saved: Record<number, PollAnswerValue>): Record<number, PollAnswerValue> {
  return Object.fromEntries(dateIds.map((id) => [id, saved[id] ?? 'yes']));
}

// 저장 본문: 기간의 모든 날짜 응답을 한 번에 보냅니다.
export function answersPayload(dateIds: readonly number[], answers: Record<number, PollAnswerValue>) {
  return dateIds.map((pollDateId) => ({ pollDateId, answer: answers[pollDateId] ?? 'yes' }));
}

// 한 번이라도 저장한 참여자 = "응답함"
export function respondedMemberIds(responses: readonly PollAnswer[]): Set<number> {
  return new Set(responses.map((item) => item.memberId));
}

// 날짜별 공통 가능 여부(응답한 참여자만 기준, 미응답자는 따로 셉니다)
// - all: 응답한 모두가 가능
// - maybe: 불가능은 없고 미정이 섞임
// - none: 불가능이 있거나 아직 응답한 사람이 없음
export type CommonLevel = 'all' | 'maybe' | 'none';
export interface CommonDay { level: CommonLevel; yes: number; maybe: number; no: number }
export function commonDays(
  dates: readonly Pick<PollDateSummary, 'id'>[],
  members: readonly PollMember[],
  responses: readonly PollAnswer[],
): { days: Map<number, CommonDay>; respondedCount: number; noAnswerCount: number } {
  const responded = respondedMemberIds(responses);
  const counted = members.filter((member) => responded.has(member.id));
  const map = answerMap(responses);
  const days = new Map<number, CommonDay>();
  for (const date of dates) {
    const day = { yes: 0, maybe: 0, no: 0 };
    for (const member of counted) {
      // 저장 당시 없던 날짜는 응답이 없을 수 있어 "미정"으로 봅니다.
      const answer = map.get(answerKey(member.id, date.id)) ?? 'maybe';
      day[answer] += 1;
    }
    const level: CommonLevel = counted.length === 0 || day.no > 0 ? 'none' : day.maybe > 0 ? 'maybe' : 'all';
    days.set(date.id, { level, ...day });
  }
  return { days, respondedCount: counted.length, noAnswerCount: members.length - counted.length };
}

// 공유 페이지에서 고른 멤버를 브라우저에 기억합니다(SPEC A안). 저장소를 못 쓰면 조용히 넘어갑니다.
type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const memberStorageKey = (token: string) => `trpg-log:poll-member:${token}`;
export function recallMember(storage: KeyValueStorage | undefined, token: string): number | null {
  try {
    const value = storage?.getItem(memberStorageKey(token));
    const id = value ? Number(value) : NaN;
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}
export function rememberMember(storage: KeyValueStorage | undefined, token: string, memberId: number | null): void {
  try {
    if (memberId === null) storage?.removeItem(memberStorageKey(token));
    else storage?.setItem(memberStorageKey(token), String(memberId));
  } catch {
    // 개인정보 보호 모드 등으로 저장할 수 없어도 응답 기능은 그대로 씁니다.
  }
}
// 브라우저 localStorage에 접근하는 것 자체가 예외를 낼 수 있어 함수로 감쌉니다.
export function browserStorage(): KeyValueStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

// ───────── 확정 후 카테고리·세션 일괄 지정 ─────────
// 서버 확정(confirm_poll)은 카테고리를 받지 않으므로, 확정 응답으로 받은 일정마다 기존 수정 API(PATCH /api/events/:id)로 넣습니다.

/** 확정 폼의 select 값('' = 선택 안 함) → 일정 수정 내용. 둘 다 선택 안 했으면 null(수정 요청을 보내지 않음) */
export function confirmExtras(categoryId: string, sessionId: string): Pick<EventInput, 'categoryId' | 'sessionId'> | null {
  const extras: Pick<EventInput, 'categoryId' | 'sessionId'> = {};
  if (categoryId) extras.categoryId = Number(categoryId);
  if (sessionId) extras.sessionId = Number(sessionId);
  return Object.keys(extras).length ? extras : null;
}

/**
 * 확정으로 만든 일정들에 수정 결과를 합칩니다. 성공한 일정은 서버가 돌려준 값으로 바꾸고, 실패한 일정은 확정 때 값 그대로 둡니다.
 * failed가 1 이상이면 화면에서 "일부 일정에 적용하지 못했습니다"를 안내합니다(확정 자체는 이미 끝남).
 */
export function mergeApplied(
  created: readonly PlayEvent[],
  results: readonly PromiseSettledResult<PlayEvent>[],
): { events: PlayEvent[]; failed: number } {
  let failed = 0;
  const events = created.map((event, index) => {
    const result = results[index];
    if (result?.status === 'fulfilled') return result.value;
    failed += 1;
    return event;
  });
  return { events, failed };
}

// ───────── 공유 링크의 확정된 날짜 ─────────
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

/**
 * 공유 조회 응답의 confirmedDates를 화면용 목록으로 바꿉니다.
 * 필드가 없거나(서버 배포 전) 배열이 아니면 [](영역 숨김), 형식이 틀린 항목은 건너뛰고 날짜·시작 시각 순으로 정렬합니다.
 */
export function confirmedDateRows(value: unknown): { key: string; date: string; time: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is ConfirmedDate => !!item && typeof item === 'object'
      && DATE_RE.test(String((item as ConfirmedDate).date)) && TIME_RE.test(String((item as ConfirmedDate).startTime)))
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
    .map((item, index) => {
      const [y, m, d] = item.date.split('-').map(Number) as [number, number, number];
      const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
      const end = typeof item.endTime === 'string' && TIME_RE.test(item.endTime) ? item.endTime : null;
      return {
        key: `${item.date}-${item.startTime}-${index}`,
        date: `${y}년 ${m}월 ${d}일 (${weekday})`,
        time: end ? `${item.startTime} ~ ${end}` : item.startTime,
      };
    });
}

// ───────── 조율 상세의 확정된 날짜(내 일정에서 찾기) ─────────
/** 서버 일정 목록 조회 한도: to - from이 92일 이하(양 끝 포함 93일) */
export const EVENT_LIST_MAX_SPAN = 92;

/** 조율 기간(첫 후보일~마지막 후보일)을 일정 목록 조회 한도에 맞게 나눈 범위들. 후보일이 없으면 [] */
export function pollEventRanges(dates: readonly { date: string }[], maxSpan = EVENT_LIST_MAX_SPAN): { from: string; to: string }[] {
  if (!dates.length) return [];
  const sorted = dates.map((d) => d.date).sort();
  const first = sorted[0]!;
  const last = sorted[sorted.length - 1]!;
  const ranges: { from: string; to: string }[] = [];
  for (let from = first; from <= last; from = addDays(from, maxSpan + 1)) {
    const end = addDays(from, maxSpan);
    ranges.push({ from, to: end < last ? end : last });
  }
  return ranges;
}

/** 내 일정 중 이 조율(pollId)로 확정된 일정의 날짜·시각만 뽑습니다(같은 일정이 여러 범위에 겹쳐 와도 한 번만). */
export function pollConfirmedDates(events: readonly PlayEvent[], pollId: number): ConfirmedDate[] {
  const seen = new Set<number>();
  return events
    .filter((event) => event.pollId === pollId && !seen.has(event.id) && (seen.add(event.id), true))
    .map((event) => ({ date: event.eventDate, startTime: event.startTime, endTime: event.endTime }));
}
