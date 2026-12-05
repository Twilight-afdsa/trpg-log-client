import { useForm, useWatch } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import FormCard from './FormCard';
import { recordAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import {
  MAX_RECORD_BODY,
  MAX_RECORD_PASSWORD,
  MIN_RECORD_PASSWORD,
  VISIBILITY_LABEL,
  recordPayload,
  validateRecordBody,
  validateRecordPassword,
  validateRecordTarget,
  type RecordFormValues,
} from '../utils/records';
import type { PlayEvent, PlayRecord, RecordInput, RecordVisibility, Session } from '../types';

// 기록 작성·수정 폼. record가 있으면 수정(바뀐 항목만 PATCH), 없으면 새로 작성(POST).
// 연결 대상은 세션·일정 중 하나 이상 필수, 비밀번호는 "비밀번호 보호"일 때만 입력합니다.
interface Props {
  record?: PlayRecord;
  defaultEventId?: number | null;
  sessions: readonly Session[];
  events: readonly PlayEvent[]; // 일정 선택지(최근 일정 + 미리 고른 일정)
  onDone: () => void;
}

const visibilities: RecordVisibility[] = ['public', 'protected', 'private'];

export default function RecordForm({ record, defaultEventId = null, sessions, events, onDone }: Props) {
  const client = useQueryClient();
  const wasProtected = record?.visibility === 'protected';
  const preset = defaultEventId !== null ? events.find((event) => event.id === defaultEventId) : undefined;
  const form = useForm<RecordFormValues>({
    defaultValues: record
      ? { sessionId: record.sessionId ? String(record.sessionId) : '', eventId: record.eventId ? String(record.eventId) : '',
        body: record.body, visibility: record.visibility, password: '' }
      // 일정에서 왔으면 그 일정과, 일정이 속한 세션을 미리 고릅니다.
      : { sessionId: preset?.sessionId ? String(preset.sessionId) : '', eventId: defaultEventId ? String(defaultEventId) : '',
        body: '', visibility: 'public', password: '' },
  });
  const { register, handleSubmit, getValues, formState: { errors } } = form;
  const [visibility, body] = useWatch({ control: form.control, name: ['visibility', 'body'] });

  const save = useMutation({
    mutationFn: (input: Partial<RecordInput>) => (record
      ? recordAPI.update(record.id, input)
      : recordAPI.create(input as RecordInput)),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['records'] }),
        client.invalidateQueries({ queryKey: ['public-records'] }),
      ]);
      toast.success(record ? '기록을 수정했습니다.' : '기록을 저장했습니다.');
      onDone();
    },
  });

  return <FormCard className="card">
    <h2 style={{ fontSize: '1.05rem', marginBottom: 'var(--space-3)' }}>{record ? '기록 수정' : '새 기록 작성'}</h2>
    <form noValidate onSubmit={handleSubmit((values) => {
      const payload = recordPayload(values, record);
      if (record && Object.keys(payload).length === 0) { toast.info('바뀐 내용이 없습니다.'); onDone(); return; }
      save.mutate(payload);
    })}>
      <div className="field-row">
        <label>세션
          <select aria-invalid={!!errors.sessionId} {...register('sessionId', {
            validate: (value) => validateRecordTarget(value, getValues('eventId')),
            deps: ['eventId'],
          })}>
            <option value="">연결 안 함</option>
            {sessions.map((session) => <option key={session.id} value={String(session.id)}>
              {session.title}{session.status === 'ended' ? ' (종료)' : ''}
            </option>)}
          </select>
        </label>
        <label>일정
          <select aria-invalid={!!errors.sessionId} {...register('eventId', { deps: ['sessionId'] })}>
            <option value="">연결 안 함</option>
            {events.map((event) => <option key={event.id} value={String(event.id)}>
              {event.eventDate} {event.title}{event.status === 'done' ? ' · 완료' : ''}
            </option>)}
          </select>
        </label>
      </div>
      {errors.sessionId
        ? <small role="alert">{errors.sessionId.message}</small>
        : <small className="subtle">세션이나 일정 중 하나 이상 연결해야 합니다. 일정 목록은 최근·가까운 일정만 보입니다.</small>}

      <label>본문
        <textarea rows={8} placeholder="이번 회차에 있었던 일, 중요한 장면과 선택을 남겨 보세요." aria-invalid={!!errors.body}
          {...register('body', { validate: validateRecordBody })} />
      </label>
      {errors.body
        ? <small role="alert">{errors.body.message}</small>
        : <small className="subtle">{body.trim().length.toLocaleString()} / {MAX_RECORD_BODY.toLocaleString()}자</small>}

      <fieldset className="modes">
        <legend>공개 범위</legend>
        {visibilities.map((value) => <label key={value}>
          <input type="radio" value={value} {...register('visibility', { deps: ['password'] })} />{VISIBILITY_LABEL[value]}
        </label>)}
      </fieldset>
      {visibility === 'protected' && <>
        <label>비밀번호{wasProtected ? ' (바꿀 때만 입력)' : ''}
          <input type="password" autoComplete="new-password" maxLength={MAX_RECORD_PASSWORD} aria-invalid={!!errors.password}
            placeholder={wasProtected ? '비워 두면 기존 비밀번호 유지' : `읽는 사람에게 알려 줄 비밀번호 (${MIN_RECORD_PASSWORD}~${MAX_RECORD_PASSWORD}자)`}
            {...register('password', {
              validate: (value) => validateRecordPassword(getValues('visibility'), value, wasProtected),
            })} />
        </label>
        {errors.password && <small role="alert">{errors.password.message}</small>}
      </>}
      {visibility !== 'protected' && <small className="subtle">
        {visibility === 'public' ? '공개 프로필에서 누구나 읽을 수 있습니다.' : '나만 볼 수 있습니다.'}
      </small>}

      {save.isError && <p role="alert">{record ? '수정' : '저장'} 실패: {messageOf(save.error)}</p>}
      <div className="actions">
        <button className="btn-primary" disabled={save.isPending}>{save.isPending ? '저장 중...' : record ? '수정 저장' : '기록 저장'}</button>
        <button type="button" className="btn" onClick={onDone}>취소</button>
      </div>
    </form>
  </FormCard>;
}
