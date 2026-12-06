import styled from '@emotion/styled';

// 로그인·가입 화면의 카드입니다. 폼 제출 버튼은 남색, 보조 버튼(비밀번호 보기 등)은 흰 버튼입니다.
const AccountPanel = styled.section`
  max-width: 440px;
  margin: var(--space-5) auto;
  padding: var(--space-6);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  h2 {
    font-size: 1.4rem;
  }
  h3 {
    margin: var(--space-5) 0 var(--space-3);
    font-size: 0.95rem;
    color: var(--color-text-muted);
  }
  p {
    margin: var(--space-2) 0;
  }
  form {
    margin: var(--space-5) 0 var(--space-4);
  }
  a {
    font-weight: 600;
    text-decoration: underline;
  }
  button {
    min-height: 42px;
    padding: 0 var(--space-4);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    color: var(--color-text);
    font-weight: 600;
    cursor: pointer;
  }
  form button[type='button'] {
    justify-self: start;
    min-height: 32px;
    border: none;
    padding: 0;
    background: none;
    color: var(--color-text-muted);
    font-size: 0.85rem;
    font-weight: 500;
    text-decoration: underline;
  }
  form button:not([type='button']) {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: var(--color-on-primary);
  }
  /* 소셜 로그인 버튼은 공급자 색(인라인 배경)을 쓰고 글자는 흰색입니다. */
  section[aria-label='소셜 로그인'] button {
    width: 100%;
    border: none;
    color: var(--color-on-primary);
  }
  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  [role='alert'] {
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-sm);
    background: var(--color-danger-bg);
    color: var(--color-danger);
    font-size: 0.875rem;
  }
  [role='status'] {
    color: var(--color-success);
  }
`;
export default AccountPanel;
