import { useState } from 'react';
import axios from 'axios';
import styled from '@emotion/styled';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import PollCalendar from '../components/PollCalendar';
import PollSummary from '../components/PollSummary';
import { useAuth } from '../contexts/AuthContext';
import { sharedPollAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import {
  ANSWER_LABEL,
  MAX_MEMO,
  POLL_STATUS_LABEL,
  answersPayload,
  browserStorage,
  confirmedDateRows,
  initialAnswers,
  initialMemoMode,
  memoText,
  memberAnswers,
  nextAnswer,
  recallMember,
  rememberMember,
  respondedMemberIds,
  validateMemo,
} from '../utils/polls';
import type { PollAnswerValue, SharedPoll } from '../types';

// 공유 링크로 여는 조율(/p/:token, 로그인 없이 가능).
// 1) 내 이름 고르기(브라우저에 기억) → 2) 응답 달력에서 안 되는 날 누르기(기본 모두 가능) → 3) 기간 전체를 한 번에 저장
// 로그인한 회원은 고른 이름에 자기 계정을 연결(claim)할 수 있습니다. 연결된 이름은 그 회원만 응답을 바꿀 수 있습니다.
const isStatus = (error: unknown, status: number) => axios.isAxiosError(error) && error.response?.status === status;

const Wrap = styled.div`
  display: grid;
  gap: var(--space-4);
  /* 확정된 날짜 목록: 날짜(굵게) + 시간, 왼쪽 2px 금색 선(장식) */
  .confirmed {
    display: grid;
    gap: var(--space-2);
    list-style: none;
  }
  .confirmed li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-left: 2px solid var(--color-accent);
    border-radius: var(--radius-sm);
    background: var(--color-surface-muted);
  }
  .confirmed span {
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }
  h1 {
    font-size: 1.5rem;
  }
  h2 {
    font-size: 1.05rem;
    margin-bottom: var(--space-3);
  }
  .members {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .members button[aria-pressed='true'] {
    border-color: var(--color-primary);
    background: var(--color-primary);
    color: var(--color-on-primary);
  }
  .mode {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    flex-wrap: wrap;
    margin-bottom: var(--space-3);
  }
  .mode button[aria-pressed='true'] {
    border-color: var(--color-text-muted);
    background: var(--color-text-muted);
    color: var(--color-on-primary);
  }
  .memo-edit {
    display: grid;
    gap: var(--space-2);
  }
  .memo-view {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .memo-view span {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .text-btn {
    flex: none;
    padding: 0;
    border: 0;
    background: none;
    color: var(--color-primary);
    font: inherit;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
  }
  .memo-buttons {
    display: flex;
    gap: var(--space-2);
  }
  /* 메모 칸 안 버튼은 메모 글자(0.9rem)보다 작게 */
  .memo-buttons button {
    min-height: 28px;
    padding: 0 var(--space-3);
    font-size: 0.8rem;
  }
  .memo-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  .actions {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
    margin-top: var(--space-4);
  }
`;

// 고른 참여자의 응답 달력. key를 참여자 id로 줘서 사람을 바꾸면 그 사람의 저장된 응답으로 새로 채웁니다.
// 처음에는 모든 날짜가 "가능"이고, 칸을 누르면 가능 ↔ 불가능(미정 모드에서는 미정 ↔ 가능)으로 바뀝니다.
// 고른 참여자의 응답 카드 + 공통 가능일·참여자 표 카드. 표의 내 줄에서 메모를 쓰고 그 칸의 "응답 저장"으로 바로 저장합니다.
// 메모·날짜 응답·저장 동작을 한 컴포넌트가 들고 있어, 위 버튼과 표 안 버튼이 같은 값을 같은 요청으로 보냅니다.
function AnswerForm({ token, poll, memberId }: { token: string; poll: SharedPoll; memberId: number }) {
  const client = useQueryClient();
  const { user } = useAuth();
  const member = poll.members.find((item) => item.id === memberId)!;
  const dateIds = poll.dates.map((date) => date.id);
  const saved = respondedMemberIds(poll.responses).has(memberId);
  const [answers, setAnswers] = useState<Record<number, PollAnswerValue>>(() =>
    initialAnswers(dateIds, memberAnswers(poll.responses, memberId)));
  const [maybeMode, setMaybeMode] = useState(false);
  // 이미 저장된 메모가 있으면 채워 둡니다. 보기/편집 상태도 이 참여자 기준으로 정합니다.
  // 부모가 key={참여자 id}로 그리므로 이름을 바꿔 고르면 이 컴포넌트가 새로 만들어집니다.
  // 그래서 편집 중에 이름을 바꾸면 저장하지 않은 메모는 버려집니다(의도된 동작).
  const [memo, setMemo] = useState(member.memo ?? '');
  const [memoMode, setMemoMode] = useState(() => initialMemoMode(saved, member.memo));
  // 취소하면 편집 전 메모로 되돌리고, 처음 상태 규칙으로 다시 정합니다(응답·메모가 없으면 계속 입력 상태).
  const cancelMemo = () => {
    setMemo(member.memo ?? '');
    setMemoMode(initialMemoMode(saved, member.memo));
  };
  const memoError = validateMemo(memo);
  const [errorText, setErrorText] = useState('');
  const open = poll.status === 'open';
  const counts = { yes: 0, maybe: 0, no: 0 };
  for (const id of dateIds) counts[answers[id] ?? 'yes'] += 1;

  const respond = useMutation({
    // 메모는 항상 함께 보냅니다(비우면 빈 문자열 → 서버가 메모를 지움).
    mutationFn: () => sharedPollAPI.respond(token, { memberId, answers: answersPayload(dateIds, answers), memo: memo.trim() }),
    onMutate: () => setErrorText(''),
    onSuccess: async () => {
      toast.success('응답을 저장했습니다.');
      setMemoMode('view');
      await client.invalidateQueries({ queryKey: ['shared-poll', token] });
    },
    onError: (error) => setErrorText(isStatus(error, 403)
      ? '회원 계정이 연결된 이름입니다. 그 회원으로 로그인해야 응답할 수 있습니다.'
      : messageOf(error)),
  });
  const claim = useMutation({
    mutationFn: () => sharedPollAPI.claim(token, memberId),
    onMutate: () => setErrorText(''),
    onSuccess: async () => {
      toast.success(`'${member.name}'에 내 계정을 연결했습니다.`);
      await client.invalidateQueries({ queryKey: ['shared-poll', token] });
    },
    onError: (error) => setErrorText(`계정 연결 실패: ${messageOf(error)}`),
  });

  const saveLabel = respond.isPending ? '저장 중...' : saved ? '응답 다시 저장' : '응답 저장';
  const save = () => respond.mutate();

  return <>
  <section className="card">
    <h2>
      {member.name}님의 응답 <span className="badge" style={saved ? { background: 'var(--color-primary)', color: 'var(--color-on-primary)' } : undefined}>
        {saved ? '응답함' : '미응답'}
      </span> {member.claimed && <span className="badge">회원 연결됨</span>}
    </h2>
    {!open && <p className="notice">{POLL_STATUS_LABEL[poll.status]}된 조율이라 응답을 바꿀 수 없습니다.</p>}
    {member.claimed && !user && open && <p className="subtle" style={{ marginBottom: 'var(--space-3)' }}>
      회원 계정이 연결된 이름입니다. 응답을 바꾸려면 <Link to="/login">로그인</Link>하세요.
    </p>}
    {open && <div className="mode">
      <span className="subtle">
        {maybeMode ? '미정 모드: 칸을 누르면 미정 ↔ 가능' : '칸을 누르면 가능 ↔ 불가능'} · 가능 {counts.yes} · 미정 {counts.maybe} · 불가능 {counts.no}
      </span>
      <button type="button" className="btn" aria-pressed={maybeMode} onClick={() => setMaybeMode((value) => !value)}>
        미정 모드 {maybeMode ? 'ON' : 'OFF'}
      </button>
    </div>}
    <PollCalendar
      dates={poll.dates}
      disabled={!open || respond.isPending}
      onCellClick={open ? (id) => setAnswers((current) => ({ ...current, [id]: nextAnswer(current[id] ?? 'yes', maybeMode) })) : undefined}
      cellOf={(id) => {
        const answer = answers[id] ?? 'yes';
        return { className: answer, text: answer === 'no' ? '불가능' : ANSWER_LABEL[answer] };
      }}
      legend={<>
        <span><i style={{ background: 'color-mix(in srgb, var(--color-success) 16%, var(--color-surface))', borderColor: 'var(--color-success)' }} />가능</span>
        <span><i style={{ background: 'color-mix(in srgb, var(--color-danger) 14%, var(--color-surface))', borderColor: 'var(--color-danger)' }} />불가능</span>
        <span><i style={{ background: 'repeating-linear-gradient(135deg, var(--color-border) 0 3px, var(--color-surface) 3px 6px)' }} />미정</span>
      </>}
    />
    {open && <p className="subtle" style={{ marginTop: 'var(--space-3)' }}>
      메모는 아래 참여자 표의 내 줄에서 쓰거나 "수정"으로 고치고, 그 칸의 "저장"이나 이 버튼으로 응답과 함께 저장합니다.
    </p>}
    {errorText && <p role="alert" style={{ marginTop: 'var(--space-3)' }}>{errorText}</p>}
    {open && <div className="actions">
      <button type="button" className="btn-primary" disabled={respond.isPending || memoError !== true} onClick={save}>{saveLabel}</button>
      {user && !member.claimed && <button type="button" className="btn" disabled={claim.isPending} onClick={() => {
        if (window.confirm(`'${member.name}'을(를) 내 계정과 연결할까요? 연결하면 이 이름의 응답은 내 계정으로만 바꿀 수 있습니다.`)) claim.mutate();
      }}>{claim.isPending ? '연결 중...' : '이 이름을 내 계정에 연결'}</button>}
    </div>}
  </section>

  <section className="card">
    <h2>공통 가능일</h2>
    <PollSummary
      parts={poll}
      highlightMemberId={memberId}
      tableNote={open && memoMode === 'edit'
        ? '아직 응답하지 않았다면 메모를 쓰고 저장할 때 위 달력의 날짜 응답(기본값: 모두 가능)도 함께 저장되어 "응답함"이 됩니다.'
        : undefined}
      memoCell={(row) => (row.id !== memberId || !open ? undefined : memoMode === 'view' ? <div className="memo-view">
        <span className={memoText(memo) === '-' ? 'subtle' : undefined}>{memoText(memo)}</span>
        <button type="button" className="text-btn" onClick={() => setMemoMode('edit')}>수정</button>
      </div> : <div className="memo-edit">
        <textarea rows={2} maxLength={MAX_MEMO} value={memo} disabled={respond.isPending} aria-label={`${row.name} 메모`}
          placeholder="일정 관련 상세 메모를 입력합니다." aria-invalid={memoError !== true}
          onChange={(event) => setMemo(event.target.value)} />
        <div className="memo-foot">
          <small className={memoError === true ? 'subtle' : undefined} role={memoError === true ? undefined : 'alert'}>
            {memoError === true ? `${memo.trim().length} / ${MAX_MEMO}자` : memoError}
          </small>
          <span className="memo-buttons">
            <button type="button" className="btn-primary" disabled={respond.isPending || memoError !== true} onClick={save}>
              {respond.isPending ? '저장 중...' : '저장'}
            </button>
            <button type="button" className="btn" disabled={respond.isPending} onClick={cancelMemo}>취소</button>
          </span>
        </div>
        {errorText && <small role="alert">{errorText}</small>}
      </div>)}
    />
  </section>
  </>;
}

export default function SharedPollPage() {
  const { token = '' } = useParams();
  const [memberId, setMemberId] = useState<number | null>(() => recallMember(browserStorage(), token));
  const poll = useQuery({
    queryKey: ['shared-poll', token],
    queryFn: () => sharedPollAPI.get(token),
    retry: (count, error) => !isStatus(error, 404) && count < 1,
  });

  if (poll.isPending) return <p className="notice" role="status">조율을 불러오는 중...</p>;
  if (poll.isError) {
    return <section className="card notice">
      <p role="alert">{isStatus(poll.error, 404) ? '링크를 찾을 수 없습니다. 주소를 다시 확인하세요.' : messageOf(poll.error)}</p>
      {!isStatus(poll.error, 404) && <p style={{ marginTop: 'var(--space-3)' }}>
        <button type="button" className="btn" onClick={() => void poll.refetch()}>다시 조회</button>
      </p>}
    </section>;
  }
  const data = poll.data.data;
  const confirmedRows = confirmedDateRows(data.confirmedDates);
  // 기억한 멤버가 이 조율에 없으면(삭제 등) 선택하지 않은 것으로 봅니다.
  const selected = data.members.some((member) => member.id === memberId) ? memberId : null;
  const choose = (id: number | null) => {
    setMemberId(id);
    rememberMember(browserStorage(), token, id);
  };

  return <Wrap>
    <section className="card">
      <span className="badge">{POLL_STATUS_LABEL[data.status]}</span>
      <h1 style={{ marginTop: 'var(--space-2)' }}>{data.title}</h1>
      <p className="subtle">
        기간 {data.dates[0]?.date ?? '-'} ~ {data.dates.at(-1)?.date ?? '-'} ({data.dates.length}일) · 참여자 {data.members.length}명
      </p>
    </section>

    <section className="card">
      <h2>내 이름 고르기</h2>
      {data.members.length === 0
        ? <p className="notice">참여자가 없습니다.</p>
        : <div className="members" role="group" aria-label="참여자">
          {data.members.map((member) => <button key={member.id} type="button" className="btn"
            aria-pressed={member.id === selected} onClick={() => choose(member.id === selected ? null : member.id)}>
            {member.name}{member.claimed ? ' · 회원' : ''}
          </button>)}
        </div>}
      <p className="subtle" style={{ marginTop: 'var(--space-2)' }}>고른 이름은 이 브라우저에 기억됩니다.</p>
    </section>

    {selected !== null
      ? <AnswerForm key={selected} token={token} poll={data} memberId={selected} />
      : <section className="card">
        <h2>공통 가능일</h2>
        <PollSummary parts={data} />
      </section>}

    {/* 확정된 날짜: 값이 있을 때만 보입니다(확정 전·서버 배포 전처럼 필드가 없거나 비면 숨김). */}
    {confirmedRows.length > 0 && <section className="card" aria-labelledby="confirmed-title">
      <h2 id="confirmed-title">확정된 날짜</h2>
      <p className="subtle" style={{ margin: 'var(--space-1) 0 var(--space-3)' }}>방장이 아래 날짜로 일정을 확정했습니다.</p>
      <ul className="confirmed">
        {confirmedRows.map((row) => <li key={row.key}><strong>{row.date}</strong><span>{row.time}</span></li>)}
      </ul>
    </section>}
  </Wrap>;
}
