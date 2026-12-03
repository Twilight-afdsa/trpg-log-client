import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import ProtectedRoute from './ProtectedRoute';

export default function AdminRoute({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  return <ProtectedRoute>{isAdmin() ? children :
    <section className="card notice" style={{ margin: 'var(--space-6)' }}><h2>관리자 권한이 필요합니다.</h2><p><Link className="btn" to="/dashboard">대시보드로 돌아가기</Link></p></section>
  }</ProtectedRoute>;
}
