import styled from '@emotion/styled';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import Page from '../components/Page';
import { pollAPI, sessionAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { POLL_STATUS_LABEL } from '../utils/polls';

// 내 조율 목록(/polls). 주최자 본인 것만 서버가 돌려줍니다(최신순).
const List = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  li + li {
    border-top: 1px solid var(--color-border);
  }
  a {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-4) var(--space-2);
    color: inherit;
    text-decoration: none;
  }
  a:hover {
    background: var(--color-surface-muted);
  }
  .title {
    flex: 1;
    min-width: 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .badge.open {
    background: var(--color-primary);
    color: var(--color-on-primary);
  }
`;

export default function PollsPage() {
  const polls = useQuery({ queryKey: ['polls'], queryFn: pollAPI.list });
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => sessionAPI.list() });
  const sessionTitle = (id: number | null) => (id === null ? null : sessions.data?.data.find((item) => item.id === id)?.title);
  const list = polls.data?.data ?? [];
  return <Page
    title="일정 조율"
    subtitle="후보 날짜와 참여자를 정해 링크로 공유하고, 모두 가능한 날을 찾아 확정하세요."
    actions={<Link className="btn-primary" to="/polls/new">+ 새 조율 만들기</Link>}
  >
    <section className="card">
      {polls.isPending && <p className="notice" role="status">조율 목록을 불러오는 중...</p>}
      {polls.isError && <p className="notice" role="alert">
        {messageOf(polls.error)} <button type="button" className="btn" onClick={() => void polls.refetch()}>다시 조회</button>
      </p>}
      {polls.isSuccess && (list.length === 0
        ? <div className="notice">
          <p>아직 만든 조율이 없습니다.</p>
          <p style={{ marginTop: 'var(--space-3)' }}><Link className="btn-primary" to="/polls/new">첫 조율 만들기</Link></p>
        </div>
        : <List>{list.map((poll) => <li key={poll.id}>
          <Link to={`/polls/${poll.id}`}>
            <span className={`badge ${poll.status}`}>{POLL_STATUS_LABEL[poll.status]}</span>
            <span className="title">{poll.title}</span>
            {sessionTitle(poll.sessionId) && <span className="subtle">{sessionTitle(poll.sessionId)}</span>}
            <span className="subtle">{new Date(poll.createdAt).toLocaleDateString('ko-KR')}</span>
          </Link>
        </li>)}</List>)}
    </section>
  </Page>;
}
