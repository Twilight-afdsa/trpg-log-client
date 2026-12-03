import styled from '@emotion/styled';
import type { ReactNode } from 'react';

// 숫자 요약 카드: 라벨(작게) → 숫자(크게) → 보조 문구
const Card = styled.section`
  display: grid;
  gap: var(--space-2);
  padding: var(--space-5);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  h3 {
    color: var(--color-text-muted);
    font-size: 0.9rem;
    font-weight: 500;
  }
  strong {
    font-size: 2rem;
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: -0.02em;
  }
  p {
    color: var(--color-text-subtle);
    font-size: 0.85rem;
  }
`;

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}
export default function StatCard({ label, value, hint }: StatCardProps) {
  return <Card>
    <h3>{label}</h3>
    <strong>{value}</strong>
    {hint && <p>{hint}</p>}
  </Card>;
}
