import { useState } from 'react';
import styled from '@emotion/styled';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Page from '../components/Page';
import RecordForm from '../components/RecordForm';
import SessionPanel from '../components/SessionPanel';
import { eventAPI, recordAPI, sessionAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { addDays, localDateString } from '../utils/calendar';
import { VISIBILITY_LABEL, excerpt, recordMatches, sortRecords, type RecordSort } from '../utils/records';
import type { PlayEvent, PlayRecord } from '../types';

// 플레이 기록(/records): 위쪽 세션 목록, 기록 검색·필터·정렬, 기록 카드(보기·수정·삭제), 오른쪽 기록 현황.
// 새 기록은 ?new=1, 일정에서 오면 ?new=1&event=일정ID(그 일정이 미리 선택됨)
const Layout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: var(--space-5);
  align-items: start;
  .main {
    display: grid;
    gap: var(--space-4);
  }
  aside {
    display: grid;
    gap: var(--space-4);
  }
  @media (max-width: 960px) {
    grid-template-columns: 1fr;
  }
`;
const Toolbar = styled.section`
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
  input {
    flex: 1 1 240px;
  }
  select {
    width: auto;
    flex: 0 0 auto;
  }
`;
const RecordCard = styled.article`
  display: grid;
  gap: var(--space-2);
  .meta {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  .row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }
  h3 {
    font-size: 1.1rem;
    overflow-wrap: anywhere;
  }
  .body {
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }
  .body.full {
    color: var(--color-text);
    white-space: pre-wrap;
  }
  .tools {
    display: flex;
    gap: var(--space-3);
    flex: none;
  }
  .text-btn {
    padding: 0;
    border: 0;
    background: none;
    color: var(--color-text-muted);
    font: inherit;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
  }
  .text-btn:hover:not(:disabled) {
    color: var(--color-primary);
  }
  .text-btn.danger:hover:not(:disabled) {
    color: var(--color-danger);
  }
`;
const Stats = styled.section`
  h2 {
    font-size: 1rem;
    margin-bottom: var(--space-4);
  }
  dl {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-4);
  }
  dd {
    font-size: 1.8rem;
    font-weight: 800;
    line-height: 1.1;
  }
  dt {
    order: 2;
    color: var(--color-text-subtle);
    font-size: 0.85rem;
  }
  dl > div {
    display: flex;
    flex-direction: column;
  }
`;

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString('ko-KR');

export default function RecordsPage() {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const creating = params.get('new') === '1';
  const presetEventId = Number(params.get('event')) || null;
  const [editingId, setEditingId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  const [query, setQuery] = useState('');
  const [sessionFilter, setSessionFilter] = useState('');
  const [sort, setSort] = useState<RecordSort>('newest');

  const records = useQuery({ queryKey: ['records'], queryFn: () => recordAPI.list() });
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => sessionAPI.list() });
  // 일정 선택지: 서버 조회 한도(92일)에 맞춰 오늘 기준 61일 전 ~ 30일 뒤
  const today = localDateString(new Date());
  const range = { from: addDays(today, -61), to: addDays(today, 30) };
  const recentEvents = useQuery({ queryKey: ['events', range.from, range.to], queryFn: () => eventAPI.list(range) });
  // 범위 밖 일정(오래된 기록의 일정, 미리 고른 일정)은 하나씩 불러와 제목을 보여 줍니다.
  const inRange = new Set((recentEvents.data?.data ?? []).map((event) => event.id));
  const extraIds = recentEvents.isSuccess
    ? [...new Set([...(records.data?.data ?? []).map((record) => record.eventId), presetEventId])]
      .filter((id): id is number => id !== null && !inRange.has(id))
    : [];
  const extraEvents = useQueries({
    queries: extraIds.map((id) => ({ queryKey: ['event', id], queryFn: () => eventAPI.get(id), retry: false })),
  });
  const events: PlayEvent[] = [
    ...(recentEvents.data?.data ?? []),
    ...extraEvents.flatMap((result) => (result.data ? [result.data.data] : [])),
  ].sort((a, b) => b.eventDate.localeCompare(a.eventDate));
  const eventOf = (id: number | null) => events.find((event) => event.id === id);
  const sessionOf = (id: number | null) => sessions.data?.data.find((session) => session.id === id);

  const remove = useMutation({
    mutationFn: (record: PlayRecord) => recordAPI.remove(record.id),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['records'] });
      toast.success('기록을 삭제했습니다.');
    },
    onError: (error) => toast.error(`삭제 실패: ${messageOf(error)}`),
  });

  const openNew = () => { setEditingId(null); setParams({ new: '1' }); };
  const closeForm = () => { setEditingId(null); setParams({}); };
  const toggle = (id: number) => setExpanded((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  const all = records.data?.data ?? [];
  const shown = sortRecords(all.filter((record) =>
    (!sessionFilter || String(record.sessionId) === sessionFilter)
    && recordMatches(record, query, { session: sessionOf(record.sessionId)?.title, event: eventOf(record.eventId)?.title })), sort);
  const editing = all.find((record) => record.id === editingId);
  // 폼은 선택지(세션·일정)를 다 불러온 뒤에 그립니다. 기본값이 선택지에 없으면 select가 비어 보이기 때문입니다.
  const optionsReady = sessions.isSuccess && recentEvents.isSuccess && extraEvents.every((result) => !result.isPending);
  const formOpen = creating || !!editing;

  return <Page
    title="플레이 기록"
    subtitle="지나온 이야기와 중요한 순간을 검색하고 다시 읽어보세요."
    actions={<button type="button" className="btn-primary" onClick={openNew}>+ 새 기록 작성</button>}
  >
    <Layout>
      <div className="main">
        <SessionPanel />

        {formOpen && (optionsReady
          ? <RecordForm key={editing ? `edit-${editing.id}` : `new-${presetEventId ?? ''}`} record={editing}
            defaultEventId={presetEventId} sessions={sessions.data?.data ?? []} events={events} onDone={closeForm} />
          : <p className="card notice" role="status">
            {sessions.isError || recentEvents.isError ? '세션·일정 목록을 불러오지 못했습니다.' : '작성 폼을 준비하는 중...'}
          </p>)}

        <Toolbar className="card">
          <input type="search" placeholder="세션, 일정, 내용으로 검색" aria-label="기록 검색" value={query}
            onChange={(event) => setQuery(event.target.value)} />
          <select aria-label="세션 필터" value={sessionFilter} onChange={(event) => setSessionFilter(event.target.value)}>
            <option value="">전체 세션</option>
            {(sessions.data?.data ?? []).map((session) => <option key={session.id} value={String(session.id)}>{session.title}</option>)}
          </select>
          <select aria-label="정렬" value={sort} onChange={(event) => setSort(event.target.value as RecordSort)}>
            <option value="newest">최신순</option>
            <option value="oldest">오래된순</option>
          </select>
        </Toolbar>

        {records.isPending && <p className="card notice" role="status">기록을 불러오는 중...</p>}
        {records.isError && <p className="card notice" role="alert">
          {messageOf(records.error)} <button type="button" className="btn" onClick={() => void records.refetch()}>다시 조회</button>
        </p>}
        {records.isSuccess && all.length === 0 && <div className="card notice">
          <p>아직 작성한 기록이 없습니다.</p>
          <p style={{ marginTop: 'var(--space-3)' }}><button type="button" className="btn-primary" onClick={openNew}>첫 기록 쓰기</button></p>
        </div>}
        {records.isSuccess && all.length > 0 && shown.length === 0 && <p className="card notice">조건에 맞는 기록이 없습니다.</p>}
        {shown.map((record) => {
          const session = sessionOf(record.sessionId);
          const event = eventOf(record.eventId);
          const open = expanded.has(record.id);
          const title = event ? event.title : session?.title ?? (record.eventId ? '연결된 일정' : '기록');
          return <RecordCard key={record.id} className="card">
            <div className="meta">
              <span className="badge">{session?.title ?? '세션 없음'}</span>
              <span className="badge" style={record.visibility === 'public'
                ? undefined : { background: 'var(--color-text-muted)', color: 'var(--color-on-primary)' }}>
                {record.visibility === 'protected' ? '🔒 ' : ''}{VISIBILITY_LABEL[record.visibility]}
              </span>
              <span className="subtle">{dateLabel(record.createdAt)}</span>
            </div>
            <div className="row">
              <h3>{title}{event && <span className="subtle" style={{ fontWeight: 400 }}> · <Link to={`/events/${event.id}`}>{event.eventDate}</Link></span>}</h3>
              <div className="tools">
                <button type="button" className="text-btn" onClick={() => toggle(record.id)}>{open ? '접기' : '보기 →'}</button>
                <button type="button" className="text-btn" onClick={() => { setEditingId(record.id); setParams({}); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>수정</button>
                <button type="button" className="text-btn danger" disabled={remove.isPending} onClick={() => {
                  if (window.confirm('이 기록을 삭제할까요? 되돌릴 수 없습니다.')) remove.mutate(record);
                }}>삭제</button>
              </div>
            </div>
            <p className={open ? 'body full' : 'body'}>{open ? record.body : excerpt(record.body)}</p>
          </RecordCard>;
        })}
      </div>

      <aside>
        <Stats className="card">
          <h2>기록 현황</h2>
          <dl>
            <div><dt>전체 기록</dt><dd>{records.isSuccess ? all.length : '…'}</dd></div>
            <div><dt>세션</dt><dd>{sessions.isSuccess ? sessions.data.data.length : '…'}</dd></div>
          </dl>
        </Stats>
      </aside>
    </Layout>
  </Page>;
}
