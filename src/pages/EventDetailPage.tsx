import { useState } from 'react';
import axios from 'axios';
import styled from '@emotion/styled';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Page from '../components/Page';
import FormCard from '../components/FormCard';
import EventFields, { type EventFormValues } from '../components/EventFields';
import { categoryAPI, eventAPI, sessionAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { EVENT_STATUS_LABEL, idOrNull } from '../utils/calendar';
import type { EventInput, EventScope, EventStatus, PlayEvent } from '../types';

// 일정 상세·수정(/events/:id). 서버는 본인 일정만 돌려주고, 남의 일정·없는 일정은 404입니다.
const isStatus = (error: unknown, status: number) => axios.isAxiosError(error) && error.response?.status === status;

const Summary = styled.dl`
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--space-2) var(--space-5);
  dt {
    color: var(--color-text-muted);
  }
  dd {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
    overflow-wrap: anywhere;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }
`;
const StatusBar = styled.div`
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
  margin-top: var(--space-5);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
`;

const valuesOf = (event: PlayEvent): EventFormValues => ({
  title: event.title,
  eventDate: event.eventDate,
  startTime: event.startTime,
  endTime: event.endTime ?? '',
  categoryId: event.categoryId === null ? '' : String(event.categoryId),
  sessionId: event.sessionId === null ? '' : String(event.sessionId),
  isPublic: event.isPublic,
  repeat: false,
  intervalWeeks: '1',
  count: 1,
});

const SCOPES: [EventScope, string][] = [['one', '이 일정만'], ['following', '이후 일정 모두'], ['all', '묶음 전체']];

// 수정 폼. 바꾼 칸만 서버에 보냅니다(묶음 수정 때 다른 회차의 값을 덮어쓰지 않게).
function EditForm({ event }: { event: PlayEvent }) {
  const client = useQueryClient();
  const [scope, setScope] = useState<EventScope>('one');
  const [notice, setNotice] = useState<{ kind: 'error'; text: string } | null>(null);
  const form = useForm<EventFormValues>({ defaultValues: valuesOf(event) });
  const { register, formState: { errors, dirtyFields } } = form;
  const save = useMutation({
    mutationFn: (input: Partial<EventInput>) => eventAPI.update(event.id, input, scope),
    onMutate: () => setNotice(null),
    onSuccess: async (response) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['events'] }),
        client.invalidateQueries({ queryKey: ['event', event.id] }),
      ]);
      // 저장 후 폼이 서버 값으로 새로 그려지므로(key=updatedAt) 성공 안내는 토스트로 보여줍니다.
      toast.success(response.data.length > 1 ? `일정 ${response.data.length}개를 수정했습니다.` : '일정을 수정했습니다.');
    },
    onError: (error) => setNotice({ kind: 'error', text: `수정 실패: ${messageOf(error)}` }),
  });
  return <FormCard className="card">
    <h2 style={{ fontSize: '1.05rem', marginBottom: 'var(--space-4)' }}>일정 수정</h2>
    <form noValidate onSubmit={form.handleSubmit((input) => {
      const body: Partial<EventInput> = {};
      if (dirtyFields.title) body.title = input.title.trim();
      if (dirtyFields.eventDate && scope === 'one') body.eventDate = input.eventDate;
      if (dirtyFields.startTime) body.startTime = input.startTime;
      if (dirtyFields.endTime) body.endTime = input.endTime || null;
      if (dirtyFields.categoryId) body.categoryId = idOrNull(input.categoryId);
      if (dirtyFields.sessionId) body.sessionId = idOrNull(input.sessionId);
      if (dirtyFields.isPublic) body.isPublic = input.isPublic;
      if (!Object.keys(body).length) {
        setNotice({ kind: 'error', text: '바뀐 내용이 없습니다.' });
        return;
      }
      save.mutate(body);
    })}>
      {event.seriesId && <fieldset className="modes">
        <legend>수정 범위 (반복·일괄로 만든 일정)</legend>
        {SCOPES.map(([value, label]) => <label key={value}>
          <input type="radio" name="scope" value={value} checked={scope === value} onChange={() => setScope(value)} />
          {label}
        </label>)}
      </fieldset>}
      <label>날짜
        <input type="date" disabled={scope !== 'one'} aria-invalid={!!errors.eventDate}
          {...register('eventDate', { required: '날짜를 입력하세요.' })} />
      </label>
      {scope !== 'one' && <small className="subtle">날짜는 회차마다 달라서 "이 일정만"에서만 바꿀 수 있습니다.</small>}
      {errors.eventDate && <small role="alert">{errors.eventDate.message}</small>}
      <EventFields form={form} />
      {notice && <p role="alert">{notice.text}</p>}
      <div className="actions">
        <button className="btn-primary" disabled={save.isPending}>{save.isPending ? '저장 중...' : '저장'}</button>
      </div>
    </form>
  </FormCard>;
}

export default function EventDetailPage() {
  const { id = '' } = useParams();
  const eventId = Number(id);
  const validId = Number.isSafeInteger(eventId) && eventId > 0;
  const navigate = useNavigate();
  const client = useQueryClient();
  const event = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventAPI.get(eventId),
    enabled: validId,
    retry: (count, error) => !isStatus(error, 404) && count < 1,
  });
  const categories = useQuery({ queryKey: ['categories'], queryFn: categoryAPI.list });
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => sessionAPI.list() });

  const status = useMutation({
    mutationFn: (next: EventStatus) => eventAPI.changeStatus(eventId, next),
    onSuccess: async (response) => {
      toast.success(`상태를 '${EVENT_STATUS_LABEL[response.data.status]}'(으)로 바꿨습니다.`);
      await Promise.all([
        client.invalidateQueries({ queryKey: ['events'] }),
        client.invalidateQueries({ queryKey: ['event', eventId] }),
      ]);
    },
    onError: (error) => toast.error(messageOf(error)),
  });
  const remove = useMutation({
    mutationFn: () => eventAPI.remove(eventId),
    onSuccess: async () => {
      toast.success('일정을 삭제했습니다.');
      client.removeQueries({ queryKey: ['event', eventId] });
      await client.invalidateQueries({ queryKey: ['events'] });
      navigate(event.data ? `/calendar?month=${event.data.data.eventDate.slice(0, 7)}` : '/calendar');
    },
  });

  const back = <Link className="btn" to="/calendar">달력으로</Link>;
  if (!validId || (event.isError && isStatus(event.error, 404))) {
    return <Page title="일정" actions={back}>
      <section className="card notice">
        <p role="alert">없는 일정이거나 볼 수 없는 일정입니다.</p>
        <p className="subtle" style={{ marginTop: 'var(--space-2)' }}>본인이 등록한 일정만 열 수 있습니다.</p>
      </section>
    </Page>;
  }
  if (event.isPending) return <Page title="일정" actions={back}><p className="card notice" role="status">일정을 불러오는 중...</p></Page>;
  if (event.isError) {
    return <Page title="일정" actions={back}>
      <p className="card notice" role="alert">
        {messageOf(event.error)} <button type="button" className="btn" onClick={() => void event.refetch()}>다시 조회</button>
      </p>
    </Page>;
  }

  const data = event.data.data;
  const category = categories.data?.data.find((item) => item.id === data.categoryId);
  const session = sessions.data?.data.find((item) => item.id === data.sessionId);
  const busy = status.isPending || remove.isPending;
  const deleteError = remove.isError
    ? isStatus(remove.error, 409) ? '기록이 있어 삭제할 수 없습니다.' : `삭제 실패: ${messageOf(remove.error)}`
    : '';
  return <Page title={data.title} subtitle="일정 상세 · 상태와 공개 여부, 내용을 바꿀 수 있습니다." actions={back}>
    <section className="card">
      <Summary>
        <dt>날짜</dt><dd>{data.eventDate}</dd>
        <dt>시간</dt><dd>{data.startTime}{data.endTime ? ` ~ ${data.endTime}` : ''}</dd>
        <dt>상태</dt><dd><span className="badge">{EVENT_STATUS_LABEL[data.status]}</span></dd>
        <dt>공개</dt><dd><span className="badge">{data.isPublic ? '공개' : '비공개'}</span></dd>
        <dt>카테고리</dt><dd>{category
          ? <><span className="dot" style={{ background: category.color }} aria-hidden="true" />{category.name}</>
          : data.categoryId === null ? '없음' : '확인 중...'}</dd>
        <dt>세션</dt><dd>{session ? session.title : data.sessionId === null ? '연결 안 함' : '확인 중...'}</dd>
        {data.seriesId && <><dt>묶음</dt><dd className="subtle">반복·일괄 등록으로 만든 일정입니다.</dd></>}
      </Summary>
      <StatusBar>
        <span className="subtle">상태 변경</span>
        {(['planned', 'done'] as const).map((next) => <button key={next} type="button"
          className={data.status === next ? 'btn-primary' : 'btn'}
          disabled={busy || data.status === next}
          onClick={() => status.mutate(next)}>{EVENT_STATUS_LABEL[next]}</button>)}
        <span style={{ flex: 1 }} />
        <button type="button" className="btn" disabled={busy} style={{ color: 'var(--color-danger)' }} onClick={() => {
          if (window.confirm(`'${data.title}' (${data.eventDate}) 일정을 삭제할까요? 이 일정 하나만 삭제됩니다.`)) remove.mutate();
        }}>{remove.isPending ? '삭제 중...' : '삭제'}</button>
      </StatusBar>
      {deleteError && <p role="alert" style={{ marginTop: 'var(--space-3)' }}>{deleteError}</p>}
    </section>
    {/* 기록 쓰기: 이 일정을 미리 고른 작성 폼으로 이동. 완료된 일정에서는 눈에 띄게 보여 줍니다. */}
    {data.status === 'done'
      ? <section className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', flexWrap: 'wrap', borderColor: 'var(--color-primary)' }}>
        <div>
          <strong>플레이를 마쳤나요?</strong>
          <p className="subtle">완료된 일정입니다. 기억이 생생할 때 기록을 남겨 보세요.</p>
        </div>
        <Link className="btn-primary" to={`/records?new=1&event=${data.id}`}>이 일정의 기록 쓰기</Link>
      </section>
      : <p><Link className="btn" to={`/records?new=1&event=${data.id}`}>이 일정의 기록 쓰기</Link></p>}
    {/* 저장 후 서버 값으로 폼을 다시 채우도록 updatedAt을 key로 씁니다. */}
    <EditForm key={data.updatedAt} event={data} />
  </Page>;
}
