import styled from '@emotion/styled';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import BrandMark from './BrandMark';

// 비로그인 화면(소개·로그인·가입·공유 링크·공개 프로필)의 간단한 상단바입니다.
const Bar = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-6);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  nav {
    display: flex;
    gap: var(--space-2);
  }
  @media (max-width: 700px) {
    padding: var(--space-3) var(--space-4);
  }
`;

export default function Header() {
  const { isAuthenticated } = useAuth();
  return <Bar>
    <BrandMark />
    <nav aria-label="계정">
      {isAuthenticated
        ? <Link className="btn-primary" to="/dashboard">대시보드</Link>
        : <>
          <Link className="btn" to="/login">로그인</Link>
          <Link className="btn-primary" to="/signup">회원가입</Link>
        </>}
    </nav>
  </Bar>;
}
