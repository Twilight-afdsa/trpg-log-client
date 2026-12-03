import styled from '@emotion/styled';
import Page from '../components/Page';
import ProfileForm from '../components/ProfileForm';
import { useAuth } from '../contexts/AuthContext';

// 내 프로필: 계정 정보 + 프로필 수정·비밀번호 변경·계정 비활성화(ProfileForm)
const Info = styled.dl`
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--space-2) var(--space-5);
  dt {
    color: var(--color-text-muted);
  }
  dd {
    overflow-wrap: anywhere;
  }
`;
const FormCard = styled.div`
  section > * + * {
    margin-top: var(--space-4);
  }
  section > h3:not(:first-of-type) {
    margin-top: var(--space-6);
    padding-top: var(--space-5);
    border-top: 1px solid var(--color-border);
  }
  form {
    max-width: 480px;
  }
  form button {
    justify-self: start;
  }
`;

export default function ProfilePage() {
  const { user, isAdmin } = useAuth();
  if (!user) return <p className="notice" role="status">프로필 확인 중...</p>;
  return <Page title="내 프로필" subtitle="이름과 이미지, 로그인 정보를 관리하세요.">
    <section className="card">
      <Info>
        <dt>이름</dt><dd>{user.name || '사용자'}</dd>
        <dt>이메일</dt><dd>{user.email || '미제공'}</dd>
        <dt>로그인 방식</dt><dd>{user.provider}</dd>
        <dt>역할</dt><dd>{isAdmin() ? '관리자' : '일반 사용자'}</dd>
        <dt>가입일</dt><dd>{new Date(user.createdAt).toLocaleDateString('ko-KR')}</dd>
      </Info>
    </section>
    <FormCard className="card">
      <ProfileForm key={user.id} />
    </FormCard>
  </Page>;
}
