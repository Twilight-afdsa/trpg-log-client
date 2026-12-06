// 서버(trpg-log/server) 응답 형식과 같은 타입입니다.
// 성공: { success: true, data }, 실패: { success: false, message, error: { message } }
export interface ApiResponse<T> {
  success: true;
  data: T;
}
export interface ApiErrorBody {
  success: false;
  message: string;
  error: { message: string };
}
export type EntityId = number;

// ───────── 카테고리 ─────────
export interface Category {
  id: EntityId;
  name: string;
  color: string;
  createdAt: string;
}
export interface CategoryInput { name: string; color: string }

// ───────── 세션 ─────────
export type SessionStatus = 'active' | 'ended';
export interface Session {
  id: EntityId;
  title: string;
  ruleName: string;
  scenarioTitle: string;
  categoryId: EntityId | null;
  status: SessionStatus;
  endedAt: string | null;
  shareToken: string;
  createdAt: string;
  updatedAt: string;
}
export interface SessionDetail extends Session { events: PlayEvent[] }
export interface SessionInput {
  title: string;
  ruleName?: string;
  scenarioTitle?: string;
  categoryId?: EntityId | null;
}
export interface SessionQuery { status?: SessionStatus; q?: string }

// ───────── 일정(회차) ─────────
// DOM의 Event 타입과 겹치지 않게 PlayEvent라고 부릅니다.
export type EventStatus = 'planned' | 'in_progress' | 'done';
export type EventScope = 'one' | 'following' | 'all';
export interface PlayEvent {
  id: EntityId;
  title: string;
  eventDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string | null;
  status: EventStatus;
  sessionId: EntityId | null;
  categoryId: EntityId | null;
  pollId: EntityId | null;
  seriesId: string | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface EventInput {
  title: string;
  eventDate: string;
  startTime: string;
  endTime?: string | null;
  sessionId?: EntityId | null;
  categoryId?: EntityId | null;
  status?: EventStatus;
  isPublic?: boolean;
}
export interface EventItemInput { eventDate: string; startTime: string; endTime?: string | null }
export interface BulkEventInput {
  title: string;
  items: EventItemInput[];
  sessionId?: EntityId | null;
  categoryId?: EntityId | null;
}
export interface RecurringEventInput {
  title: string;
  startDate: string;
  startTime: string;
  endTime?: string | null;
  intervalWeeks: 1 | 2;
  count: number;
  sessionId?: EntityId | null;
  categoryId?: EntityId | null;
}
export interface EventQuery {
  from: string;
  to: string;
  status?: EventStatus;
  category?: EntityId;
  session?: EntityId;
  q?: string;
}
// 공개 일정: 제목·날짜·시각·상태·카테고리 이름·색만 옵니다.
export interface PublicEvent {
  id: EntityId;
  title: string;
  eventDate: string;
  startTime: string;
  endTime: string | null;
  status: EventStatus;
  category: { name: string; color: string } | null;
}
export interface PublicEventQuery { owner: string; from: string; to: string }

// ───────── 일정 조율 ─────────
export type PollStatus = 'open' | 'confirmed' | 'closed';
export type PollAnswerValue = 'yes' | 'no' | 'maybe';
export interface Poll {
  id: EntityId;
  title: string;
  sessionId: EntityId | null;
  status: PollStatus;
  shareToken: string;
  createdAt: string;
  updatedAt: string;
}
export interface PollDateSummary {
  id: EntityId;
  date: string;
  yes: number;
  maybe: number;
  no: number;
  noAnswer: number;
  allYes: boolean;
}
// memo: 참여자가 응답과 함께 남긴 메모(없으면 null). 메모 열이 없던 서버 응답도 받도록 선택 항목으로 둡니다.
export interface PollMember { id: EntityId; name: string; claimed: boolean; memo?: string | null }
export interface PollAnswer { memberId: EntityId; pollDateId: EntityId; answer: PollAnswerValue }
export interface PollParts {
  dates: PollDateSummary[];
  members: PollMember[];
  responses: PollAnswer[];
}
export type PollDetail = Poll & PollParts;
export interface PollInput {
  title: string;
  sessionId?: EntityId | null;
  dates: string[];
  members: string[];
}
export interface PollUpdateInput { title?: string; status?: 'closed' }
export interface ConfirmPollInput {
  items: { pollDateId: EntityId; startTime: string; endTime?: string | null }[];
}
// 공유 링크로 연 조율: 주최자·내부 ID 없이 제목·상태·현황만 옵니다.
// 확정된 조율이 만든 일정의 날짜·시각(공유 링크용). endTime이 null이면 종료 시각 없음
export interface ConfirmedDate {
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string | null;
}
export interface SharedPoll extends PollParts {
  title: string;
  status: PollStatus;
  allYesDates: string[];
  confirmedDates?: ConfirmedDate[]; // 확정 전에는 []. 이 필드가 없는 이전 서버 응답도 받을 수 있게 선택값
}
export interface SharedPollAnswerInput {
  memberId: EntityId;
  answers: { pollDateId: EntityId; answer: PollAnswerValue }[];
  memo?: string; // 보내면 저장(빈 문자열이면 비움), 안 보내면 서버가 기존 메모를 유지
}
export interface SharedPollAnswerResult {
  memberId: EntityId;
  memo?: string | null;
  answers: { pollDateId: EntityId; answer: PollAnswerValue }[];
}

// ───────── 플레이 기록 ─────────
// TypeScript의 Record 유틸리티 타입과 겹치지 않게 PlayRecord라고 부릅니다.
export type RecordVisibility = 'public' | 'protected' | 'private';
export interface PlayRecord {
  id: EntityId;
  sessionId: EntityId | null;
  eventId: EntityId | null;
  body: string;
  visibility: RecordVisibility;
  createdAt: string;
  updatedAt: string;
}
export interface RecordInput {
  body: string;
  sessionId?: EntityId | null;
  eventId?: EntityId | null;
  visibility?: RecordVisibility;
  password?: string; // visibility가 protected일 때만
}
export interface RecordQuery { session?: EntityId; event?: EntityId; q?: string }
interface PublicRecordBase {
  id: EntityId;
  sessionId: EntityId | null;
  eventId: EntityId | null;
  visibility: 'public' | 'protected';
  createdAt: string;
  updatedAt: string;
}
// 보호글은 잠금 해제 전에는 본문 없이 locked: true만 옵니다.
export type PublicRecord =
  | (PublicRecordBase & { locked: true })
  | (PublicRecordBase & { locked: false; body: string });

// ───────── 공개 프로필 ─────────
export type PlayRole = 'gm' | 'pl' | 'both';
export interface PublicProfile {
  id: string;
  name: string;
  avatar: string;
  mainRule: string;
  playRole: PlayRole;
  platforms: string[];
  bio: string;
}
