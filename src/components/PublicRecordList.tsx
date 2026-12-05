import { useState } from 'react';
import axios from 'axios';
import styled from '@emotion/styled';
import { useMutation, useQueries } from '@tanstack/react-query';
import { recordAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import type { PublicEvent, PublicRecord } from '../types';

// 공개 프로필의 공개 기록(비로그인 가능). 서버 공개 기록 조회에 작성자(owner) 조건이 없어서,
// 이 프로필에서 보이는 공개 일정마다 GET /api/records/public?event=일정ID로 불러와 합칩니다.
// 비밀번호 보호 기록은 locked: true(본문 없음)로 오고, 비밀번호를 넣으면 unlock API로 본문을 받습니다.
const List = styled.ul`
  display: grid;
  gap: var(--space-3);
  list-style: none;
  padding: 0;
  margin: 0;
  li {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }
  .meta {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  .body {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  form {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  form input {
    flex: 1 1 180px;
    width: auto;
  }
`;

const isStatus = (error: unknown, status: number) => axios.isAxiosError(error) && error.response?.status === status;

function LockedBody({ record, onUnlocked }: { record: PublicRecord; onUnlocked: (body: string) => void }) {
  const [password, setPassword] = useState('');
  const unlock = useMutation({
    mutationFn: () => recordAPI.unlock(record.id, password),
    onSuccess: (response) => {
      if (!response.data.locked) onUnlocked(response.data.body);
    },
  });
  return <>
    <p className="subtle">🔒 비밀번호로 보호된 기록입니다. 작성자에게 받은 비밀번호를 입력하세요.</p>
    <form onSubmit={(event) => { event.preventDefault(); if (password) unlock.mutate(); }}>
      <input type="password" autoComplete="off" aria-label="기록 비밀번호" placeholder="비밀번호" value={password}
        onChange={(event) => setPassword(event.target.value)} />
      <button className="btn" disabled={!password || unlock.isPending}>{unlock.isPending ? '확인 중...' : '열기'}</button>
    </form>
    {unlock.isError && <small role="alert">
      {isStatus(unlock.error, 403) ? '비밀번호가 맞지 않습니다.'
        : isStatus(unlock.error, 429) ? '시도가 너무 많습니다. 잠시 후 다시 시도하세요.'
          : messageOf(unlock.error)}
    </small>}
  </>;
}

export default function PublicRecordList({ events }: { events: readonly PublicEvent[] }) {
  // 잠금을 푼 기록의 본문(새로 고치면 다시 잠김)
  const [unlocked, setUnlocked] = useState<ReadonlyMap<number, string>>(new Map());
  const results = useQueries({
    queries: events.map((event) => ({
      queryKey: ['public-records', 'event', event.id],
      queryFn: () => recordAPI.listPublic({ event: event.id }),
    })),
  });
  const pending = results.some((result) => result.isPending);
  const failed = results.find((result) => result.isError);
  const seen = new Set<number>();
  const records = results
    .flatMap((result, index) => (result.data?.data ?? []).map((record) => ({ record, event: events[index]! })))
    .filter(({ record }) => (seen.has(record.id) ? false : (seen.add(record.id), true)))
    .sort((a, b) => b.record.createdAt.localeCompare(a.record.createdAt));

  if (events.length === 0) return <p className="notice">이 달에는 공개 일정이 없어 보여 줄 기록이 없습니다.</p>;
  if (pending) return <p className="notice" role="status">기록을 불러오는 중...</p>;
  return <>
    {failed && <p className="notice" role="alert">
      일부 기록을 불러오지 못했습니다: {messageOf(failed.error)}{' '}
      <button type="button" className="btn" onClick={() => results.forEach((result) => { if (result.isError) void result.refetch(); })}>다시 조회</button>
    </p>}
    {records.length === 0
      ? !failed && <p className="notice">이 달의 공개 일정에 연결된 공개 기록이 없습니다.</p>
      : <List>{records.map(({ record, event }) => {
        const body = record.locked ? unlocked.get(record.id) : record.body;
        return <li key={record.id}>
          <div className="meta">
            <strong>{event.title}</strong>
            <span className="subtle">{event.eventDate}</span>
            {record.visibility === 'protected' && <span className="badge">{body === undefined ? '🔒 보호' : '🔓 열림'}</span>}
            <span className="subtle">작성 {new Date(record.createdAt).toLocaleDateString('ko-KR')}</span>
          </div>
          {body !== undefined
            ? <p className="body">{body}</p>
            : <LockedBody record={record} onUnlocked={(text) => setUnlocked((current) => new Map(current).set(record.id, text))} />}
        </li>;
      })}</List>}
  </>;
}
