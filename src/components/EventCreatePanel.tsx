import styled from '@emotion/styled';
import type { UseFormReturn } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import EventFields, { type EventFormValues } from './EventFields';
import { eventAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { MAX_BULK, createKind, idOrNull, toggleDate } from '../utils/calendar';
import type { PlayEvent } from '../types';

// 내 달력 오른쪽의 "일정 등록" 탭. 날짜는 왼쪽 달력 칸을 눌러 고릅니다(선택 상태·폼은 CalendarPage가 가집니다).
// 등록 방식은 자동으로 정합니다: 반복 사용 → 반복(POST /recurring, 기준일 = 첫 선택 날짜),
// 날짜 1개 → 단일(POST /events), 2개 이상 → 일괄(POST /bulk).
const Body = styled.div`
  display: grid;
  gap: var(--space-3);
  .picked-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .chips button {
    border: 0;
    cursor: pointer;
  }
  .field-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }
  label.check {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-weight: 500;
  }
  label.check input {
    width: auto;
    min-height: 0;
  }
  .repeat {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-3);
    border-radius: var(--radius-md);
    background: var(--color-surface-muted);
  }
  .actions {
    display: flex;
    gap: var(--space-2);
  }
`;

interface Props {
  form: UseFormReturn<EventFormValues>;
  dates: string[];
  onDatesChange: (dates: string[]) => void;
  repeatDates: string[]; // 반복으로 만들어질 날짜(미리보기와 같은 계산)
  onCreated: (created: PlayEvent[]) => void;
  onCancel: () => void;
}

export default function EventCreatePanel({ form, dates, onDatesChange, repeatDates, onCreated, onCancel }: Props) {
  const client = useQueryClient();
  const { register, formState: { errors }, watch, setError, clearErrors } = form;
  const repeat = watch('repeat');
  const kind = createKind(dates.length, repeat);

  const save = useMutation({
    mutationFn: async (input: EventFormValues): Promise<PlayEvent[]> => {
      const common = {
        title: input.title.trim(),
        categoryId: idOrNull(input.categoryId),
        sessionId: idOrNull(input.sessionId),
      };
      const endTime = input.endTime || null;
      const first = dates[0]!;
      if (kind === 'single') {
        const response = await eventAPI.create({
          ...common, eventDate: first, startTime: input.startTime, endTime, isPublic: input.isPublic,
        });
        return [response.data];
      }
      const response = kind === 'bulk'
        ? await eventAPI.bulkCreate({
          ...common, items: dates.map((eventDate) => ({ eventDate, startTime: input.startTime, endTime })),
        })
        : await eventAPI.createRecurring({
          ...common,
          startDate: first,
          startTime: input.startTime,
          endTime,
          intervalWeeks: input.intervalWeeks === '2' ? 2 : 1,
          count: Number(input.count),
        });
      const created = response.data;
      // 서버의 일괄·반복 등록은 공개 여부를 받지 않아 항상 공개로 만듭니다.
      // 비공개를 골랐다면 만든 묶음 전체(scope=all)를 비공개로 한 번 더 수정합니다.
      const head = created[0];
      if (!input.isPublic && head) {
        try {
          await eventAPI.update(head.id, { isPublic: false }, 'all');
        } catch (error) {
          toast.warn(`일정은 등록했지만 비공개로 바꾸지 못했습니다. 상세 화면에서 다시 바꾸세요. (${messageOf(error)})`);
        }
      }
      return created;
    },
    onSuccess: async (created) => {
      await client.invalidateQueries({ queryKey: ['events'] });
      toast.success(created.length > 1 ? `일정 ${created.length}개를 등록했습니다.` : '일정을 등록했습니다.');
      onCreated(created);
    },
  });

  const onSubmit = form.handleSubmit((input) => {
    if (!dates.length) { setError('eventDate', { message: '달력에서 날짜를 하나 이상 선택하세요.' }); return; }
    if (!input.repeat && dates.length > MAX_BULK) {
      setError('eventDate', { message: `한 번에 ${MAX_BULK}일까지 등록할 수 있습니다.` });
      return;
    }
    clearErrors('eventDate');
    save.mutate(input);
  });

  const kindText = kind === 'recurring'
    ? `반복 등록 · ${repeatDates.length}회`
    : kind === 'bulk' ? `여러 날짜 일괄 등록 · ${dates.length}일` : dates.length ? '단일 등록' : '날짜를 선택하세요';

  return <form noValidate onSubmit={onSubmit}>
    <Body>
      <p className="subtle">왼쪽 달력에서 날짜 칸을 누를 때마다 선택/해제됩니다. 달을 넘겨도 선택은 유지됩니다.</p>
      <div className="picked-head">
        <strong>{dates.length}일 선택 <span className="badge">{kindText}</span></strong>
        <button type="button" className="btn" disabled={!dates.length} onClick={() => onDatesChange([])}>전체 해제</button>
      </div>
      {dates.length > 0 && <div className="chips">{dates.map((date) =>
        <button key={date} type="button" className="badge" aria-label={`${date} 선택 해제`}
          onClick={() => onDatesChange(toggleDate(dates, date))}>{date} ×</button>)}</div>}
      {errors.eventDate && <small role="alert">{errors.eventDate.message}</small>}

      <label className="check">
        <input type="checkbox" {...register('repeat')} />
        반복 등록 (첫 선택 날짜부터)
      </label>
      {repeat && <div className="repeat">
        <div className="field-row">
          <label>주기
            <select {...register('intervalWeeks')}>
              <option value="1">매주</option>
              <option value="2">격주</option>
            </select>
          </label>
          <label>횟수 (1~52회)
            <input type="number" min={1} max={52} aria-invalid={!!errors.count} {...register('count', {
              valueAsNumber: true,
              validate: (value) => !form.getValues('repeat') || (Number.isInteger(value) && value >= 1 && value <= 52)
                || '횟수는 1~52 사이의 정수로 입력하세요.',
            })} />
          </label>
        </div>
        {errors.count && <small role="alert">{errors.count.message}</small>}
        <small className="subtle">
          {dates[0] ? `기준일 ${dates[0]}` : '기준일(첫 선택 날짜)이 없습니다.'}
          {dates.length > 1 && ' · 반복을 쓰면 두 번째 이후 선택 날짜는 사용하지 않습니다.'}
          {repeatDates.length > 0 && ` · 마지막 ${repeatDates.at(-1)}`}
        </small>
      </div>}

      <EventFields form={form} />

      {save.isError && <p role="alert">등록 실패: {messageOf(save.error)}</p>}
      <div className="actions">
        <button className="btn-primary" disabled={save.isPending}>{save.isPending ? '등록 중...' : '등록'}</button>
        <button type="button" className="btn" disabled={save.isPending} onClick={onCancel}>취소</button>
      </div>
    </Body>
  </form>;
}
