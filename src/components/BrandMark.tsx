import styled from '@emotion/styled';
import { Link } from 'react-router-dom';

// 로고 마크(남색 둥근 사각형 안 "TL") + 서비스 이름 + 부제
const Wrap = styled(Link)`
  display: flex;
  align-items: center;
  gap: var(--space-3);
`;
const Mark = styled.span`
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font-weight: 800;
  font-size: 0.95rem;
  letter-spacing: 0.02em;
`;
const Name = styled.span`
  display: grid;
  line-height: 1.25;
  strong {
    font-size: 1.05rem;
  }
  small {
    color: var(--color-text-muted);
    font-size: 0.78rem;
  }
`;

export default function BrandMark({ to = '/', showSubtitle = true }: { to?: string; showSubtitle?: boolean }) {
  return <Wrap to={to} aria-label="TRPG Log 처음 화면">
    <Mark aria-hidden="true">TL</Mark>
    <Name>
      <strong>TRPG Log</strong>
      {showSubtitle && <small>플레이를 하나의 흐름으로</small>}
    </Name>
  </Wrap>;
}
