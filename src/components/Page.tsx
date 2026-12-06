import styled from '@emotion/styled';
import type { ReactNode } from 'react';

// 본문 위 제목줄(제목·부제·오른쪽 동작 버튼)과 본문 영역입니다.
const Header = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-5) var(--space-6);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  p {
    margin-top: var(--space-1);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
  @media (max-width: 700px) {
    flex-direction: column;
    align-items: flex-start;
    padding: var(--space-4);
  }
`;
const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
`;
const Body = styled.div`
  display: grid;
  gap: var(--space-5);
  padding: var(--space-6);
  @media (max-width: 700px) {
    padding: var(--space-4);
  }
`;

interface PageProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}
export default function Page({ title, subtitle, actions, children }: PageProps) {
  return <>
    <Header>
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <Actions>{actions}</Actions>}
    </Header>
    {/* 페이지 진입 시 위로 살짝 떠오르며 나타납니다(App.css .page-enter). 화면을 옮기면 Page가 새로 그려져 다시 재생됩니다. */}
    <Body className="page-enter">{children}</Body>
  </>;
}
