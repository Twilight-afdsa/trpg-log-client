import type { UseFormReturn } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { categoryAPI, sessionAPI } from '../services/api';
import { validateEndTime } from '../utils/calendar';
import { messageOf } from '../utils/errorMessage';

// 일정 등록(내 달력의 등록 패널)과 수정(/events/:id)이 함께 쓰는 입력값입니다.
// select 값은 글자라서 categoryId·sessionId는 ''(없음) 또는 숫자 글자로 두고 보낼 때 바꿉니다.
export interface EventFormValues {
  title: string;
  eventDate: string; // 단일 등록·수정의 날짜, 반복 등록의 시작 날짜
  startTime: string;
  endTime: string;
  categoryId: string;
  sessionId: string;
  isPublic: boolean;
  repeat: boolean; // 반복 등록 사용 여부(등록 패널만)
  intervalWeeks: '1' | '2'; // 반복 등록만
  count: number; // 반복 등록만
}

// 제목·시간·카테고리·세션·공개 여부 입력칸. 날짜 입력은 화면마다 달라서 각 페이지가 그립니다.
export default function EventFields({ form, showPublic = true, publicNote }: {
  form: UseFormReturn<EventFormValues>;
  showPublic?: boolean;
  publicNote?: string;
}) {
  const { register, formState: { errors }, getValues } = form;
  const categories = useQuery({ queryKey: ['categories'], queryFn: categoryAPI.list });
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => sessionAPI.list() });
  return <>
    <label>제목
      <input placeholder="예: CoC 「심연의 저택」 2회차" aria-invalid={!!errors.title} {...register('title', {
        validate: (value) => (value.trim() ? true : '제목을 입력하세요.'),
        maxLength: { value: 200, message: '제목은 200자 이하로 입력하세요.' },
      })} />
    </label>
    {errors.title && <small role="alert">{errors.title.message}</small>}
    <div className="field-row">
      <label>시작 시간
        <input type="time" aria-invalid={!!errors.startTime} {...register('startTime', {
          required: '시작 시간을 입력하세요.',
          deps: ['endTime'], // 시작을 바꾸면 종료 검사도 다시 합니다.
        })} />
      </label>
      <label>종료 시간 (선택)
        <input type="time" aria-invalid={!!errors.endTime} {...register('endTime', {
          validate: (value) => validateEndTime(getValues('startTime'), value),
        })} />
      </label>
    </div>
    {(errors.startTime || errors.endTime) && <small role="alert">{errors.startTime?.message ?? errors.endTime?.message}</small>}
    <div className="field-row">
      <label>카테고리
        <select {...register('categoryId')} disabled={categories.isPending}>
          <option value="">카테고리 없음</option>
          {(categories.data?.data ?? []).map((category) => <option key={category.id} value={String(category.id)}>{category.name}</option>)}
        </select>
      </label>
      <label>세션 (선택)
        <select {...register('sessionId')} disabled={sessions.isPending}>
          <option value="">세션 연결 안 함</option>
          {(sessions.data?.data ?? []).map((session) => <option key={session.id} value={String(session.id)}>{session.title}</option>)}
        </select>
      </label>
    </div>
    {categories.isError && <small role="alert">카테고리를 불러오지 못했습니다: {messageOf(categories.error)}</small>}
    {sessions.isError && <small role="alert">세션 목록을 불러오지 못했습니다. 세션 없이 등록할 수 있습니다.</small>}
    {sessions.isSuccess && sessions.data.data.length === 0 && <small className="subtle">등록된 세션이 없습니다. 세션 없이 등록해도 됩니다.</small>}
    {showPublic && <label className="check">
      <input type="checkbox" {...register('isPublic')} />
      공개 일정 (내 공개 프로필에서 비회원도 볼 수 있습니다)
    </label>}
    {publicNote && <small className="subtle">{publicNote}</small>}
  </>;
}
