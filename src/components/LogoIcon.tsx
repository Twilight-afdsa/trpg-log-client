import { LOGO_HEXAGON, LOGO_NAVY, LOGO_NIB, LOGO_NIB_HOLE, LOGO_NIB_SLIT, LOGO_VIEWBOX } from '../utils/logo';

// 로고 아이콘(남색 육각형 주사위 외곽선 + 펜촉). 사이드바·상단바 BrandMark와 public/favicon.svg가 같은 모양입니다.
// 장식용이라 aria-hidden이고, 서비스 이름은 옆의 "TRPG Log" 글자가 전달합니다.
export default function LogoIcon({ size = 40 }: { size?: number }) {
  return <svg width={size} height={size} viewBox={LOGO_VIEWBOX} aria-hidden="true" focusable="false" style={{ flex: 'none', display: 'block' }}>
    <path d={LOGO_HEXAGON} fill="#fff" stroke={LOGO_NAVY} strokeWidth="2.6" strokeLinejoin="round" />
    <path d={LOGO_NIB} fill={LOGO_NAVY} stroke={LOGO_NAVY} strokeWidth="0.8" strokeLinejoin="round" />
    <path d={LOGO_NIB_SLIT} stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx={LOGO_NIB_HOLE.cx} cy={LOGO_NIB_HOLE.cy} r={LOGO_NIB_HOLE.r} fill="#fff" />
  </svg>;
}
