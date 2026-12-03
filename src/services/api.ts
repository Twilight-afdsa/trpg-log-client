import { authApi, publicApi } from './http';
import type {
  ApiResponse,
  BulkEventInput,
  Category,
  CategoryInput,
  ConfirmPollInput,
  EntityId,
  EventInput,
  EventQuery,
  EventScope,
  EventStatus,
  PlayEvent,
  PlayRecord,
  Poll,
  PollDetail,
  PollInput,
  PollMember,
  PollUpdateInput,
  PublicEvent,
  PublicEventQuery,
  PublicProfile,
  PublicRecord,
  RecordInput,
  RecordQuery,
  RecurringEventInput,
  Session,
  SessionDetail,
  SessionInput,
  SessionQuery,
  SharedPoll,
  SharedPollAnswerInput,
  SharedPollAnswerResult,
} from '../types';

// 서버 API 호출 함수 모음입니다. 각 함수는 서버 응답 본문({ success, data })을 그대로 돌려줍니다.
// 로그인이 필요한 주소는 authApi(토큰 자동 첨부), 비회원도 쓰는 주소는 publicApi를 씁니다.
// 비회원·회원 모두 쓰는 주소(공유 조율 응답, 공개 프로필)는 authApi를 씁니다.
// authApi는 로그인한 경우에만 토큰을 붙이므로, 서버가 본인 여부를 알 수 있습니다.
// 삭제(204)는 본문이 없어 HTTP 상태 코드만 돌려줍니다.

export const categoryAPI = {
  list: async () => (await authApi.get<ApiResponse<Category[]>>('/api/categories')).data,
  create: async (input: CategoryInput) =>
    (await authApi.post<ApiResponse<Category>>('/api/categories', input)).data,
  update: async (id: EntityId, input: Partial<CategoryInput>) =>
    (await authApi.patch<ApiResponse<Category>>(`/api/categories/${id}`, input)).data,
  remove: async (id: EntityId) => (await authApi.delete(`/api/categories/${id}`)).status,
};

export const sessionAPI = {
  list: async (params: SessionQuery = {}) =>
    (await authApi.get<ApiResponse<Session[]>>('/api/sessions', { params })).data,
  get: async (id: EntityId) =>
    (await authApi.get<ApiResponse<SessionDetail>>(`/api/sessions/${id}`)).data,
  create: async (input: SessionInput) =>
    (await authApi.post<ApiResponse<Session>>('/api/sessions', input)).data,
  update: async (id: EntityId, input: Partial<SessionInput>) =>
    (await authApi.patch<ApiResponse<Session>>(`/api/sessions/${id}`, input)).data,
  remove: async (id: EntityId) => (await authApi.delete(`/api/sessions/${id}`)).status,
  end: async (id: EntityId) =>
    (await authApi.post<ApiResponse<Session>>(`/api/sessions/${id}/end`)).data,
};

export const eventAPI = {
  // 본인 일정(공개·비공개 모두). from~to는 최대 92일입니다.
  list: async (params: EventQuery) =>
    (await authApi.get<ApiResponse<PlayEvent[]>>('/api/events', { params })).data,
  get: async (id: EntityId) =>
    (await authApi.get<ApiResponse<PlayEvent>>(`/api/events/${id}`)).data,
  create: async (input: EventInput) =>
    (await authApi.post<ApiResponse<PlayEvent>>('/api/events', input)).data,
  bulkCreate: async (input: BulkEventInput) =>
    (await authApi.post<ApiResponse<PlayEvent[]>>('/api/events/bulk', input)).data,
  createRecurring: async (input: RecurringEventInput) =>
    (await authApi.post<ApiResponse<PlayEvent[]>>('/api/events/recurring', input)).data,
  // 수정 응답은 scope와 관계없이 바뀐 일정 배열입니다(one이면 1건).
  update: async (id: EntityId, input: Partial<EventInput>, scope: EventScope = 'one') =>
    (await authApi.patch<ApiResponse<PlayEvent[]>>(`/api/events/${id}`, input, { params: { scope } })).data,
  changeStatus: async (id: EntityId, status: EventStatus) =>
    (await authApi.patch<ApiResponse<PlayEvent>>(`/api/events/${id}/status`, { status })).data,
  remove: async (id: EntityId) => (await authApi.delete(`/api/events/${id}`)).status,
  // 공개 일정(비회원 가능)
  listPublic: async (params: PublicEventQuery) =>
    (await publicApi.get<ApiResponse<PublicEvent[]>>('/api/events/public', { params })).data,
  getPublic: async (id: EntityId) =>
    (await publicApi.get<ApiResponse<PublicEvent>>(`/api/events/public/${id}`)).data,
};

export const pollAPI = {
  list: async () => (await authApi.get<ApiResponse<Poll[]>>('/api/polls')).data,
  get: async (id: EntityId) => (await authApi.get<ApiResponse<PollDetail>>(`/api/polls/${id}`)).data,
  create: async (input: PollInput) => (await authApi.post<ApiResponse<Poll>>('/api/polls', input)).data,
  update: async (id: EntityId, input: PollUpdateInput) =>
    (await authApi.patch<ApiResponse<Poll>>(`/api/polls/${id}`, input)).data,
  remove: async (id: EntityId) => (await authApi.delete(`/api/polls/${id}`)).status,
  // 확정하면 고른 날짜마다 일정이 만들어집니다.
  confirm: async (id: EntityId, input: ConfirmPollInput) =>
    (await authApi.post<ApiResponse<PlayEvent[]>>(`/api/polls/${id}/confirm`, input)).data,
};

// 공유 링크(/p/:token)로 여는 조율입니다.
export const sharedPollAPI = {
  get: async (token: string) =>
    (await publicApi.get<ApiResponse<SharedPoll>>(`/api/shared/polls/${token}`)).data,
  respond: async (token: string, input: SharedPollAnswerInput) =>
    (await authApi.put<ApiResponse<SharedPollAnswerResult>>(`/api/shared/polls/${token}/responses`, input)).data,
  // 로그인한 회원이 멤버에 자기 계정을 연결합니다.
  claim: async (token: string, memberId: EntityId) =>
    (await authApi.post<ApiResponse<PollMember>>(`/api/shared/polls/${token}/claim`, { memberId })).data,
};

export const recordAPI = {
  // 본인 기록
  list: async (params: RecordQuery = {}) =>
    (await authApi.get<ApiResponse<PlayRecord[]>>('/api/records', { params })).data,
  get: async (id: EntityId) => (await authApi.get<ApiResponse<PlayRecord>>(`/api/records/${id}`)).data,
  create: async (input: RecordInput) =>
    (await authApi.post<ApiResponse<PlayRecord>>('/api/records', input)).data,
  update: async (id: EntityId, input: Partial<RecordInput>) =>
    (await authApi.patch<ApiResponse<PlayRecord>>(`/api/records/${id}`, input)).data,
  remove: async (id: EntityId) => (await authApi.delete(`/api/records/${id}`)).status,
  // 공개 기록(비회원 가능). 보호글은 locked: true로만 옵니다.
  listPublic: async (params: RecordQuery = {}) =>
    (await publicApi.get<ApiResponse<PublicRecord[]>>('/api/records/public', { params })).data,
  getPublic: async (id: EntityId) =>
    (await publicApi.get<ApiResponse<PublicRecord>>(`/api/records/public/${id}`)).data,
  // 보호글 잠금 해제: 비밀번호가 맞으면 본문이 옵니다(틀리면 403, 1분 20번 제한).
  unlock: async (id: EntityId, password: string) =>
    (await publicApi.post<ApiResponse<PublicRecord>>(`/api/records/${id}/unlock`, { password })).data,
};

export const profileAPI = {
  // 공개 프로필. 본인은 비공개여도 볼 수 있습니다.
  get: async (id: string) =>
    (await authApi.get<ApiResponse<{ user: PublicProfile }>>(`/api/profiles/${id}`)).data,
};
