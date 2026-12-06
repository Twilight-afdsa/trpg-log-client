import { useEffect, useState, type ReactNode } from 'react';
import styled from '@emotion/styled';
import { countUpAt, COUNT_UP_MS, prefersReducedMotion } from '../utils/motion';

// 숫자 요약 카드: 라벨(작게) → 숫자(크게, 1px 금색 밑줄) → 보조 문구
// 숫자 값이면 0에서 그 값까지 올라가는 효과를 줍니다("…"·"!" 같은 글자는 그대로). 움직임 줄이기 설정이면 바로 보여 줍니다.
const Card = styled.section`
  display: grid;
  gap: var(--space-2);
  padding: var(--space-5);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  transition: transform var(--duration-base) var(--ease-out), box-shadow var(--duration-base) var(--ease-out);
  &:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-hover);
  }
  h3 {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    font-weight: 600;
    letter-spacing: 0;
  }
  strong {
    justify-self: start;
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-heading);
    line-height: 1.1;
    letter-spacing: var(--letter-spacing-heading);
    font-variant-numeric: tabular-nums;
    /* 숫자 밑줄: 1px 금색 선(금색 면적 최소화) */
    padding-bottom: 2px;
    border-bottom: 1px solid var(--color-accent);
  }
  p {
    color: var(--color-text-subtle);
    font-size: var(--font-size-sm);
  }
`;

function useCountUp(target: number): number {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const value = countUpAt(target, now - start, COUNT_UP_MS);
      setShown(value);
      if (value !== target) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

function CountUp({ value }: { value: number }) {
  return <>{useCountUp(value)}</>;
}

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}
export default function StatCard({ label, value, hint }: StatCardProps) {
  return <Card>
    <h3>{label}</h3>
    <strong>{typeof value === 'number' ? <CountUp value={value} /> : value}</strong>
    {hint && <p>{hint}</p>}
  </Card>;
}
