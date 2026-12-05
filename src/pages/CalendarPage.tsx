import { useState } from 'react';
import styled from '@emotion/styled';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import Page from '../components/Page';
import CategoryPanel from '../components/CategoryPanel';
import MonthCalendar from '../components/MonthCalendar';
import EventCreatePanel from '../components/EventCreatePanel';
import type { EventFormValues } from '../components/EventFields';
import { yearMonthOf } from '../utils/month';
import { formatYearMonth, parseYearMonth, recurringDates, toggleDate } from '../utils/calendar';

// 내 달력 한 화면에서 보기와 등록을 함께 합니다.
// - 오른쪽 패널: 위는 카테고리(항상), 아래는 일정 등록 폼("+ 일정 등록"을 누른 등록 모드에서만)
// - 등록 모드에서는 달력 칸을 누를 때마다 날짜가 선택/해제되고, 선택 칸에 "등록 예정" 미리보기 칩이 붙습니다.
// 보고 있는 달(?month=YYYY-MM)과 등록 모드(?panel=create)는 주소에 남깁니다. /events/new도 여기로 옵니다.
const Layout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: var(--space-4);
  align-items: start;
  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
`;
// 오른쪽 패널: 위는 카테고리(항상), 아래는 일정 등록 폼(등록 모드일 때만)
const Side = styled.section`
  display: grid;
  gap: var(--space-4);
  align-content: start;
  .create {
    display: grid;
    gap: var(--space-3);
    padding-top: var(--space-4);
    border-top: 1px solid var(--color-border);
  }
  .create h2 {
    font-size: 1rem;
  }
`;

const DEFAULT_VALUES: EventFormValues = {
  title: '',
  eventDate: '',
  startTime: '19:00',
  endTime: '',
  categoryId: '',
  sessionId: '',
  isPublic: true,
  repeat: false,
  intervalWeeks: '1',
  count: 4,
};

export default function CalendarPage() {
  const [params, setParams] = useSearchParams();
  const month = parseYearMonth(params.get('month')) ?? yearMonthOf(new Date());
  const creating = params.get('panel') === 'create';
  const [dates, setDates] = useState<string[]>([]);
  const form = useForm<EventFormValues>({ defaultValues: DEFAULT_VALUES });
  // 달력 미리보기에 쓰는 현재 입력값
  const [title, startTime, repeat, intervalWeeks, count] = useWatch({
    control: form.control,
    name: ['title', 'startTime', 'repeat', 'intervalWeeks', 'count'],
  });
  const repeatDates = repeat && dates[0] ? recurringDates(dates[0], Number(intervalWeeks), Number(count)) : [];

  // 주소의 다른 값은 두고 하나만 바꿉니다.
  const setParam = (key: string, value: string | null) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value === null) next.delete(key);
    else next.set(key, value);
    return next;
  }, { replace: true });
  const openCreate = () => setParam('panel', 'create');
  const closeCreate = () => {
    setDates([]);
    form.reset(DEFAULT_VALUES);
    setParam('panel', null);
  };

  return <Page
    title="내 달력"
    subtitle="세션 일정을 월 단위로 보고, 달력에서 날짜를 눌러 바로 등록하세요."
    actions={<>
      <Link className="btn" to="/polls/new">새 조율</Link>
      <button type="button" className="btn-primary" onClick={openCreate} disabled={creating}>+ 일정 등록</button>
    </>}
  >
    <Layout>
      <section className="card">
        {creating && <p className="subtle" role="status" style={{ marginBottom: 'var(--space-3)' }}>
          등록 모드: 날짜 칸을 눌러 선택/해제하세요. {dates.length > 0 && `${dates.length}일 선택됨.`}
        </p>}
        <MonthCalendar
          month={month}
          onMonthChange={(next) => setParam('month', formatYearMonth(next))}
          linkEvents
          selectedDates={creating ? dates : []}
          onCellClick={creating ? (date) => {
            setDates((value) => toggleDate(value, date));
            form.clearErrors('eventDate');
          } : undefined}
          preview={creating ? { dates: repeat ? repeatDates : dates, time: startTime, title } : undefined}
          emptyText={creating ? undefined : '이 기간에는 일정이 없습니다. "+ 일정 등록"으로 추가하세요.'}
        />
      </section>
      <Side className="card">
        <CategoryPanel />
        {creating && <div className="create">
          <h2>일정 등록</h2>
          <EventCreatePanel
            form={form}
            dates={dates}
            onDatesChange={setDates}
            repeatDates={repeatDates}
            // 등록 후에도 등록 모드를 유지해 이어서 등록할 수 있게 합니다.
            // 선택 날짜와 제목·반복만 비우고, 시간·카테고리·세션·공개 여부는 남깁니다.
            onCreated={() => {
              setDates([]);
              form.reset({ ...form.getValues(), title: '', repeat: false, eventDate: '' });
            }}
            onCancel={closeCreate}
          />
        </div>}
      </Side>
    </Layout>
  </Page>;
}
