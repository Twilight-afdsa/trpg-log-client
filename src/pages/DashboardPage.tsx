import styled from '@emotion/styled';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import MonthCalendar from '../components/MonthCalendar';
import Page from '../components/Page';
import StatCard from '../components/StatCard';
import { useAuth } from '../contexts/AuthContext';
import { eventAPI, pollAPI, recordAPI } from '../services/api';
import { localDateString } from '../utils/calendar';
import { countMonthPlays, countOpenPolls, countRecordsToWrite, recentRange } from '../utils/dashboard';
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
    <section className="card" aria-label="이번 달 일정">
      <MonthCalendar month={thisMonth} linkEvents compact maxChips={2} emptyText="이번 달 일정이 없습니다."
        toolbarExtra={<Link to="/calendar">내 달력에서 보기 →</Link>} />
    </section>
  </Page>;
}
