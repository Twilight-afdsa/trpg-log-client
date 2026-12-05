import { useState } from 'react';
import styled from '@emotion/styled';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { categoryAPI, sessionAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import { idOrNull } from '../utils/calendar';
import type { Session } from '../types';

// 세션 목록 + 새 세션 만들기 + 종료 처리(플레이 기록 화면 위쪽).
// 서버 세션 API 형식 그대로: { title, ruleName, scenarioTitle, categoryId }, 종료는 POST /api/sessions/:id/end
const Wrap = styled.section`
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--space-3);
  }
  .head h2 {
    font-size: 1.05rem;
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex-wrap: wrap;
    padding: var(--space-3) 0;
  }
  li + li {
    border-top: 1px dashed var(--color-border);
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex: none;
  }
  .title {
    flex: 1;
    min-width: 0;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .badge.active {
    background: var(--color-primary);
    color: var(--color-on-primary);
  }
  .text-btn {
    padding: 0;
    border: 0;
    background: none;
    color: var(--color-text-muted);
    font: inherit;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
  }
  .text-btn:hover:not(:disabled) {
    color: var(--color-primary);
  }
  form {
    display: grid;
    gap: var(--space-3);
    margin-bottom: var(--space-4);
    padding: var(--space-4);
    border: 1px dashed var(--color-border-strong);
    border-radius: var(--radius-md);
  }
  .field-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
  }
  .actions {
    display: flex;
    gap: var(--space-2);
  }
  @media (max-width: 700px) {
    .field-row {
      grid-template-columns: 1fr;
    }
  }
`;

interface SessionForm { title: string; ruleName: string; scenarioTitle: string; categoryId: string }
const empty: SessionForm = { title: '', ruleName: '', scenarioTitle: '', categoryId: '' };

function NewSessionForm({ onDone }: { onDone: () => void }) {
  const client = useQueryClient();
  const categories = useQuery({ queryKey: ['categories'], queryFn: categoryAPI.list });
  const { register, handleSubmit, formState: { errors } } = useForm<SessionForm>({ defaultValues: empty });
  const create = useMutation({
    mutationFn: (input: SessionForm) => sessionAPI.create({
      title: input.title.trim(),
      ruleName: input.ruleName.trim(),
      scenarioTitle: input.scenarioTitle.trim(),
      categoryId: idOrNull(input.categoryId),
    }),
    onSuccess: async (response) => {
      await client.invalidateQueries({ queryKey: ['sessions'] });
      toast.success(`'${response.data.title}' 세션을 만들었습니다.`);
      onDone();
    },
  });
  return <form noValidate onSubmit={handleSubmit((input) => create.mutate(input))}>
    <label>세션 제목
      <input placeholder="예: CoC 검은 별 아래에서" aria-invalid={!!errors.title} {...register('title', {
        validate: (value) => (value.trim() ? true : '세션 제목을 입력하세요.'),
        maxLength: { value: 200, message: '제목은 200자 이하로 입력하세요.' },
      })} />
    </label>
    {errors.title && <small role="alert">{errors.title.message}</small>}
    <div className="field-row">
      <label>규칙(룰) 이름 (선택)
        <input placeholder="예: CoC 7판" {...register('ruleName', { maxLength: { value: 200, message: '200자 이하로 입력하세요.' } })} />
      </label>
      <label>시나리오 이름 (선택)
        <input placeholder="예: 검은 별 아래에서" {...register('scenarioTitle', { maxLength: { value: 200, message: '200자 이하로 입력하세요.' } })} />
      </label>
    </div>
    {(errors.ruleName || errors.scenarioTitle) && <small role="alert">{errors.ruleName?.message ?? errors.scenarioTitle?.message}</small>}
    <label>카테고리 (선택)
      <select {...register('categoryId')} disabled={categories.isPending}>
        <option value="">카테고리 없음</option>
        {(categories.data?.data ?? []).map((category) => <option key={category.id} value={String(category.id)}>{category.name}</option>)}
      </select>
    </label>
    {create.isError && <p role="alert">만들기 실패: {messageOf(create.error)}</p>}
    <div className="actions">
      <button className="btn-primary" disabled={create.isPending}>{create.isPending ? '만드는 중...' : '세션 만들기'}</button>
      <button type="button" className="btn" onClick={onDone}>취소</button>
    </div>
  </form>;
}

export default function SessionPanel() {
  const client = useQueryClient();
  const [adding, setAdding] = useState(false);
  const sessions = useQuery({ queryKey: ['sessions'], queryFn: () => sessionAPI.list() });
  const categories = useQuery({ queryKey: ['categories'], queryFn: categoryAPI.list });
  const end = useMutation({
    mutationFn: (session: Session) => sessionAPI.end(session.id),
    onSuccess: async (response) => {
      await client.invalidateQueries({ queryKey: ['sessions'] });
      toast.success(`'${response.data.title}' 세션을 종료했습니다. 기록은 계속 보입니다.`);
    },
    onError: (error) => toast.error(`종료 실패: ${messageOf(error)}`),
  });
  const list = sessions.data?.data ?? [];
  const categoryOf = (id: number | null) => categories.data?.data.find((item) => item.id === id);

  return <Wrap className="card">
    <div className="head">
      <h2>세션 {sessions.isSuccess && <span className="subtle">{list.length}개</span>}</h2>
      {!adding && <button type="button" className="btn" onClick={() => setAdding(true)}>+ 새 세션</button>}
    </div>
    {adding && <NewSessionForm onDone={() => setAdding(false)} />}
    {sessions.isPending && <p className="notice" role="status">세션을 불러오는 중...</p>}
    {sessions.isError && <p className="notice" role="alert">
      {messageOf(sessions.error)} <button type="button" className="btn" onClick={() => void sessions.refetch()}>다시 조회</button>
    </p>}
    {sessions.isSuccess && (list.length === 0
      ? <p className="notice">아직 세션이 없습니다. 한 팀이 한 시나리오를 진행하는 단위로 세션을 만들어 보세요.</p>
      : <ul>{list.map((session) => {
        const category = categoryOf(session.categoryId);
        return <li key={session.id}>
          <span className="dot" style={{ background: category?.color ?? 'var(--color-border-strong)' }} aria-hidden="true" />
          <span className="title">{session.title}</span>
          {session.ruleName && <span className="subtle">{session.ruleName}</span>}
          {category && <span className="subtle">{category.name}</span>}
          <span className={`badge ${session.status}`}>{session.status === 'active' ? '진행 중' : '종료'}</span>
          {session.status === 'active' && <button type="button" className="text-btn" disabled={end.isPending}
            onClick={() => {
              if (window.confirm(`'${session.title}' 세션을 종료할까요? 종료 후에도 기록은 계속 보입니다.`)) end.mutate(session);
            }}>종료</button>}
        </li>;
      })}</ul>)}
  </Wrap>;
}
