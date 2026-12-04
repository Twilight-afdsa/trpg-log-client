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
  /* 체크박스는 글자와 한 줄에 놓습니다. */
  label.check {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-weight: 500;
  }
  label.check input {
    width: auto;
    min-height: 0;
  }
  small {
    margin-top: calc(var(--space-2) * -1);
  }
  .public-link {
    display: grid;
    gap: var(--space-2);
    max-width: 640px;
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface-muted);
  }
  .public-link div {
    display: flex;
    gap: var(--space-2);
  }
  .public-link small {
    margin-top: 0;
  }
`;

export default function ProfilePage() {
  const { user, isAdmin } = useAuth();
  if (!user) return <p className="notice" role="status">프로필 확인 중...</p>;
  return <Page title="내 프로필" subtitle="이름·이미지·주력 룰·플랫폼과 공개 여부, 로그인 정보를 관리하세요.">
    <section className="card">
      <Info>
        <dt>이름</dt><dd>{user.name || '사용자'}</dd>
        <dt>이메일</dt><dd>{user.email || '미제공'}</dd>
        <dt>로그인 방식</dt><dd>{user.provider}</dd>
        <dt>역할</dt><dd>{isAdmin() ? '관리자' : '일반 사용자'}</dd>
        <dt>프로필 공개</dt><dd>{user.isPublic ? '공개' : '비공개'}</dd>
        <dt>가입일</dt><dd>{new Date(user.createdAt).toLocaleDateString('ko-KR')}</dd>
      </Info>
    </section>
    <FormCard className="card">
      <ProfileForm key={user.id} />
    </FormCard>
  </Page>;
}
