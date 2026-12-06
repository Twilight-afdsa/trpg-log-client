import { useState, type ReactNode } from 'react';
import styled from '@emotion/styled';
import { addMonths, type YearMonth } from '../utils/month';
import { formatYearMonth, monthGrid } from '../utils/calendar';

// 조율 기간 달력(응답 입력·공통 가능일·확정 날짜 고르기 공용). 내 일정을 불러오지 않아 비로그인 공유 페이지에서도 씁니다.
// 기간 안 날짜만 활성이고, 월 이동은 기간이 걸친 달 안에서만 됩니다.
// 칸 모양(색·글자)은 부모가 cellOf로 정합니다. className: yes/no/maybe(응답), all/maybe-all(공통 가능일), selected
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const Wrap = styled.div`
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    margin-bottom: var(--space-3);
  }
  .bar h3 {
    font-size: 1.05rem;
  }
  .bar div {
    display: flex;
    gap: var(--space-2);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }
  .head {
    padding: var(--space-1) 0;
    text-align: center;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-text-muted);
  }
  .head.sun {
    color: var(--color-danger);
  }
  .cell {
    display: grid;
    align-content: space-between;
    gap: 2px;
    min-width: 0;
    min-height: 64px;
    padding: 6px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    color: var(--color-text);
    font: inherit;
    text-align: left;
    transition: transform var(--duration-fast), background var(--duration-fast), border-color var(--duration-fast);
  }
  button.cell {
    cursor: pointer;
  }
  /* 칸을 누를 때 살짝 눌리는 효과 */
  button.cell:active:not(:disabled) {
    transform: scale(0.95);
  }
  button.cell:disabled {
    cursor: default;
  }
  .cell.off {
    border-style: dashed;
    background: var(--color-surface-muted);
    color: var(--color-text-subtle);
  }
  .cell .day {
    font-size: var(--font-size-sm);
    font-weight: 700;
  }
  .cell .text {
    font-size: var(--font-size-xs);
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* 응답 */
  .cell.yes {
    border-color: var(--color-success);
    background: color-mix(in srgb, var(--color-success) 16%, var(--color-surface));
  }
  .cell.yes .text {
    color: var(--color-success);
  }
  .cell.no {
    border-color: var(--color-danger);
    background: color-mix(in srgb, var(--color-danger) 14%, var(--color-surface));
  }
  .cell.no .text {
    color: var(--color-danger);
  }
  .cell.maybe {
    border-color: var(--color-text-muted);
    background: repeating-linear-gradient(135deg, var(--color-surface-muted) 0 6px, var(--color-surface) 6px 12px);
  }
  .cell.maybe .text {
    color: var(--color-text-muted);
  }
  /* 공통 가능일(금색 선): all = 응답한 모두 가능(연한 금색 바탕 + 2px 금색 테두리), maybe-all = 미정 섞임(1px 점선) */
  .cell.all {
    border: 2px solid var(--color-common);
    background: var(--color-common-soft);
    color: var(--color-on-common);
  }
  .cell.maybe-all {
    border: 1px dashed var(--color-common);
  }
  .cell.maybe-all .text {
    color: var(--color-on-common);
  }
  .cell.selected {
    outline: 3px solid var(--color-primary);
    outline-offset: -1px;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-top: var(--space-3);
    font-size: 0.85rem;
    color: var(--color-text-muted);
  }
  .legend span {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  .legend i {
    display: inline-block;
    width: 14px;
    height: 14px;
    border: 1px solid var(--color-border-strong);
    border-radius: 3px;
  }
  @media (max-width: 700px) {
    .cell {
      min-height: 52px;
      padding: 4px;
    }
    .cell .text {
      font-size: 0.7rem;
    }
  }
`;

export interface PollCalendarCell { className: string; text: string; title?: string }

interface Props {
  dates: readonly { id: number; date: string }[]; // 날짜순
  cellOf: (dateId: number) => PollCalendarCell;
  onCellClick?: (dateId: number) => void;
  disabled?: boolean;
  legend?: ReactNode;
}

const ymOf = (date: string): YearMonth => {
  const [year, month] = date.split('-').map(Number) as [number, number];
  return { year, month };
};

export default function PollCalendar({ dates, cellOf, onCellClick, disabled = false, legend }: Props) {
  const first = dates[0]?.date;
  const last = dates.at(-1)?.date;
  const [month, setMonth] = useState<YearMonth>(() => (first ? ymOf(first) : { year: 2026, month: 1 }));
  if (!first || !last) return <p className="notice">후보 날짜가 없습니다.</p>;
  const idByDate = new Map(dates.map((item) => [item.date, item.id]));
  const firstKey = formatYearMonth(ymOf(first));
  const lastKey = formatYearMonth(ymOf(last));
  const key = formatYearMonth(month);
  return <Wrap>
    <div className="bar">
      <h3>{month.year}년 {month.month}월</h3>
      <div>
        <button type="button" className="btn" disabled={key <= firstKey} onClick={() => setMonth((value) => addMonths(value, -1))}>이전 달</button>
        <button type="button" className="btn" disabled={key >= lastKey} onClick={() => setMonth((value) => addMonths(value, 1))}>다음 달</button>
      </div>
    </div>
    <div className="grid">
      {WEEKDAYS.map((name, index) => <div key={name} className={index === 0 ? 'head sun' : 'head'}>{name}</div>)}
      {monthGrid(month).flat().map((cell) => {
        const id = idByDate.get(cell.date);
        // 기간 밖 날짜와 앞뒤 달 날짜는 비활성(이번 달 칸만 기간 안이면 활성)
        if (id === undefined || !cell.inMonth) {
          return <div key={cell.date} className="cell off" aria-hidden="true"><span className="day">{cell.day}</span></div>;
        }
        const look = cellOf(id);
        const content = <>
          <span className="day">{cell.day}</span>
          <span className="text">{look.text}</span>
        </>;
        return onCellClick
          ? <button key={cell.date} type="button" className={`cell ${look.className}`} disabled={disabled}
            title={look.title} aria-label={`${cell.date} ${look.title ?? look.text}`} onClick={() => onCellClick(id)}>{content}</button>
          : <div key={cell.date} className={`cell ${look.className}`} title={look.title}>{content}</div>;
      })}
    </div>
    {legend && <div className="legend">{legend}</div>}
  </Wrap>;
}
