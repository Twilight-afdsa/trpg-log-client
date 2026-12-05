import { useForm, useWatch } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import Page from '../components/Page';
import FormCard from '../components/FormCard';
import { pollAPI, sessionAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { addDays, idOrNull, localDateString } from '../utils/calendar';
import { MAX_POLL_DATES, datesBetween, parseMemberNames, validateMemberNames } from '../utils/polls';

// 조율 만들기(/polls/new): 기간(시작일~종료일, 최대 93일)의 모든 날짜를 후보로 보냅니다.
// 시각은 확정할 때 정합니다(SPEC 결정 사항, 서버 polls에 시각 열이 없음).
interface PollForm { title: string; sessionId: string; startDate: string; endDate: string; members: string }

export default function PollNewPage() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => sessionAPI.list() });
  const today = localDateString(new Date());
  const form = useForm<PollForm>({
    defaultValues: { title: '', sessionId: '', startDate: today, endDate: addDays(today, 13), members: '' },
  });
  const { register, formState: { errors }, getValues } = form;
  const [startDate, endDate, membersText] = useWatch({ control: form.control, name: ['startDate', 'endDate', 'members'] });
  const range = datesBetween(startDate, endDate);
  const memberCount = parseMemberNames(membersText).length;

  const create = useMutation({
    mutationFn: (input: PollForm) => {
      const result = datesBetween(input.startDate, input.endDate);
      if ('error' in result) throw new Error(result.error);
      return pollAPI.create({
        title: input.title.trim(),
        sessionId: idOrNull(input.sessionId),
        dates: result.dates,
        members: parseMemberNames(input.members),
      });
    },
    onSuccess: async (response) => {
      await client.invalidateQueries({ queryKey: ['polls'] });
      toast.success('조율을 만들었습니다. 공유 링크를 참여자에게 보내세요.');
      navigate(`/polls/${response.data.id}`);
    },
  });

  return <Page
    title="새 조율 만들기"
    subtitle="기간과 참여자를 정하면 공유 링크가 만들어집니다. 참여자는 달력에서 안 되는 날만 누르면 됩니다."
    actions={<Link className="btn" to="/polls">목록으로</Link>}
  >
    <FormCard className="card">
      <form noValidate onSubmit={form.handleSubmit((input) => create.mutate(input))}>
        <label>조율 제목
          <input placeholder="예: 12월 CoC 캠페인 3회차" aria-invalid={!!errors.title} {...register('title', {
            validate: (value) => (value.trim() ? true : '제목을 입력하세요.'),
            maxLength: { value: 200, message: '제목은 200자 이하로 입력하세요.' },
          })} />
        </label>
        {errors.title && <small role="alert">{errors.title.message}</small>}

        <label>세션 (선택)
          <select {...register('sessionId')} disabled={sessions.isPending}>
            <option value="">세션 연결 안 함</option>
            {(sessions.data?.data ?? []).map((session) => <option key={session.id} value={String(session.id)}>{session.title}</option>)}
          </select>
        </label>
        {sessions.isError && <small role="alert">세션 목록을 불러오지 못했습니다. 세션 없이 만들 수 있습니다.</small>}

        <div className="field-row">
          <label>시작일
            <input type="date" aria-invalid={!!errors.startDate} {...register('startDate', {
              required: '시작일을 입력하세요.',
              deps: ['endDate'],
            })} />
          </label>
          <label>종료일
            <input type="date" aria-invalid={!!errors.endDate} {...register('endDate', {
              required: '종료일을 입력하세요.',
              validate: (value) => {
                const result = datesBetween(getValues('startDate'), value);
                return 'error' in result ? result.error : true;
              },
            })} />
          </label>
        </div>
        {errors.startDate || errors.endDate
          ? <small role="alert">{errors.startDate?.message ?? errors.endDate?.message}</small>
          : 'error' in range
            ? <small role="alert">{range.error}</small>
            : <small className="subtle">후보 {range.dates.length}일 (최대 {MAX_POLL_DATES}일) · 기간의 모든 날짜가 후보가 됩니다.</small>}

        <label>참여자 이름 (한 줄에 한 명, 또는 쉼표로 구분 · 1~30명)
          <textarea rows={5} placeholder={'가가\n나나\n다다'} aria-invalid={!!errors.members}
            {...register('members', { validate: validateMemberNames })} />
        </label>
        {errors.members
          ? <small role="alert">{errors.members.message}</small>
          : <small className="subtle">{memberCount}명 · 참여자는 공유 링크에서 자기 이름을 골라 응답합니다.</small>}

        {create.isError && <p role="alert">만들기 실패: {messageOf(create.error)}</p>}
        <div className="actions">
          <button className="btn-primary" disabled={create.isPending}>{create.isPending ? '만드는 중...' : '조율 만들기'}</button>
          <Link className="btn" to="/polls">취소</Link>
        </div>
      </form>
    </FormCard>
  </Page>;
}
