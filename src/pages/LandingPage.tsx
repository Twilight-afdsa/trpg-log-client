import type { CSSProperties } from 'react';
import styled from '@emotion/styled';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LANDING_DECOR, LANDING_PREVIEW, previewGrid } from '../utils/landing';
import { LOGO_FACETS, LOGO_HEXAGON } from '../utils/logo';

// 소개 화면(/). 로그인하지 않아도 볼 수 있습니다.
// 히어로(흰색→연한 청회색 그라데이션, 떠다니는 주사위 장식) + 서비스 미리보기(고정 예시, API 호출 없음) + 기능 3가지.
// 하단 한 줄 문구는 PublicLayout의 푸터를 씁니다. 로그인한 사용자에게는 버튼 자리에 "대시보드로 이동"을 보여 줍니다(기존 동작).
const MOBILE = '@media (max-width: 860px)';

const Hero = styled.section`
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  align-items: center;
  gap: var(--space-7);
  padding: var(--space-7) var(--space-6);
  margin-bottom: var(--space-7);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--gradient-hero);
  .copy {
    display: grid;
    gap: var(--space-4);
    justify-items: start;
  }
  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    font-weight: 600;
  }
  .eyebrow::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--color-accent);
  }
  h1 {
    font-size: var(--font-size-display);
    line-height: 1.2;
  }
  /* 핵심 단어 금색 밑줄 3px(글자색은 남색 그대로) */
  h1 mark {
    background: linear-gradient(var(--color-accent), var(--color-accent)) left 92% / 100% 3px no-repeat;
    color: inherit;
    padding: 0 2px;
  }
  .lead {
    max-width: 520px;
    color: var(--color-text-muted);
    font-size: var(--font-size-lg);
    word-break: keep-all;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
  .buttons a {
    min-height: 48px;
    padding: 0 var(--space-6);
    font-size: var(--font-size-md);
  }
  ${MOBILE} {
    grid-template-columns: 1fr;
    gap: var(--space-6);
    padding: var(--space-6) var(--space-4);
  }
`;

// 떠다니는 주사위 장식(연한 남색·금색 윤곽선). 글자 뒤에 깔리고 클릭되지 않습니다.
const Dice = styled.svg`
  position: absolute;
  z-index: -1;
  pointer-events: none;
  animation: float-y var(--float-duration, 9s) ease-in-out infinite;
  animation-delay: var(--float-delay, 0s);
  ${MOBILE} {
    opacity: 0.6;
  }
`;

const Preview = styled.figure`
  margin: 0;
  display: grid;
  gap: var(--space-4);
  box-shadow: var(--shadow-hover);
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .head strong {
    font-size: var(--font-size-md);
  }
  .example {
    padding: 2px var(--space-2);
    border: 1px dashed var(--color-border-strong);
    border-radius: var(--radius-pill);
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
    text-align: center;
    font-size: var(--font-size-sm);
  }
  .weekday {
    color: var(--color-text-subtle);
    font-size: var(--font-size-xs);
    padding-bottom: 2px;
  }
  .cell {
    display: grid;
    place-items: center;
    aspect-ratio: 1.3;
    border-radius: var(--radius-sm);
    color: var(--color-text-muted);
  }
  .cell.out {
    visibility: hidden;
  }
  .cell.idle {
    color: var(--color-text-subtle);
  }
  .cell.period {
    background: var(--color-surface-muted);
    border: 1px solid var(--color-border);
    color: var(--color-text);
  }
  .cell.maybe {
    border: 1px dashed var(--color-common);
    color: var(--color-on-common);
    font-weight: 600;
  }
  .cell.common {
    background: var(--color-common-soft);
    border: 2px solid var(--color-common);
    color: var(--color-on-common);
    font-weight: 800;
    animation: pop-in var(--duration-base) var(--ease-out) both;
    animation-delay: 0.3s;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
  }
  .legend span {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  .legend i {
    width: 10px;
    height: 10px;
    border-radius: 3px;
    border: 1px solid transparent;
  }
  ul {
    display: grid;
    gap: var(--space-2);
    list-style: none;
    margin: 0;
    padding: var(--space-3) 0 0;
    border-top: 1px solid var(--color-border);
  }
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-3);
    font-size: var(--font-size-sm);
  }
  li .when {
    display: grid;
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    line-height: 1.4;
  }
  li .title {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  li .badge.done {
    background: var(--color-primary);
    color: var(--color-on-primary);
  }
  figcaption {
    color: var(--color-text-subtle);
    font-size: var(--font-size-xs);
  }
`;

const Features = styled.section`
  display: grid;
  gap: var(--space-4);
  article {
    display: grid;
    align-content: start;
    gap: var(--space-2);
  }
  .label {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    font-weight: 700;
    letter-spacing: 0.04em;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }
  p {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
`;

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const features = [
  {
    label: '내 달력', color: 'var(--color-primary)',
    title: '달력에서 한 번에 일정 등록',
    text: '달력 칸을 눌러 여러 날짜를 고르면 한 번에 등록됩니다. 매주·격주 반복 일정도 만들 수 있습니다.',
  },
  {
    label: '일정 조율', color: 'var(--color-accent)',
    title: '기간만 정하면 공통 가능일 계산',
    text: '조율 기간을 정해 링크를 보내면, 가입하지 않은 멤버도 안 되는 날만 눌러 응답합니다. 모두 가능한 날이 바로 보입니다.',
  },
  {
    label: '플레이 기록', color: 'var(--color-text-subtle)',
    title: '스포일러 걱정 없는 플레이 기록',
    text: '세션·일정에 기록을 남기고 글마다 공개·비밀번호 보호·비공개를 고릅니다. 비밀번호를 아는 사람만 보호 기록을 열 수 있습니다.',
  },
];

function FloatingDice() {
  return <>
    {LANDING_DECOR.map((dice, index) => <Dice key={index} viewBox="0 0 32 32" width={dice.size} height={dice.size} aria-hidden="true"
      style={{
        top: dice.top, left: dice.left,
        '--float-duration': `${dice.duration}s`, '--float-delay': `${dice.delay}s`, '--float-rotate': `${dice.rotate}deg`,
      } as CSSProperties}>
      <g fill="none" stroke={dice.tone === 'gold' ? 'var(--color-accent)' : 'var(--color-primary)'}
        strokeOpacity={dice.tone === 'gold' ? 0.7 : 0.14} strokeWidth="1.2" strokeLinejoin="round">
        <path d={LOGO_HEXAGON} />
        <path d={LOGO_FACETS} strokeWidth="0.8" />
      </g>
    </Dice>)}
  </>;
}

function ServicePreview() {
  const grid = previewGrid();
  return <Preview className="card" aria-label="서비스 화면 예시">
    <div className="head">
      <strong>12월 일정 조율</strong>
      <span className="example">예시</span>
    </div>
    <div className="grid" aria-hidden="true">
      {WEEKDAYS.map((day) => <span key={day} className="weekday">{day}</span>)}
      {grid.flat().map((cell) => <span key={cell.date} className={`cell ${cell.kind}`}>{cell.day}</span>)}
    </div>
    <div className="legend">
      <span><i style={{ background: 'var(--color-common-soft)', border: '2px solid var(--color-common)' }} />공통 가능일</span>
      <span><i style={{ border: '1px dashed var(--color-common)' }} />미정 포함</span>
      <span><i style={{ background: 'var(--color-surface-muted)', borderColor: 'var(--color-border)' }} />조율 기간</span>
    </div>
    <ul aria-label="예시 일정">
      {LANDING_PREVIEW.events.map((event) => <li key={event.title}>
        <span className="when"><span>{event.date}</span><span>{event.time}</span></span>
        <span className="title">{event.title}</span>
        <span className={event.status === '확정' ? 'badge done' : 'badge'}>{event.status}</span>
      </li>)}
    </ul>
    <figcaption>실제 데이터가 아닌 예시 화면입니다.</figcaption>
  </Preview>;
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  return <>
    <Hero>
      <FloatingDice />
      <div className="copy">
        <span className="eyebrow">TRPG 일정·조율·기록</span>
        <h1>플레이 날짜는 <mark>쉽게</mark> 정하고,<br />이야기는 <mark>오래</mark> 남기세요.</h1>
        <p className="lead">일정 조율부터 달력, 플레이 기록까지 한곳에서 이어서 관리합니다.</p>
        <div className="buttons">
          {isAuthenticated
            ? <Link className="btn-primary" to="/dashboard">대시보드로 이동</Link>
            : <Link className="btn-primary" to="/signup">시작하기</Link>}
        </div>
      </div>
      <ServicePreview />
    </Hero>

    <Features aria-labelledby="landing-features">
      <h2 id="landing-features">이렇게 쓸 수 있어요</h2>
      <div className="grid-3">
        {features.map((item) => <article key={item.label} className="card">
          <span className="label"><span className="dot" style={{ background: item.color }} aria-hidden="true" />{item.label}</span>
          <h3>{item.title}</h3>
          <p>{item.text}</p>
        </article>)}
      </div>
    </Features>
  </>;
}
