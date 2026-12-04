import { useMemo, useState } from 'react';
import styled from '@emotion/styled';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Page from '../components/Page';
import CategoryPanel from '../components/CategoryPanel';
import { categoryAPI, eventAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { addMonths, yearMonthOf } from '../utils/month';
import {
  EVENT_STATUS_LABEL,
  formatYearMonth,
  gridRange,
  localDateString,
  monthGrid,
  parseYearMonth,
  toggleDate,
} from '../utils/calendar';
import type { PlayEvent } from '../types';

// 내 달력: 월간 격자 + 일정 칩 + 여러 날짜 선택 + 카테고리 패널.
// 보고 있는 달은 주소(?month=YYYY-MM)에 남겨, 상세 화면에서 돌아와도 같은 달을 보여줍니다.
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const MAX_CHIPS = 3;

const Layout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: var(--space-4);
  align-items: start;
  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
`;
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
    font-size: 1.15rem;
  }
  .toggle {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-weight: 600;
    font-size: 0.9rem;
    cursor: pointer;
  }
  .toggle input {
    width: auto;
    min-height: 0;
  }
`;
const SelectBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-bottom: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-surface-muted);
  div {
    display: flex;
    gap: var(--space-2);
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
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--color-text-muted);
    border-right: 1px solid var(--color-border);
    border-bottom: 1px solid var(--color-border);
  }
  .head.sun {
    color: var(--color-danger);
  }
`;
// 칸 상태는 클래스(out·selectable·selected)로 줍니다. Emotion 사용자 정의 prop이 DOM 속성으로 새지 않게 합니다.
const Cell = styled.div`
  display: grid;
  align-content: start;
  gap: 4px;
  min-height: 112px;
  padding: var(--space-2);
  border-right: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  &.out {
    background: var(--color-surface-muted);
  }
  &.selectable {
    cursor: pointer;
  }
  &.selected {
    background: var(--color-badge-bg);
    outline: 2px solid var(--color-primary);
    outline-offset: -2px;
  }
  .day {
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--color-text);
  }
  &.out .day {
    color: var(--color-text-subtle);
  }
  .day.today {
    background: var(--color-primary);
    color: var(--color-on-primary);
  }
  .more {
    font-size: 0.75rem;
    color: var(--color-text-muted);
  }
  @media (max-width: 700px) {
    min-height: 72px;
    padding: 4px;
  }
`;
// 카테고리 색은 style의 borderLeftColor로, 완료 상태는 .done 클래스로 줍니다.
const Chip = styled(Link)`
  display: block;
  padding: 2px 6px;
  border-left: 3px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  color: var(--color-text);
  font-size: 0.75rem;
  line-height: 1.35;
  text-decoration: none;
  overflow: hidden;
  &.done {
    opacity: 0.6;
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
  &:hover {
    background: var(--color-badge-bg);
  }
`;

export default function CalendarPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const month = parseYearMonth(params.get('month')) ?? yearMonthOf(new Date());
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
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

  const moveTo = (next: typeof month) => setParams({ month: formatYearMonth(next) }, { replace: true });

  return <Page
    title="내 달력"
    subtitle="세션 일정을 월 단위로 보고, 여러 날짜를 한 번에 등록하세요."
    actions={<>
      <Link className="btn" to="/polls">새 조율</Link>
      <Link className="btn-primary" to="/events/new">+ 일정 등록</Link>
    </>}
  >
    <Layout>
      <section className="card">
        <Toolbar>
          <div className="nav">
            <button type="button" className="btn" onClick={() => moveTo(addMonths(month, -1))} aria-label="이전 달">이전</button>
            <h2>{month.year}년 {month.month}월</h2>
            <button type="button" className="btn" onClick={() => moveTo(addMonths(month, 1))} aria-label="다음 달">다음</button>
            <button type="button" className="btn" onClick={() => moveTo(yearMonthOf(new Date()))}>오늘</button>
          </div>
          <label className="toggle">
            <input type="checkbox" checked={selecting} onChange={(event) => {
              setSelecting(event.target.checked);
              if (!event.target.checked) setSelected([]);
            }} />
            여러 날짜 선택
          </label>
        </Toolbar>

        {selecting && <SelectBar role="status">
          <span>{selected.length ? `${selected.length}개 날짜 선택됨` : '날짜 칸을 눌러 선택하세요. 다시 누르면 해제됩니다.'}</span>
          <div>
            <button type="button" className="btn" disabled={!selected.length} onClick={() => setSelected([])}>선택 해제</button>
            <button type="button" className="btn-primary" disabled={!selected.length} onClick={() => {
              navigate(`/events/new?dates=${selected.join(',')}`);
            }}>선택한 날짜로 일정 등록</button>
          </div>
        </SelectBar>}

        {events.isError && <p className="notice" role="alert">
          {messageOf(events.error)} <button type="button" className="btn" onClick={() => void events.refetch()}>다시 조회</button>
        </p>}
        {events.isPending && <p className="subtle" role="status" style={{ marginBottom: 'var(--space-2)' }}>일정을 불러오는 중...</p>}
        {events.isSuccess && events.data.data.length === 0 && <p className="subtle" style={{ marginBottom: 'var(--space-2)' }}>
          이 기간에는 일정이 없습니다. "+ 일정 등록"으로 추가하세요.
        </p>}

        <Grid>
          {WEEKDAYS.map((name, index) => <div key={name} className={index === 0 ? 'head sun' : 'head'}>{name}</div>)}
          {grid.flat().map((cell) => {
            const list = byDate.get(cell.date) ?? [];
            const isSelected = selected.includes(cell.date);
            return <Cell
              key={cell.date}
              className={[!cell.inMonth && 'out', selecting && 'selectable', selecting && isSelected && 'selected']
                .filter(Boolean).join(' ')}
              role={selecting ? 'button' : undefined}
              tabIndex={selecting ? 0 : undefined}
              aria-pressed={selecting ? isSelected : undefined}
              aria-label={selecting ? `${cell.date} ${isSelected ? '선택됨' : '선택 안 됨'}` : undefined}
              onClick={() => { if (selecting) setSelected((value) => toggleDate(value, cell.date)); }}
              onKeyDown={(event) => {
                if (selecting && (event.key === 'Enter' || event.key === ' ')) {
                  event.preventDefault();
                  setSelected((value) => toggleDate(value, cell.date));
                }
              }}
            >
              <span className={cell.date === today ? 'day today' : 'day'}>{cell.day}</span>
              {list.slice(0, MAX_CHIPS).map((event) => <Chip
                key={event.id}
                to={`/events/${event.id}`}
                className={event.status === 'done' ? 'done' : undefined}
                style={{ borderLeftColor: colorOf(event) }}
                // 선택 모드에서는 칩을 눌러도 상세로 가지 않고 날짜 선택만 합니다.
                onClick={(click) => { if (selecting) click.preventDefault(); }}
                title={`${event.startTime} ${event.title} (${EVENT_STATUS_LABEL[event.status]})`}
              >
                <span className="time">{event.startTime} · {EVENT_STATUS_LABEL[event.status]}</span>
                <span className="title">{event.title}</span>
              </Chip>)}
              {list.length > MAX_CHIPS && <span className="more">+{list.length - MAX_CHIPS}개 더</span>}
            </Cell>;
          })}
        </Grid>
      </section>
      <CategoryPanel />
    </Layout>
  </Page>;
}
