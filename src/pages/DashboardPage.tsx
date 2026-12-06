import styled from '@emotion/styled';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import MonthCalendar from '../components/MonthCalendar';
import Page from '../components/Page';
import StatCard from '../components/StatCard';
import { useAuth } from '../contexts/AuthContext';
import { categoryAPI, eventAPI, pollAPI, recordAPI } from '../services/api';
import { gridRange, localDateString, monthGrid } from '../utils/calendar';
import { countMonthPlays, countOpenPolls, countRecordsToWrite, recentRange, upcomingEvents } from '../utils/dashboard';
import { messageOf } from '../utils/errorMessage';
import { monthRange, yearMonthOf } from '../utils/month';

// 대시보드. 숫자 세 개는 서버 목록을 받아 utils/dashboard.ts에서 계산합니다(계산 근거는 그 파일 주석).
// - 이번 달 플레이: 이번 달 일정 중 완료(done) 수
// - 조율 중: 내 조율 중 open 수
// - 작성할 기록: 최근 92일(서버 조회 한도) 완료 일정 중 그 일정에 연결된 기록이 없는 수
// 아래 달력은 공용 MonthCalendar를 이번 달 고정(월 이동 없음)·날짜 선택 없이 씁니다. 칩을 누르면 일정 상세로 갑니다.
// 맨 위 환영 문구: 이름 + 오늘 날짜. 이름 아래 2px 금색 밑줄.
const Welcome = styled.section`
  display: grid;
  gap: var(--space-1);
  h2 {
    font-size: var(--font-size-xl);
  }
  h2 em {
    font-style: normal;
    background: linear-gradient(var(--color-accent), var(--color-accent)) left 95% / 100% 2px no-repeat;
  }
  p {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
`;
// 아래쪽: 이번 달 달력(왼쪽) + 다가오는 일정(오른쪽). 좁은 화면에서는 세로로 쌓입니다.
const Bottom = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: var(--space-4);
  align-items: start;
  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
`;
const Upcoming = styled.section`
  display: grid;
  gap: var(--space-3);
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
  }
  h2 {
    font-size: var(--font-size-lg);
  }
  ul {
    display: grid;
    list-style: none;
  }
  li + li {
    border-top: 1px solid var(--color-border);
  }
  a {
    display: grid;
    grid-template-columns: 52px minmax(0, 1fr);
    gap: var(--space-3);
    align-items: center;
    padding: var(--space-3) var(--space-1);
    border-radius: var(--radius-sm);
    transition: background var(--duration-fast);
  }
  a:hover {
    background: var(--color-surface-muted);
  }
  .date {
    display: grid;
    justify-items: center;
    padding: var(--space-1) 0;
    border-radius: var(--radius-sm);
    background: var(--color-primary-soft);
    line-height: 1.2;
  }
  .date strong {
    font-size: var(--font-size-lg);
  }
  .date small,
  .meta {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
  }
  .title {
    display: block;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .meta {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    flex-wrap: wrap;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
`;
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];
const dayParts = (date: string) => {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return { month: m, day: d, weekday: WEEKDAY[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] };
};

const todayLabel = (date: Date) => date.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });

export default function DashboardPage() {
  const { user } = useAuth();
  const today = localDateString(new Date());
  const thisMonth = yearMonthOf(new Date());
  const month = monthRange(thisMonth);
  const recent = recentRange(today);
  // 같은 키를 쓰는 달력·기록 화면과 캐시를 나눠 씁니다.
  const monthEvents = useQuery({
    queryKey: ['events', month.from, month.to],
    queryFn: () => eventAPI.list(month),
  });
  const polls = useQuery({ queryKey: ['polls'], queryFn: pollAPI.list });
  const recentDone = useQuery({
    queryKey: ['events', recent.from, recent.to, 'done'],
    queryFn: () => eventAPI.list({ ...recent, status: 'done' }),
  });
  const records = useQuery({ queryKey: ['records'], queryFn: () => recordAPI.list() });
  // 다가오는 일정: 아래 달력(MonthCalendar)과 같은 키·범위라 요청을 새로 보내지 않고 같은 캐시를 씁니다.
  const grid = gridRange(monthGrid(thisMonth));
  const calendarEvents = useQuery({
    queryKey: ['events', grid.from, grid.to],
    queryFn: () => eventAPI.list(grid),
  });
  const categories = useQuery({ queryKey: ['categories'], queryFn: categoryAPI.list });
  const categoryOf = (id: number | null) => categories.data?.data.find((category) => category.id === id);
  const upcoming = upcomingEvents(calendarEvents.data?.data ?? [], today);

  // 불러오는 중은 "…", 실패는 "!"로 표시하고 보조 문구로 안내합니다.
  const show = (query: { isPending: boolean; isError: boolean }, value: () => number) =>
    query.isPending ? '…' : query.isError ? '!' : value();
  const toWriteQuery = {
    isPending: recentDone.isPending || records.isPending,
    isError: recentDone.isError || records.isError,
  };
  return <Page
    title="대시보드"
    subtitle="예정된 플레이와 조율 중인 일정을 한눈에 확인하세요."
    actions={<>
      <Link className="btn" to="/polls/new">새 조율</Link>
      <Link className="btn-primary" to="/calendar?panel=create">+ 일정 등록</Link>
    </>}
  >
    <Welcome>
      <h2><em>{user?.name ?? '플레이어'}</em>님, 환영합니다.</h2>
      <p>오늘은 {todayLabel(new Date())}입니다. 이번 달 플레이와 조율 현황을 확인하세요.</p>
    </Welcome>
    <div className="grid-3">
      <StatCard label="이번 달 플레이" value={show(monthEvents, () => countMonthPlays(monthEvents.data?.data ?? []))}
        hint={monthEvents.isError ? '일정을 불러오지 못했습니다.' : <>이번 달 완료한 일정 · <Link to="/calendar">달력 보기</Link></>} />
      <StatCard label="조율 중" value={show(polls, () => countOpenPolls(polls.data?.data ?? []))}
        hint={polls.isError ? '조율을 불러오지 못했습니다.' : <>응답을 받는 중인 조율 · <Link to="/polls">조율 보기</Link></>} />
      <StatCard label="작성할 기록"
        value={show(toWriteQuery, () => countRecordsToWrite(recentDone.data?.data ?? [], records.data?.data ?? []))}
        hint={toWriteQuery.isError ? '일정이나 기록을 불러오지 못했습니다.' : <>최근 92일 완료 일정 중 기록이 없는 수 · <Link to="/records">기록 쓰기</Link></>} />
    </div>
    <Bottom>
      <section className="card" aria-label="이번 달 일정">
        <MonthCalendar month={thisMonth} linkEvents compact maxChips={2} emptyText="이번 달 일정이 없습니다."
          toolbarExtra={<Link to="/calendar">내 달력에서 보기 →</Link>} />
      </section>
      <Upcoming className="card" aria-labelledby="upcoming-title">
        <div className="head">
          <h2 id="upcoming-title">다가오는 일정</h2>
          <Link className="subtle" to="/calendar">달력 →</Link>
        </div>
        {calendarEvents.isPending && <p className="subtle" role="status">일정을 불러오는 중...</p>}
        {calendarEvents.isError && <p role="alert">{messageOf(calendarEvents.error)}</p>}
        {calendarEvents.isSuccess && (upcoming.length === 0
          ? <p className="subtle">이번 달 남은 일정이 없습니다. <Link to="/calendar?panel=create">일정 등록하기</Link></p>
          : <ul>{upcoming.map((event) => {
            const parts = dayParts(event.eventDate);
            const category = categoryOf(event.categoryId);
            return <li key={event.id}>
              <Link to={`/events/${event.id}`}>
                <span className="date" aria-label={`${parts.month}월 ${parts.day}일 ${parts.weekday}요일`}>
                  <small>{parts.month}월</small>
                  <strong>{parts.day}</strong>
                  <small>{parts.weekday}</small>
                </span>
                <span>
                  <span className="title">{event.title}</span>
                  <span className="meta">
                    {event.startTime}{event.endTime ? `–${event.endTime}` : ''}
                    {category && <> · <span className="dot" style={{ background: category.color }} aria-hidden="true" />{category.name}</>}
                  </span>
                </span>
              </Link>
            </li>;
          })}</ul>)}
      </Upcoming>
    </Bottom>
  </Page>;
}
