import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import Page from '../components/Page';
import { authAPIService } from '../services/authApi';
import { useAuth } from '../contexts/AuthContext';
import { messageOf } from '../utils/errorMessage';
import type { AppUser, UserType } from '../types/auth';

type Change =
  | { kind: 'role'; user: AppUser; role: UserType }
  | { kind: 'active'; user: AppUser; isActive: boolean };

// 사용자 관리(관리자 전용). 서버 목록에는 비활성 계정도 포함됩니다.
// 역할 변경과 활성 토글 모두 서버가 마지막 관리자 보호(409)와 권한(403)을 검사하고, 그 메시지를 그대로 보여줍니다.
export default function AdminUsersPage() {
  const client = useQueryClient();
  const { user: me, checkAuthStatus } = useAuth();
  const [errorText, setErrorText] = useState('');
  const users = useQuery({ queryKey: ['users'], queryFn: authAPIService.getAllUsers });
  const change = useMutation({
    mutationFn: (input: Change) => input.kind === 'role'
      ? authAPIService.changeUserType(input.user.id, input.role)
      : authAPIService.setUserActive(input.user.id, input.isActive),
    onMutate: () => setErrorText(''),
    onSuccess: async (_result, input) => {
      toast.success(input.kind === 'role' ? '사용자 역할을 변경했습니다.' : '계정 상태를 변경했습니다.');
      await client.invalidateQueries({ queryKey: ['users'] });
      // 본인 권한을 바꾼 경우 메뉴·보호 화면도 서버의 최신 역할로 바뀝니다.
      if (input.user.id === me?.id) await checkAuthStatus();
    },
    onError: (error) => {
      const text = messageOf(error);
      setErrorText(text);
      toast.error(text);
    },
  });
  const list = users.data?.data.users ?? [];
  const inactiveCount = list.filter((user) => !user.isActive).length;
  return <Page title="사용자 관리" subtitle="역할과 계정 활성 상태를 관리합니다. 마지막 관리자는 해제·비활성화할 수 없습니다(서버가 409로 거절).">
    <section className="card" style={{ overflowX: 'auto' }}>
      {errorText && <p role="alert" style={{ marginBottom: 'var(--space-4)' }}>변경 실패: {errorText}</p>}
      {users.isPending && <p className="notice" role="status">사용자 목록 조회 중...</p>}
      {users.isError && <p className="notice" role="alert">
        {messageOf(users.error)} <button type="button" className="btn" onClick={() => void users.refetch()}>다시 조회</button>
      </p>}
      {users.isSuccess && (list.length === 0
        ? <p className="notice">사용자가 없습니다.</p>
        : <>
          <p className="subtle" style={{ marginBottom: 'var(--space-3)' }}>
            전체 {list.length}명 · 비활성 {inactiveCount}명
          </p>
          <table>
            <thead><tr><th>사용자·UUID</th><th>이메일</th><th>로그인 방식</th><th>상태</th><th>역할</th><th>변경</th></tr></thead>
            {/* 첫 data는 React Query의 결과, 두 번째 data는 서버 응답 본문의 필드입니다. */}
            <tbody>{list.map((user) => {
              const nextRole: UserType = user.userType === 'admin' ? 'user' : 'admin';
              return <tr key={user.id} style={user.isActive ? undefined : { opacity: 0.65 }}>
                <td>{user.name}{user.id === me?.id && <> <span className="badge">나</span></>}<br /><small className="subtle">{user.id}</small></td>
                <td>{user.email || '미제공'}</td>
                <td>{user.provider}</td>
                <td><span className="badge" style={user.isActive ? undefined : { color: 'var(--color-danger)', background: 'var(--color-danger-bg)' }}>
                  {user.isActive ? '활성' : '비활성'}
                </span></td>
                <td>{user.userType === 'admin' ? '관리자' : '일반'}</td>
                <td style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                  <button type="button" className="btn" disabled={change.isPending || !user.isActive} title={user.isActive ? undefined : '비활성 계정은 먼저 활성화하세요.'} onClick={() => {
                    if (window.confirm(`${user.name} (${user.id})의 역할을 ${nextRole}(으)로 변경할까요?`)) {
                      change.mutate({ kind: 'role', user, role: nextRole });
                    }
                  }}>{user.userType === 'admin' ? '일반 사용자로' : '관리자로'}</button>
                  <button type="button" className="btn" disabled={change.isPending} onClick={() => {
                    const action = user.isActive ? '비활성화' : '활성화';
                    if (window.confirm(`${user.name} (${user.id}) 계정을 ${action}할까요?`)) {
                      change.mutate({ kind: 'active', user, isActive: !user.isActive });
                    }
                  }}>{user.isActive ? '비활성화' : '활성화'}</button>
                </td>
              </tr>;
            })}</tbody>
          </table>
        </>)}
    </section>
  </Page>;
}
