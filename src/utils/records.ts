import type { PlayRecord, RecordInput, RecordVisibility } from '../types';

// 플레이 기록 폼 규칙과 목록 도우미입니다. 화면과 무관한 순수 함수라 tests/에서 바로 검사합니다.
export const VISIBILITY_LABEL: Record<RecordVisibility, string> = {
  public: '공개',
  protected: '비밀번호 보호',
  private: '비공개',
};
export const MAX_RECORD_BODY = 10000;
// 비밀번호 길이: 서버 passwordField와 같은 1~100자(공백만은 불가, 앞뒤 공백은 자르지 않음)
export const MIN_RECORD_PASSWORD = 1;
export const MAX_RECORD_PASSWORD = 100;

/** 연결 대상: 세션이나 일정 중 하나는 있어야 합니다(DB CHECK와 같은 규칙). select 값은 문자열('' = 선택 안 함). */
export function validateRecordTarget(sessionId: string, eventId: string): true | string {
  return sessionId || eventId ? true : '세션이나 일정 중 하나 이상을 고르세요.';
}

/** 본문: 공백만 있으면 안 되고, 앞뒤 공백을 뺀 길이가 10000자 이하 */
export function validateRecordBody(body: string): true | string {
  const length = body.trim().length;
  if (!length) return '본문을 입력하세요.';
  return length <= MAX_RECORD_BODY ? true : `본문은 ${MAX_RECORD_BODY}자 이하로 입력하세요.`;
}

/**
 * 비밀번호: 비밀번호 보호일 때만 검사합니다.
 * - 새로 쓰거나, 수정에서 보호글이 아니던 것을 보호로 바꾸면 반드시 입력
 * - 원래 보호글을 수정할 때는 비워 두면 기존 비밀번호 유지(바꿀 때만 입력)
 */
export function validateRecordPassword(
  visibility: RecordVisibility,
  password: string,
  wasProtected: boolean,
): true | string {
  if (visibility !== 'protected') return true;
  if (!password) return wasProtected ? true : '비밀번호 보호 기록은 비밀번호가 필요합니다.';
  if (!password.trim()) return '공백만으로는 비밀번호를 만들 수 없습니다.';
  if (password.length < MIN_RECORD_PASSWORD || password.length > MAX_RECORD_PASSWORD)
    return `비밀번호는 ${MIN_RECORD_PASSWORD}~${MAX_RECORD_PASSWORD}자로 입력하세요.`;
  return true;
}

export interface RecordFormValues {
  sessionId: string; // '' = 연결 안 함
  eventId: string;
  body: string;
  visibility: RecordVisibility;
  password: string;
}

const idOf = (value: string) => (value ? Number(value) : null);

/**
 * 폼 값 → 요청 본문. original이 없으면 새 기록(전부 보냄), 있으면 바뀐 항목만 보냅니다.
 * 비밀번호는 비밀번호 보호이고 입력했을 때만 보냅니다(수정에서 비우면 기존 비밀번호 유지).
 */
export function recordPayload(values: RecordFormValues, original?: PlayRecord): Partial<RecordInput> {
  const next: RecordInput = {
    body: values.body.trim(),
    sessionId: idOf(values.sessionId),
    eventId: idOf(values.eventId),
    visibility: values.visibility,
  };
  const password = values.visibility === 'protected' && values.password ? { password: values.password } : {};
  if (!original) return { ...next, ...password };
  const changed: Partial<RecordInput> = {};
  if (next.body !== original.body) changed.body = next.body;
  if (next.sessionId !== original.sessionId) changed.sessionId = next.sessionId;
  if (next.eventId !== original.eventId) changed.eventId = next.eventId;
  if (next.visibility !== original.visibility) changed.visibility = next.visibility;
  return { ...changed, ...password };
}

/** 목록에 보여 줄 본문 일부(줄바꿈은 공백으로) */
export function excerpt(body: string, max = 120): string {
  const flat = body.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
}

/** 검색: 본문·세션 이름·일정 제목에 검색어(대소문자 무시)가 들어 있으면 true */
export function recordMatches(record: PlayRecord, query: string, names: { session?: string; event?: string }): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [record.body, names.session ?? '', names.event ?? ''].some((text) => text.toLowerCase().includes(q));
}

export type RecordSort = 'newest' | 'oldest';
export function sortRecords(records: readonly PlayRecord[], sort: RecordSort): PlayRecord[] {
  const sign = sort === 'newest' ? -1 : 1;
  return [...records].sort((a, b) => sign * (a.createdAt.localeCompare(b.createdAt) || a.id - b.id));
}
