import { useState } from 'react';
import styled from '@emotion/styled';
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import PublicRecordList from '../components/PublicRecordList';
import { eventAPI, profileAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { addMonths, groupByDate, monthRange, yearMonthOf } from '../utils/month';
import type { EventStatus, PlayRole } from '../types';

// 공개 프로필(/u/:id): 로그인 없이 열 수 있습니다. 비공개·비활성·없는 계정은 서버가 404로 답합니다.
const roleLabel: Record<PlayRole, string> = { gm: 'GM', pl: 'PL', both: 'GM·PL' };
const statusLabel: Record<EventStatus, string> = { planned: '예정', in_progress: '진행 중', done: '완료' };
const weekdays = ['일', '월', '화', '수', '목', '금', '토'];

// YYYY-MM-DD → "12월 5일 (토)". UTC로 읽어 브라우저 시간대에 따라 날짜가 밀리지 않게 합니다.
function dayLabel(date: string) {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const weekday = weekdays[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${month}월 ${day}일 (${weekday})`;
}

const Wrap = styled.div`
  display: grid;
  gap: var(--space-5);
`;
const ProfileCard = styled.section`
  display: flex;
  gap: var(--space-5);
  align-items: flex-start;
  .avatar {
    flex: none;
    display: grid;
    place-items: center;
    width: 88px;
    height: 88px;
    border-radius: 50%;
    object-fit: cover;
    background: var(--color-primary);
    color: var(--color-on-primary);
    font-size: 2rem;
    font-weight: 800;
  }
  h1 {
    font-size: 1.5rem;
  }
  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--space-2) var(--space-4);
    margin-top: var(--space-3);
  }
  dt {
    color: var(--color-text-muted);
  }
  .bio {
    margin-top: var(--space-4);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  @media (max-width: 700px) {
    flex-direction: column;
  }
`;
const MonthBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  h2 {
    font-size: 1.1rem;
  }
  div {
    display: flex;
    gap: var(--space-2);
  }
`;
const DayGroup = styled.section`
  & + & {
    margin-top: var(--space-4);
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }
  h3 {
    font-size: 0.95rem;
    margin-bottom: var(--space-2);
  }
  ul {
    display: grid;
    gap: var(--space-2);
    list-style: none;
    padding: 0;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex-wrap: wrap;
  }
  time {
    min-width: 96px;
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex: none;
  }
  .title {
    flex: 1;
    font-weight: 600;
  }
`;

export default function PublicProfilePage() {
  const { id = '' } = useParams();
  const [month, setMonth] = useState(() => yearMonthOf(new Date()));
  const range = monthRange(month);
  const profile = useQuery({
    queryKey: ['public-profile', id],
    queryFn: () => profileAPI.get(id),
    // 404(비공개·없음)는 다시 시도해도 같으므로 재시도하지 않습니다.
    retry: (count, error) => !(axios.isAxiosError(error) && error.response?.status === 404) && count < 1,
  });
  const events = useQuery({
    queryKey: ['public-events', id, range.from, range.to],
    queryFn: () => eventAPI.listPublic({ owner: id, ...range }),
    enabled: profile.isSuccess,
  });

  if (profile.isPending) return <p className="notice" role="status">프로필을 불러오는 중...</p>;
  if (profile.isError) {
    const notFound = axios.isAxiosError(profile.error) && profile.error.response?.status === 404;
    return <section className="card notice">
      <p role="alert">{notFound ? '비공개이거나 없는 프로필입니다.' : messageOf(profile.error)}</p>
      <p style={{ marginTop: 'var(--space-4)' }}><Link className="btn" to="/">처음으로</Link></p>
    </section>;
  }

  const user = profile.data.data.user;
  const groups = groupByDate(events.data?.data ?? []);
  return <Wrap>
    <ProfileCard className="card">
      {user.avatar
        ? <img className="avatar" src={user.avatar} alt="" />
        : <span className="avatar" aria-hidden="true">{(user.name || '?').slice(0, 1)}</span>}
      <div>
        <h1>{user.name || '이름 없음'}</h1>
        <dl>
          <dt>주력 룰</dt><dd>{user.mainRule || '미입력'}</dd>
          <dt>역할</dt><dd><span className="badge">{roleLabel[user.playRole] ?? user.playRole}</span></dd>
          <dt>플랫폼</dt>
          <dd>{user.platforms.length
            ? <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 'var(--space-1)' }}>
              {user.platforms.map((platform) => <span key={platform} className="badge">{platform}</span>)}
            </span>
            : '미입력'}</dd>
        </dl>
        {user.bio && <p className="bio">{user.bio}</p>}
      </div>
    </ProfileCard>

    <section className="card">
      <MonthBar>
        <h2>{month.year}년 {month.month}월 공개 일정</h2>
        <div>
          <button type="button" className="btn" onClick={() => setMonth((value) => addMonths(value, -1))}>이전 달</button>
          <button type="button" className="btn" onClick={() => setMonth(yearMonthOf(new Date()))}>이번 달</button>
          <button type="button" className="btn" onClick={() => setMonth((value) => addMonths(value, 1))}>다음 달</button>
        </div>
      </MonthBar>
      {events.isPending && <p className="notice" role="status">일정을 불러오는 중...</p>}
      {events.isError && <p className="notice" role="alert">
        {messageOf(events.error)} <button type="button" className="btn" onClick={() => void events.refetch()}>다시 조회</button>
      </p>}
      {events.isSuccess && (groups.length === 0
        ? <p className="notice">이 달에는 공개 일정이 없습니다.</p>
        : groups.map(([date, items]) => <DayGroup key={date}>
          <h3>{dayLabel(date)}</h3>
          <ul>{items.map((event) => <li key={event.id}>
            <time>{event.startTime}{event.endTime ? ` ~ ${event.endTime}` : ''}</time>
            <span className="dot" style={{ background: event.category?.color ?? 'var(--color-border-strong)' }} aria-hidden="true" />
            <span className="title">{event.title}</span>
            {event.category && <span className="subtle">{event.category.name}</span>}
            <span className="badge">{statusLabel[event.status] ?? event.status}</span>
          </li>)}</ul>
        </DayGroup>))}
    </section>

    <section className="card">
      <h2 style={{ fontSize: '1.1rem', marginBottom: 'var(--space-4)' }}>{month.year}년 {month.month}월 공개 기록</h2>
      {events.isSuccess && <PublicRecordList events={events.data.data} />}
      {events.isPending && <p className="notice" role="status">기록을 불러오는 중...</p>}
      {events.isError && <p className="notice">일정을 불러오지 못해 기록도 볼 수 없습니다.</p>}
    </section>
  </Wrap>;
}
