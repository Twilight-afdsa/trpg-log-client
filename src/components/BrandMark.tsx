import styled from '@emotion/styled';
import { Link } from 'react-router-dom';
import LogoIcon from './LogoIcon';

// 로고 아이콘(LogoIcon: 주사위 육각형 + 날짜 체크) + 서비스 이름 + 부제
const Wrap = styled(Link)`
  display: flex;
  align-items: center;
  gap: var(--space-3);
`;
const Name = styled.span`
  display: grid;
  line-height: 1.25;
  strong {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-heading);
    letter-spacing: var(--letter-spacing-heading);
  }
  small {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
  }
`;

export default function BrandMark({ to = '/', showSubtitle = true }: { to?: string; showSubtitle?: boolean }) {
  return <Wrap to={to} aria-label="TRPG Log 처음 화면">
    <LogoIcon size={40} />
    <Name>
      <strong>TRPG Log</strong>
      {showSubtitle && <small>플레이를 하나의 흐름으로</small>}
    </Name>
  </Wrap>;
}
