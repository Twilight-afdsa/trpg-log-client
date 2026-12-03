import styled from '@emotion/styled';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

// 소개 화면(/). 로그인하지 않아도 볼 수 있습니다.
const Hero = styled.section`
  display: grid;
  gap: var(--space-4);
  padding: var(--space-7) 0 var(--space-6);
  h1 {
    font-size: clamp(1.8rem, 4vw, 2.6rem);
  }
  p {
    max-width: 560px;
    color: var(--color-text-muted);
    font-size: 1.05rem;
  }
  div {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
`;
const Feature = styled.article`
  display: grid;
  gap: var(--space-2);
  p {
    color: var(--color-text-muted);
    font-size: 0.9rem;
  }
`;

const features = [
  { badge: '내 달력', title: '세션 일정을 한 달 단위로', text: '여러 날짜를 한 번에 고르고, 매주·격주 반복 일정도 등록합니다.' },
  { badge: '일정 조율', title: '모두가 되는 날을 빠르게', text: '링크만 공유하면 가입하지 않은 멤버도 날짜별 가능 여부를 남길 수 있습니다.' },
  { badge: '플레이 기록', title: '세션이 끝나도 남는 이야기', text: '타래 형식으로 기록하고, 글마다 공개·보호·비공개를 고릅니다.' },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  return <>
    <Hero>
      <span className="badge">TRPG 세션 관리</span>
      <h1>세션 일정과 플레이 기록을<br />하나의 흐름으로</h1>
      <p>스프레드시트에 하나하나 체크하던 일정 조율을 대신하고, 확정된 일정과 플레이 기록을 이어서 관리합니다.</p>
      <div>
        {isAuthenticated
          ? <Link className="btn-primary" to="/dashboard">대시보드로 이동</Link>
          : <>
            <Link className="btn-primary" to="/signup">시작하기</Link>
            <Link className="btn" to="/login">로그인</Link>
          </>}
      </div>
    </Hero>
    <section className="grid-3" aria-label="주요 기능">
      {features.map((item) => <Feature key={item.badge} className="card">
        <span className="badge">{item.badge}</span>
        <h2>{item.title}</h2>
        <p>{item.text}</p>
      </Feature>)}
    </section>
  </>;
}
