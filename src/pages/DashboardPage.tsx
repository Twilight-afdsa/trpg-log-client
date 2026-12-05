import { Link } from 'react-router-dom';
import Page from '../components/Page';
import StatCard from '../components/StatCard';
import { useAuth } from '../contexts/AuthContext';

// 대시보드(임시 내용). 숫자 요약과 달력은 일정·조율·기록 API를 연결하는 단계에서 채웁니다.
export default function DashboardPage() {
  const { user } = useAuth();
  return <Page
    title="대시보드"
    subtitle="예정된 플레이와 조율 중인 일정을 한눈에 확인하세요."
    actions={<>
      <Link className="btn" to="/polls/new">새 조율</Link>
      <Link className="btn-primary" to="/calendar?panel=create">+ 일정 등록</Link>
    </>}
  >
    <div className="grid-3">
      <StatCard label="이번 달 플레이" value="—" hint="예정 · 완료 수는 일정 연결 후 표시" />
      <StatCard label="조율 중" value="—" hint="응답 현황은 조율 연결 후 표시" />
      <StatCard label="작성할 기록" value="—" hint="지난 플레이 기록 남기기" />
    </div>
    <section className="card notice">
      <p>{user?.name ?? '사용자'}님, 환영합니다. 이번 달 일정 달력은 다음 단계에서 이 자리에 표시됩니다.</p>
    </section>
  </Page>;
}
