import { useState } from 'react';
import axios from 'axios';
import styled from '@emotion/styled';
import { useForm } from 'react-hook-form';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Page from '../components/Page';
import PollSummary from '../components/PollSummary';
import { categoryAPI, eventAPI, pollAPI, sessionAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { validateEndTime } from '../utils/calendar';
import {
  POLL_STATUS_LABEL, commonDays, confirmExtras, confirmedDateRows, mergeApplied, pollConfirmedDates, pollEventRanges,
} from '../utils/polls';
import type { PlayEvent, PollDetail } from '../types';

// 조율 상세(/polls/:id, 주최자 본인만): 공유 링크 복사, 공통 가능일 달력·참여자 현황, 확정(고른 날짜마다 일정 생성).
// 확정할 날짜는 공통 가능일 달력의 칸을 눌러 고릅니다(처음에는 응답한 모두가 가능한 날이 선택됨).
const isStatus = (error: unknown, status: number) => axios.isAxiosError(error) && error.response?.status === status;

const Share = styled.div`
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-3);
  input {
    flex: 1;
  }
`;
// 확정된 날짜 목록(공유 링크 페이지와 같은 모양): 날짜(굵게) + 시간, 왼쪽 2px 금색 선(장식)
const Confirmed = styled.section`
  .confirmed {
    display: grid;
    gap: var(--space-2);
    margin-top: var(--space-3);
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
`;
const ConfirmBox = styled.section`
  form {
    display: grid;
    gap: var(--space-3);
    max-width: 640px;
  }
  .field-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }
`;

interface ConfirmForm { startTime: string; endTime: string; categoryId: string; sessionId: string }

// 확정 폼: 고른 날짜마다 같은 시각으로 일정이 만들어집니다(서버 confirm_poll, 한 트랜잭션).
// 카테고리·세션(선택)을 고르면 확정 직후 만들어진 일정마다 기존 수정 API로 넣습니다. 일부가 실패해도 확정은 유지됩니다.
// 선택 목록은 일정 등록 폼(EventFields)과 같은 조회(['categories'], ['sessions'])를 씁니다.
function ConfirmPanel({ poll, selectedIds, onClear, onConfirmed }: {
  poll: PollDetail;
  selectedIds: ReadonlySet<number>;
  onClear: () => void;
  onConfirmed: (events: PlayEvent[]) => void;
}) {
  const client = useQueryClient();
  const [errorText, setErrorText] = useState('');
  const form = useForm<ConfirmForm>({ defaultValues: { startTime: '19:00', endTime: '', categoryId: '', sessionId: '' } });
  const { register, formState: { errors }, getValues } = form;
  const categories = useQuery({ queryKey: ['categories'], queryFn: categoryAPI.list });
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => sessionAPI.list() });
  const picked = poll.dates.filter((date) => selectedIds.has(date.id));
  const confirm = useMutation({
    mutationFn: async (input: ConfirmForm) => {
      const response = await pollAPI.confirm(poll.id, {
        items: picked.map((date) => ({ pollDateId: date.id, startTime: input.startTime, endTime: input.endTime || null })),
      });
      const extras = confirmExtras(input.categoryId, input.sessionId);
      if (!extras) return { events: response.data, failed: 0, applied: false };
      // 확정은 이미 끝났으므로 여기서 실패해도 오류로 던지지 않고 실패 개수만 셉니다.
      const results = await Promise.allSettled(
        // 수정 응답은 바뀐 일정 배열(scope=one이면 1건)입니다.
        response.data.map(async (event) => (await eventAPI.update(event.id, extras)).data[0] ?? event),
      );
      return { ...mergeApplied(response.data, results), applied: true };
    },
    onSuccess: async ({ events, failed, applied }) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['poll', poll.id] }),
        client.invalidateQueries({ queryKey: ['polls'] }),
        client.invalidateQueries({ queryKey: ['events'] }),
        client.invalidateQueries({ queryKey: ['event'] }),
      ]);
      toast.success(`조율을 확정하고 일정 ${events.length}개를 만들었습니다.`);
      if (applied && failed > 0)
        toast.warning(`일부 일정에 적용하지 못했습니다(${failed}/${events.length}개). 일정 상세에서 카테고리·세션을 지정할 수 있습니다.`,
          { autoClose: false });
      onConfirmed(events);
    },
  });
  return <ConfirmBox className="card">
    <h2 style={{ fontSize: '1.05rem', marginBottom: 'var(--space-3)' }}>확정하기</h2>
    <form noValidate onSubmit={form.handleSubmit((input) => {
      if (!picked.length) { setErrorText('위 달력에서 확정할 날짜를 하나 이상 고르세요.'); return; }
      if (picked.length > 60) { setErrorText('한 번에 60일까지 확정할 수 있습니다.'); return; }
      setErrorText('');
      if (window.confirm(`${picked.length}개 날짜로 확정할까요? 확정하면 더 이상 응답을 받지 않습니다.`)) confirm.mutate(input);
    })}>
      <div>
        <p style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
          <strong>확정할 날짜 {picked.length}일</strong>
          <button type="button" className="btn" disabled={!picked.length} onClick={onClear}>선택 해제</button>
        </p>
        <p className="subtle" style={{ marginTop: 'var(--space-2)' }}>
          {picked.length ? picked.map((date) => date.date).join(', ') : '위 달력에서 날짜 칸을 눌러 고르세요. 공통 가능일이 아니어도 고를 수 있습니다.'}
        </p>
      </div>
      <div className="field-row">
        <label>시작 시간
          <input type="time" aria-invalid={!!errors.startTime} {...register('startTime', { required: '시작 시간을 입력하세요.', deps: ['endTime'] })} />
        </label>
        <label>종료 시간 (선택)
          <input type="time" aria-invalid={!!errors.endTime} {...register('endTime', {
            validate: (value) => validateEndTime(getValues('startTime'), value),
          })} />
        </label>
      </div>
      {(errors.startTime || errors.endTime) && <small role="alert">{errors.startTime?.message ?? errors.endTime?.message}</small>}
      <div className="field-row">
        <label>카테고리 (선택)
          <select {...register('categoryId')} disabled={categories.isPending}>
            <option value="">선택 안 함</option>
            {(categories.data?.data ?? []).map((category) => <option key={category.id} value={String(category.id)}>{category.name}</option>)}
          </select>
        </label>
        <label>세션 (선택)
          <select {...register('sessionId')} disabled={sessions.isPending}>
            <option value="">선택 안 함</option>
            {(sessions.data?.data ?? []).map((session) => <option key={session.id} value={String(session.id)}>{session.title}</option>)}
          </select>
        </label>
      </div>
      <small className="subtle">고르면 이번 확정으로 만들어지는 모든 일정에 적용됩니다.</small>
      {categories.isError && <small role="alert">카테고리를 불러오지 못했습니다: {messageOf(categories.error)}</small>}
      {sessions.isError && <small role="alert">세션 목록을 불러오지 못했습니다: {messageOf(sessions.error)}</small>}
      {errorText && <p role="alert">{errorText}</p>}
      {confirm.isError && <p role="alert">확정 실패: {messageOf(confirm.error)}</p>}
      <button className="btn-primary" style={{ justifySelf: 'start' }} disabled={confirm.isPending}>
        {confirm.isPending ? '확정 중...' : '확정하고 일정 만들기'}
      </button>
    </form>
  </ConfirmBox>;
}

export default function PollDetailPage() {
  const { id = '' } = useParams();
  const pollId = Number(id);
  const validId = Number.isSafeInteger(pollId) && pollId > 0;
  const [created, setCreated] = useState<PlayEvent[]>([]);
  // 확정할 날짜 선택. null이면 아직 손대지 않은 상태라 "응답한 모두 가능한 날"을 기본으로 씁니다.
  const [picked, setPicked] = useState<Set<number> | null>(null);
  const [copied, setCopied] = useState('');
  const poll = useQuery({
    queryKey: ['poll', pollId],
    queryFn: () => pollAPI.get(pollId),
    enabled: validId,
    retry: (count, error) => !isStatus(error, 404) && count < 1,
  });
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => sessionAPI.list() });
  // 확정된 조율이면 내 일정 목록(기존 GET /api/events, 달력과 같은 ['events', from, to] 키)을 조율 기간만큼 읽어
  // pollId가 이 조율인 일정의 날짜·시각을 "확정된 날짜"로 보여 줍니다. 확정 전에는 조회하지 않습니다.
  const confirmedRanges = poll.data?.data.status === 'confirmed' ? pollEventRanges(poll.data.data.dates) : [];
  const rangeEvents = useQueries({
    queries: confirmedRanges.map((range) => ({
      queryKey: ['events', range.from, range.to],
      queryFn: () => eventAPI.list(range),
    })),
  });
  const confirmedRows = confirmedDateRows(
    pollConfirmedDates(rangeEvents.flatMap((result) => result.data?.data ?? []), pollId),
  );

  const back = <Link className="btn" to="/polls">목록으로</Link>;
  if (!validId || (poll.isError && isStatus(poll.error, 404))) {
    return <Page title="일정 조율" actions={back}>
      <section className="card notice"><p role="alert">없는 조율이거나 볼 수 없는 조율입니다.</p></section>
    </Page>;
  }
  if (poll.isPending) return <Page title="일정 조율" actions={back}><p className="card notice" role="status">조율을 불러오는 중...</p></Page>;
  if (poll.isError) {
    return <Page title="일정 조율" actions={back}>
      <p className="card notice" role="alert">
        {messageOf(poll.error)} <button type="button" className="btn" onClick={() => void poll.refetch()}>다시 조회</button>
      </p>
    </Page>;
  }

  const data = poll.data.data;
  const shareUrl = `${window.location.origin}/#/p/${data.shareToken}`;
  const session = sessions.data?.data.find((item) => item.id === data.sessionId);
  const selectedIds = picked ?? new Set(
    [...commonDays(data.dates, data.members, data.responses).days].filter(([, day]) => day.level === 'all').map(([id]) => id),
  );
  const toggle = (id: number) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };
  return <Page
    title={data.title}
    subtitle={`${POLL_STATUS_LABEL[data.status]} · 기간 ${data.dates[0]?.date ?? '-'} ~ ${data.dates.at(-1)?.date ?? '-'} (${data.dates.length}일) · 참여자 ${data.members.length}명${session ? ` · ${session.title}` : ''}`}
    actions={back}
  >
    {confirmedRows.length > 0 && <Confirmed className="card" aria-labelledby="confirmed-title">
      <h2 id="confirmed-title" style={{ fontSize: '1.05rem' }}>확정된 날짜</h2>
      <ul className="confirmed">
        {confirmedRows.map((row) => <li key={row.key}><strong>{row.date}</strong><span>{row.time}</span></li>)}
      </ul>
    </Confirmed>}

    <section className="card">
      <strong>공유 링크</strong>
      <p className="subtle">참여자에게 보내면 로그인 없이 자기 이름을 골라 응답할 수 있습니다.</p>
      <Share>
        <input readOnly value={shareUrl} aria-label="공유 링크" onFocus={(event) => event.currentTarget.select()} />
        <button type="button" className="btn" onClick={() => {
          void navigator.clipboard.writeText(shareUrl).then(
            () => setCopied('링크를 복사했습니다.'),
            () => setCopied('복사하지 못했습니다. 링크를 직접 선택해 복사하세요.'),
          );
        }}>복사</button>
        <a className="btn" href={shareUrl} target="_blank" rel="noreferrer">열기</a>
      </Share>
      {copied && <small role="status">{copied}</small>}
    </section>

    <section className="card">
      <h2 style={{ fontSize: '1.05rem', marginBottom: 'var(--space-3)' }}>응답 현황</h2>
      {data.status === 'open' && <p className="subtle" style={{ marginBottom: 'var(--space-3)' }}>
        날짜 칸을 누르면 확정할 날짜로 고르거나 뺍니다.
      </p>}
      <PollSummary parts={data} selectedIds={data.status === 'open' ? selectedIds : undefined}
        onToggleSelect={data.status === 'open' ? toggle : undefined} />
      <p style={{ marginTop: 'var(--space-3)' }}>
        <button type="button" className="btn" disabled={poll.isFetching} onClick={() => void poll.refetch()}>
          {poll.isFetching ? '새로 고치는 중...' : '응답 새로 고침'}
        </button>
      </p>
    </section>

    {data.status === 'open' && <ConfirmPanel poll={data} selectedIds={selectedIds} onClear={() => setPicked(new Set())} onConfirmed={setCreated} />}
    {data.status !== 'open' && <section className="card">
      <p><span className="badge">{POLL_STATUS_LABEL[data.status]}</span> {data.status === 'confirmed'
        ? '확정된 조율입니다. 만들어진 일정은 내 달력에서 볼 수 있습니다.'
        : '종료된 조율입니다. 더 이상 응답을 받지 않습니다.'}</p>
      {created.length > 0 && <ul style={{ marginTop: 'var(--space-3)', paddingLeft: 'var(--space-5)' }}>
        {created.map((event) => <li key={event.id}>
          <Link to={`/events/${event.id}`}>{event.eventDate} {event.startTime} {event.title}</Link>
        </li>)}
      </ul>}
      <p style={{ marginTop: 'var(--space-3)' }}><Link className="btn" to="/calendar">내 달력 보기</Link></p>
    </section>}
  </Page>;
}
