import { useState } from 'react';
import styled from '@emotion/styled';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FaBars, FaTimes } from 'react-icons/fa';
import { useAuth } from '../contexts/AuthContext';
import { messageOf } from '../utils/errorMessage';
import BrandMark from './BrandMark';

// 로그인 후 화면의 레이아웃: 왼쪽 사이드바 + 오른쪽 본문(Outlet)
// 700px 이하에서는 사이드바를 숨기고, 상단 메뉴 버튼으로 엽니다.
const MOBILE = '@media (max-width: 700px)';

const Shell = styled.div`
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  min-height: 100vh;
  ${MOBILE} {
    grid-template-columns: 1fr;
  }
`;
const Sidebar = styled.aside<{ isOpen: boolean }>`
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  height: 100vh;
  padding: var(--space-5) var(--space-4);
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
  overflow-y: auto;
  ${MOBILE} {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 20;
    width: min(var(--sidebar-width), 85vw);
    transform: translateX(${(p) => (p.isOpen ? '0' : '-100%')});
    transition: transform 0.2s ease;
    box-shadow: ${(p) => (p.isOpen ? 'var(--shadow-overlay)' : 'none')};
  }
`;
const Backdrop = styled.button`
  display: none;
  ${MOBILE} {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 10;
    border: none;
    background: var(--color-overlay);
  }
`;
const MenuLabel = styled.p`
  padding: 0 var(--space-3);
  color: var(--color-text-subtle);
  font-size: var(--font-size-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
`;
const Nav = styled.nav`
  display: grid;
  gap: var(--space-1);
`;
// 현재 메뉴: 연한 남색 배경 + 남색 굵은 글자 + 왼쪽 금색 막대. hover: 연회색 배경 + 오른쪽으로 살짝 이동.
const MenuLink = styled(NavLink)`
  position: relative;
  display: block;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-weight: 500;
  transition: background var(--duration-fast), color var(--duration-fast), transform var(--duration-fast) var(--ease-out);
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    width: 3px;
    height: 0;
    border-radius: var(--radius-pill);
    background: var(--color-accent);
    transform: translateY(-50%);
    transition: height var(--duration-base) var(--ease-out);
  }
  &:hover {
    background: var(--color-surface-muted);
    color: var(--color-text);
    transform: translateX(2px);
  }
  &.active {
    background: var(--color-primary-soft);
    color: var(--color-primary);
    font-weight: 700;
  }
  &.active::before {
    height: 60%;
  }
`;
const UserBox = styled.div`
  margin-top: auto; /* 사용자 정보를 사이드바 맨 아래에 붙입니다 */
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
  span {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--color-badge-bg);
    border: 1px solid var(--color-border);
    font-weight: 700;
  }
  div {
    display: grid;
    min-width: 0;
  }
  strong,
  small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  small {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
  }
  button {
    border: none;
    background: none;
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    cursor: pointer;
    text-decoration: underline;
  }
`;
const MobileBar = styled.div`
  display: none;
  ${MOBILE} {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-4);
    background: var(--color-surface);
    border-bottom: 1px solid var(--color-border);
  }
`;
const Main = styled.main`
  min-width: 0;
`;

const menus = [
  { to: '/dashboard', label: '대시보드' },
  { to: '/calendar', label: '내 달력' },
  { to: '/polls', label: '일정 조율' },
  { to: '/records', label: '플레이 기록' },
  { to: '/profile', label: '내 프로필' },
];

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const close = () => setOpen(false);
  const items = isAdmin() ? [...menus, { to: '/admin/users', label: '사용자 관리' }] : menus;

  return <Shell>
    {open && <Backdrop type="button" aria-label="메뉴 닫기" onClick={close} />}
    <Sidebar isOpen={open} id="app-sidebar" aria-label="사이드바">
      <BrandMark to="/dashboard" />
      <div>
        <MenuLabel>메뉴</MenuLabel>
        <Nav aria-label="주 메뉴">
          {items.map((item) => <MenuLink key={item.to} to={item.to} onClick={close}>{item.label}</MenuLink>)}
        </Nav>
      </div>
      {user && <UserBox>
        <span aria-hidden="true">{(user.name || '?').slice(0, 1)}</span>
        <div>
          <strong>{user.name}</strong>
          <small>{user.email || '이메일 없음'}</small>
        </div>
        <button type="button" onClick={() => {
          setMessage('');
          void logout()
            .then(() => navigate('/', { replace: true }))
            .catch((error: unknown) => setMessage(messageOf(error)));
        }}>로그아웃</button>
      </UserBox>}
      {message && <p role="alert">{message}</p>}
    </Sidebar>
    <Main>
      <MobileBar>
        <BrandMark to="/dashboard" showSubtitle={false} />
        <button type="button" className="btn" aria-expanded={open} aria-controls="app-sidebar"
          onClick={() => setOpen(!open)}>
          {open ? <FaTimes aria-hidden="true" /> : <FaBars aria-hidden="true" />} 메뉴
        </button>
      </MobileBar>
      <Outlet />
    </Main>
  </Shell>;
}
