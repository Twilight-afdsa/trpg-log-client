import { useMemo, type ReactNode } from 'react';
import styled from '@emotion/styled';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { categoryAPI, eventAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { addMonths, yearMonthOf, type YearMonth } from '../utils/month';
import { EVENT_STATUS_LABEL, gridRange, localDateString, monthGrid } from '../utils/calendar';
import type { PlayEvent } from '../types';

// 월간 달력 공용 컴포넌트(내 달력 /calendar의 보기·등록 모드).
// 내 일정(GET /api/events)과 카테고리 색을 직접 조회해 칸마다 칩으로 보여줍니다.
// - onCellClick이 있으면 칸을 눌러 날짜를 고를 수 있습니다(선택 상태는 부모가 가집니다).
// - selectedDates: 강조할 날짜, preview: 아직 등록 전인 미리보기 칩(기존 일정과 다른 색)
// - linkEvents: true면 일정 칩이 상세(/events/:id) 링크, false면 읽기 전용 표시
// - onMonthChange가 없으면 이전/다음/오늘 버튼 없이 그 달만 보여 줍니다(대시보드).
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-bottom: var(--space-4);
  .nav {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  h2 {
    min-width: 120px;
    margin: 0 var(--space-2);
    font-size: var(--font-size-lg);
  }
`;
const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  border-top: 1px solid var(--color-border);
  border-left: 1px solid var(--color-border);
  .head {
    padding: var(--space-2);
    text-align: center;
    font-size: var(--font-size-xs);
    font-weight: 600;
    color: var(--color-text-muted);
    border-right: 1px solid var(--color-border);
    border-bottom: 1px solid var(--color-border);
  }
  .head.sun {
    color: var(--color-danger);
  }
`;
// 칸 상태는 클래스(out·clickable·selected·compact)로 줍니다. Emotion 사용자 정의 prop이 DOM 속성으로 새지 않게 합니다.
const Cell = styled.div`
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
  min-height: 112px;
  padding: var(--space-2);
  border-right: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  &.compact {
    min-height: 84px;
  }
  &.out {
    background: var(--color-surface-muted);
  }
  transition: background var(--duration-fast), transform var(--duration-fast);
  &.clickable {
    cursor: pointer;
  }
  /* 날짜 칸을 눌러 고를 때 살짝 눌리는 효과 */
  &.clickable:active {
    transform: scale(0.97);
  }
  &.clickable:hover {
    background: var(--color-badge-bg);
  }
  &.selected {
    background: var(--color-primary-soft);
    outline: 2px solid var(--color-primary);
    outline-offset: -2px;
  }
  .day {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    font-size: var(--font-size-sm);
    font-weight: 600;
    color: var(--color-text);
  }
  &.out .day {
    color: var(--color-text-subtle);
  }
  .day.today {
    background: var(--color-primary);
    color: var(--color-on-primary);
    box-shadow: 0 0 0 2px var(--color-surface), 0 0 0 4px var(--color-accent);
  }
  .more {
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
  }
  @media (max-width: 700px) {
    min-height: 72px;
    padding: 4px;
  }
`;
// 일정 칩. 카테고리 색은 style의 borderLeftColor로, 완료는 .done, 미리보기는 .preview 클래스로 줍니다.
const chipStyle = `
  display: block;
  min-width: 0;
  padding: 2px 6px;
  border-left: 3px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font-size: var(--font-size-xs);
  line-height: 1.35;
  text-decoration: none;
  overflow: hidden;
  /* 칩이 나타날 때 작게 시작해 커집니다(App.css pop-in) */
  animation: pop-in var(--duration-base) var(--ease-out) both;
  &.done {
    opacity: 0.6;
  }
  &.preview {
    border: 1px dashed var(--color-primary);
    border-left-width: 3px;
    background: var(--color-primary);
    color: var(--color-on-primary);
  }
  &.preview .time {
    color: inherit;
    opacity: 0.85;
  }
  .time {
    color: var(--color-text-muted);
    font-variant-numeric: tabular-nums;
  }
  .title {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
  }
`;
const ChipLink = styled(Link)`
  ${chipStyle}
  &:hover {
    background: var(--color-badge-bg);
  }
`;
const ChipBox = styled.span`
  ${chipStyle}
`;

export interface CalendarPreview {
  dates: readonly string[];
  time: string; // 미리보기 칩에 적을 시작 시간(빈 값이면 표시하지 않음)
  title: string;
  label?: string; // 칩 윗줄 글자(기본 "등록 예정", 조율은 "후보")
}

interface MonthCalendarProps {
  month: YearMonth;
  onMonthChange?: (next: YearMonth) => void;
  onCellClick?: (date: string) => void;
  selectedDates?: readonly string[];
  preview?: CalendarPreview;
  linkEvents?: boolean;
  compact?: boolean;
  maxChips?: number;
  toolbarExtra?: ReactNode; // 제목줄 오른쪽(예: "여러 날짜 선택" 토글)
  emptyText?: string;
}

export default function MonthCalendar({
  month,
  onMonthChange,
  onCellClick,
  selectedDates = [],
  preview,
  linkEvents = false,
  compact = false,
  maxChips = 3,
  toolbarExtra,
  emptyText,
}: MonthCalendarProps) {
  const grid = monthGrid(month);
  const range = gridRange(grid);
  const today = localDateString(new Date());
  const events = useQuery({
    queryKey: ['events', range.from, range.to],
    queryFn: () => eventAPI.list(range),
  });
  const categories = useQuery({ queryKey: ['categories'], queryFn: categoryAPI.list });
  const colorOf = useMemo(() => {
    const map = new Map((categories.data?.data ?? []).map((category) => [category.id, category.color]));
    return (event: PlayEvent) => (event.categoryId !== null && map.get(event.categoryId)) || 'var(--color-border-strong)';
  }, [categories.data]);
  const byDate = useMemo(() => {
    const map = new Map<string, PlayEvent[]>();
    for (const event of events.data?.data ?? []) {
      const list = map.get(event.eventDate);
      if (list) list.push(event);
      else map.set(event.eventDate, [event]);
    }
    return map;
  }, [events.data]);
  const selectedSet = new Set(selectedDates);
  const previewSet = new Set(preview?.dates ?? []);
  const clickable = !!onCellClick;

  return <div>
    <Toolbar>
      <div className="nav">
        {onMonthChange && <button type="button" className="btn" onClick={() => onMonthChange(addMonths(month, -1))} aria-label="이전 달">이전</button>}
        <h2>{month.year}년 {month.month}월</h2>
        {onMonthChange && <>
          <button type="button" className="btn" onClick={() => onMonthChange(addMonths(month, 1))} aria-label="다음 달">다음</button>
          <button type="button" className="btn" onClick={() => onMonthChange(yearMonthOf(new Date()))}>오늘</button>
        </>}
      </div>
      {toolbarExtra}
    </Toolbar>

    {events.isError && <p className="notice" role="alert">
      {messageOf(events.error)} <button type="button" className="btn" onClick={() => void events.refetch()}>다시 조회</button>
    </p>}
    {events.isPending && <p className="subtle" role="status" style={{ marginBottom: 'var(--space-2)' }}>일정을 불러오는 중...</p>}
    {events.isSuccess && events.data.data.length === 0 && emptyText && <p className="subtle" style={{ marginBottom: 'var(--space-2)' }}>
      {emptyText}
    </p>}

    <Grid>
      {WEEKDAYS.map((name, index) => <div key={name} className={index === 0 ? 'head sun' : 'head'}>{name}</div>)}
      {grid.flat().map((cell) => {
        const list = byDate.get(cell.date) ?? [];
        const isSelected = selectedSet.has(cell.date);
        const showPreview = !!preview && previewSet.has(cell.date);
        // 미리보기 칩도 칸 하나를 차지하므로 기존 일정 칩 개수를 하나 줄입니다.
        const limit = showPreview ? Math.max(maxChips - 1, 1) : maxChips;
        const select = () => onCellClick?.(cell.date);
        return <Cell
          key={cell.date}
          className={[compact && 'compact', !cell.inMonth && 'out', clickable && 'clickable', isSelected && 'selected']
            .filter(Boolean).join(' ')}
          role={clickable ? 'button' : undefined}
          tabIndex={clickable ? 0 : undefined}
          aria-pressed={clickable ? isSelected : undefined}
          aria-label={clickable ? `${cell.date}${isSelected ? ' 선택됨' : ''}${list.length ? `, 일정 ${list.length}개` : ''}` : undefined}
          onClick={clickable ? select : undefined}
          onKeyDown={clickable ? (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              select();
            }
          } : undefined}
        >
          <span className={cell.date === today ? 'day today' : 'day'}>{cell.day}</span>
          {showPreview && <ChipBox className="preview" title={`${preview.label ?? '등록 예정'}: ${preview.time} ${preview.title}`}>
            <span className="time">{preview.time ? `${preview.time} · ` : ''}{preview.label ?? '등록 예정'}</span>
            <span className="title">{preview.title || '(제목 없음)'}</span>
          </ChipBox>}
          {list.slice(0, limit).map((event) => {
            const content = <>
              <span className="time">{event.startTime} · {EVENT_STATUS_LABEL[event.status]}</span>
              <span className="title">{event.title}</span>
            </>;
            const common = {
              className: event.status === 'done' ? 'done' : undefined,
              style: { borderLeftColor: colorOf(event) },
              title: `${event.startTime} ${event.title} (${EVENT_STATUS_LABEL[event.status]})`,
            };
            // 칸을 눌러 날짜를 고르는 중이면 칩은 링크가 아닌 읽기 전용 표시입니다.
            return linkEvents && !clickable
              ? <ChipLink key={event.id} to={`/events/${event.id}`} {...common}>{content}</ChipLink>
              : <ChipBox key={event.id} {...common}>{content}</ChipBox>;
          })}
          {list.length > limit && <span className="more">+{list.length - limit}개 더</span>}
        </Cell>;
      })}
    </Grid>
  </div>;
}
