import styled from '@emotion/styled';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';

// 사이드바 없는 레이아웃: 상단바 + 가운데 본문 + 하단 문구
const Main = styled.main`
  width: min(1080px, 100%);
  margin: 0 auto;
  padding: var(--space-6) var(--space-4);
`;
const Footer = styled.footer`
  padding: var(--space-5) var(--space-4);
  color: var(--color-text-subtle);
  font-size: var(--font-size-xs);
  text-align: center;
`;

export default function PublicLayout() {
  // 주소가 바뀌면 key로 본문을 새로 그려 진입 효과(.page-enter)를 다시 재생합니다.
  const { pathname } = useLocation();
  return <>
    <Header />
    <Main key={pathname} className="page-enter"><Outlet /></Main>
    <Footer>© 2026 TRPG Log · 세션 일정과 플레이 기록을 하나의 흐름으로</Footer>
  </>;
}
