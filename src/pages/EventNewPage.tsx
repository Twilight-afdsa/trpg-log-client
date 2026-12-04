import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Page from '../components/Page';
import FormCard from '../components/FormCard';
import EventFields, { type EventFormValues } from '../components/EventFields';
import { eventAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { idOrNull, localDateString, parseDateList, toggleDate } from '../utils/calendar';
import type { PlayEvent } from '../types';

// 일정 등록: 단일 / 여러 날짜 일괄(POST /api/events/bulk) / 반복(POST /api/events/recurring).
// 달력에서 고른 날짜는 주소 ?dates=YYYY-MM-DD,... 로 넘어오며, 이때는 일괄 등록으로 시작합니다.
type Mode = 'single' | 'bulk' | 'recurring';
const MAX_BULK = 60; // 서버 bulkCreateEvents의 items 한도

export default function EventNewPage() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [params] = useSearchParams();
  const initialDates = parseDateList(params.get('dates'));
  const [mode, setMode] = useState<Mode>(initialDates.length ? 'bulk' : 'single');
  const [dates, setDates] = useState<string[]>(initialDates);
  const [dateToAdd, setDateToAdd] = useState('');
  const [datesError, setDatesError] = useState('');
  const form = useForm<EventFormValues>({
    defaultValues: {
      title: '',
      eventDate: initialDates[0] ?? localDateString(new Date()),
      startTime: '19:00',
      endTime: '',
      categoryId: '',
      sessionId: '',
      isPublic: true,
      intervalWeeks: '1',
      count: 4,
    },
  });
  const { register, formState: { errors } } = form;

  const save = useMutation({
    mutationFn: async (input: EventFormValues): Promise<PlayEvent[]> => {
      const common = {
        title: input.title.trim(),
        categoryId: idOrNull(input.categoryId),
        sessionId: idOrNull(input.sessionId),
      };
      const endTime = input.endTime || null;
      if (mode === 'single') {
        const response = await eventAPI.create({
          ...common, eventDate: input.eventDate, startTime: input.startTime, endTime, isPublic: input.isPublic,
        });
        return [response.data];
      }
      const response = mode === 'bulk'
        ? await eventAPI.bulkCreate({
          ...common, items: dates.map((eventDate) => ({ eventDate, startTime: input.startTime, endTime })),
        })
        : await eventAPI.createRecurring({
          ...common,
          startDate: input.eventDate,
          startTime: input.startTime,
          endTime,
          intervalWeeks: input.intervalWeeks === '2' ? 2 : 1,
          count: Number(input.count),
        });
      const created = response.data;
      // 서버의 일괄·반복 등록은 공개 여부를 받지 않아 항상 공개로 만듭니다.
      // 비공개를 골랐다면 만든 묶음 전체(scope=all)를 비공개로 한 번 더 수정합니다.
      const first = created[0];
      if (!input.isPublic && first) {
        try {
          await eventAPI.update(first.id, { isPublic: false }, 'all');
        } catch (error) {
          toast.warn(`일정은 등록했지만 비공개로 바꾸지 못했습니다. 상세 화면에서 다시 바꾸세요. (${messageOf(error)})`);
        }
      }
      return created;
    },
    onSuccess: async (created) => {
      await client.invalidateQueries({ queryKey: ['events'] });
      const first = created[0];
      toast.success(created.length > 1 ? `일정 ${created.length}개를 등록했습니다.` : '일정을 등록했습니다.');
      if (created.length === 1 && first) navigate(`/events/${first.id}`);
      else navigate(first ? `/calendar?month=${first.eventDate.slice(0, 7)}` : '/calendar');
    },
  });

  const onSubmit = form.handleSubmit((input) => {
    if (mode === 'bulk') {
      if (!dates.length) { setDatesError('날짜를 하나 이상 추가하세요.'); return; }
      if (dates.length > MAX_BULK) { setDatesError(`한 번에 ${MAX_BULK}개까지 등록할 수 있습니다.`); return; }
    }
    setDatesError('');
    save.mutate(input);
  });

  return <Page
    title="일정 등록"
    subtitle="하루 일정, 여러 날짜 일괄 등록, 매주·격주 반복 중에서 고르세요."
    actions={<Link className="btn" to="/calendar">달력으로</Link>}
  >
    <FormCard className="card">
      <form noValidate onSubmit={onSubmit}>
        <fieldset className="modes">
          <legend>등록 방식</legend>
          {([['single', '단일'], ['bulk', '여러 날짜 일괄'], ['recurring', '반복']] as const).map(([value, label]) =>
            <label key={value}>
              <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} />
              {label}
            </label>)}
        </fieldset>

        {mode === 'single' && <>
          <label>날짜
            <input type="date" aria-invalid={!!errors.eventDate} {...register('eventDate', { required: '날짜를 입력하세요.' })} />
          </label>
          {errors.eventDate && <small role="alert">{errors.eventDate.message}</small>}
        </>}

        {mode === 'bulk' && <>
          <label>날짜 추가
            <span style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <input type="date" value={dateToAdd} onChange={(event) => setDateToAdd(event.target.value)} />
              <button type="button" className="btn" disabled={!dateToAdd} onClick={() => {
                if (!dates.includes(dateToAdd)) setDates((value) => toggleDate(value, dateToAdd));
                setDateToAdd('');
                setDatesError('');
              }}>추가</button>
            </span>
          </label>
          <div>
            <p className="subtle" style={{ marginBottom: 'var(--space-2)' }}>
              선택한 날짜 {dates.length}개 (최대 {MAX_BULK}개) · 모든 날짜에 같은 시간으로 등록됩니다.
            </p>
            {dates.length === 0
              ? <p className="subtle">아직 날짜가 없습니다. 달력의 "여러 날짜 선택"으로 고르거나 위에서 추가하세요.</p>
              : <div className="chips">{dates.map((date) =>
                <button key={date} type="button" className="badge" aria-label={`${date} 빼기`}
                  onClick={() => setDates((value) => toggleDate(value, date))}>{date} ✕</button>)}</div>}
          </div>
          {datesError && <small role="alert">{datesError}</small>}
        </>}

        {mode === 'recurring' && <>
          <div className="field-row">
            <label>시작 날짜
              <input type="date" aria-invalid={!!errors.eventDate} {...register('eventDate', { required: '시작 날짜를 입력하세요.' })} />
            </label>
            <label>반복 간격
              <select {...register('intervalWeeks')}>
                <option value="1">매주</option>
                <option value="2">격주</option>
              </select>
            </label>
          </div>
          <label>횟수 (1~52회)
            <input type="number" min={1} max={52} aria-invalid={!!errors.count} {...register('count', {
              valueAsNumber: true,
              validate: (value) => (Number.isInteger(value) && value >= 1 && value <= 52) || '횟수는 1~52 사이의 정수로 입력하세요.',
            })} />
          </label>
          {(errors.eventDate || errors.count) && <small role="alert">{errors.eventDate?.message ?? errors.count?.message}</small>}
        </>}

        <EventFields form={form} />

        {save.isError && <p role="alert">등록 실패: {messageOf(save.error)}</p>}
        <div className="actions">
          <button className="btn-primary" disabled={save.isPending}>{save.isPending ? '등록 중...' : '등록'}</button>
          <Link className="btn" to="/calendar">취소</Link>
        </div>
      </form>
    </FormCard>
  </Page>;
}
