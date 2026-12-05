import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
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
export default function DashboardPage() {
  const { user } = useAuth();
  const today = localDateString(new Date());
  const month = monthRange(yearMonthOf(new Date()));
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
    <div className="grid-3">
      <StatCard label="이번 달 플레이" value={show(monthEvents, () => countMonthPlays(monthEvents.data?.data ?? []))}
        hint={monthEvents.isError ? '일정을 불러오지 못했습니다.' : <>이번 달 완료한 일정 · <Link to="/calendar">달력 보기</Link></>} />
      <StatCard label="조율 중" value={show(polls, () => countOpenPolls(polls.data?.data ?? []))}
        hint={polls.isError ? '조율을 불러오지 못했습니다.' : <>응답을 받는 중인 조율 · <Link to="/polls">조율 보기</Link></>} />
      <StatCard label="작성할 기록"
        value={show(toWriteQuery, () => countRecordsToWrite(recentDone.data?.data ?? [], records.data?.data ?? []))}
        hint={toWriteQuery.isError ? '일정이나 기록을 불러오지 못했습니다.' : <>최근 92일 완료 일정 중 기록이 없는 수 · <Link to="/records">기록 쓰기</Link></>} />
    </div>
    <section className="card notice">
      <p>{user?.name ?? '사용자'}님, 환영합니다. 이번 달 일정 달력은 다음 단계에서 이 자리에 표시됩니다.</p>
    </section>
  </Page>;
}
