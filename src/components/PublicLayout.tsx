import styled from '@emotion/styled';
import { Outlet } from 'react-router-dom';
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
  font-size: 0.8rem;
  text-align: center;
`;

export default function PublicLayout() {
  return <>
    <Header />
    <Main><Outlet /></Main>
    <Footer>© 2026 TRPG Log · 세션 일정과 플레이 기록을 하나의 흐름으로</Footer>
  </>;
}
