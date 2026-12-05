import { useState } from 'react';
import styled from '@emotion/styled';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { categoryAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import type { Category, CategoryInput } from '../types';

// 내 달력 오른쪽 패널 상단의 카테고리 영역: 줄 목록(색 점 + 이름 + 수정/삭제), 접었다 펴는 "새 카테고리 추가".
// 삭제하면 이 카테고리를 쓰던 일정은 "카테고리 없음"이 됩니다(서버 DB 규칙).
const Panel = styled.div`
  display: grid;
  gap: var(--space-3);
  align-content: start;
  h2 {
    font-size: 1rem;
  }
  /* 줄 높이를 고정하고 목록 최대 높이 = 줄 높이 × 4로 계산합니다.
     4개까지는 모두 보이고 5개부터 목록(ul)만 스크롤됩니다. 아래 "+ 새 카테고리 추가"는 ul 밖이라 고정됩니다.
     (예전 240px는 줄 하나 약 40px 기준으로 6줄 높이와 같아서 6개까지 스크롤이 생기지 않았습니다) */
  --category-row-height: 2.5rem;
  --category-visible-rows: 4;
  ul {
    max-height: calc(var(--category-row-height) * var(--category-visible-rows));
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
    padding: 0;
    margin: 0;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    height: var(--category-row-height); /* border-box라 점선 1px도 이 높이 안에 들어갑니다. */
  }
  li + li {
    border-top: 1px dashed var(--color-border-strong);
  }
  /* 이름이 길어도 줄 높이가 바뀌지 않게 한 줄로 자릅니다(전체 이름은 title로 표시). */
  li .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* 수정 중인 줄은 입력칸·오류 문구가 들어가므로 높이를 고정하지 않습니다. */
  li.editing {
    flex-wrap: wrap;
    height: auto;
    min-height: var(--category-row-height);
    padding: var(--space-2) 0;
  }
  .dot {
    flex: none;
    width: 12px;
    height: 12px;
    border-radius: 50%;
  }
  .row {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }
  input[type='color'] {
    flex: none;
    width: 44px;
    padding: 2px;
  }
  .btn,
  .btn-primary {
    min-height: 34px;
    padding: 0 var(--space-3);
    font-size: 0.85rem;
  }
  /* 줄 안의 수정·삭제는 테두리 없는 글자 버튼 */
  .text-btn {
    padding: 2px var(--space-1);
    border: 0;
    background: none;
    color: var(--color-text-muted);
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
  }
  .text-btn:hover:not(:disabled) {
    color: var(--color-text);
    text-decoration: underline;
  }
  .text-btn.danger {
    color: var(--color-danger);
  }
  .text-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const NEW_COLOR = '#4f6bed';
const nameRules = {
  validate: (value: string) => (value.trim() ? true : '이름을 입력하세요.'),
  maxLength: { value: 40, message: '이름은 40자 이하로 입력하세요.' },
};

function EditRow({ category, onDone }: { category: Category; onDone: () => void }) {
  const client = useQueryClient();
  const form = useForm<CategoryInput>({ defaultValues: { name: category.name, color: category.color } });
  const save = useMutation({
    mutationFn: (input: CategoryInput) => categoryAPI.update(category.id, { name: input.name.trim(), color: input.color }),
    onSuccess: async () => {
      // 일정 칩의 색도 바뀌므로 일정 목록도 다시 불러옵니다.
      await Promise.all([
        client.invalidateQueries({ queryKey: ['categories'] }),
        client.invalidateQueries({ queryKey: ['events'] }),
      ]);
      onDone();
    },
  });
  return <li className="editing">
    <form className="row" style={{ flex: 1, display: 'flex' }} onSubmit={form.handleSubmit((input) => save.mutate(input))}>
      <input type="color" aria-label="색" {...form.register('color')} />
      <input aria-label="카테고리 이름" aria-invalid={!!form.formState.errors.name} {...form.register('name', nameRules)} />
      <button className="btn-primary" disabled={save.isPending}>{save.isPending ? '저장 중' : '저장'}</button>
      <button type="button" className="btn" onClick={onDone} disabled={save.isPending}>취소</button>
    </form>
    {(form.formState.errors.name || save.isError) && <small role="alert" style={{ flexBasis: '100%' }}>
      {form.formState.errors.name?.message ?? messageOf(save.error)}
    </small>}
  </li>;
}

export default function CategoryPanel() {
  const client = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [errorText, setErrorText] = useState('');
  const [adding, setAdding] = useState(false); // "새 카테고리 추가" 펼침 여부(기본 접힘)
  const categories = useQuery({ queryKey: ['categories'], queryFn: categoryAPI.list });
  const form = useForm<CategoryInput>({ defaultValues: { name: '', color: NEW_COLOR } });
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: ['categories'] }),
    client.invalidateQueries({ queryKey: ['events'] }),
  ]);
  const create = useMutation({
    mutationFn: (input: CategoryInput) => categoryAPI.create({ name: input.name.trim(), color: input.color }),
    onMutate: () => setErrorText(''),
    onSuccess: async () => {
      form.reset({ name: '', color: NEW_COLOR });
      setAdding(false); // 추가에 성공하면 다시 접습니다.
      await refresh();
    },
    onError: (error) => setErrorText(messageOf(error)),
  });
  const remove = useMutation({
    mutationFn: (id: number) => categoryAPI.remove(id),
    onMutate: () => setErrorText(''),
    onSuccess: async () => {
      toast.success('카테고리를 삭제했습니다.');
      await refresh();
    },
    // 409 등 서버가 거절한 이유를 그대로 보여줍니다.
    onError: (error) => setErrorText(`삭제 실패: ${messageOf(error)}`),
  });
  const list = categories.data?.data ?? [];
  return <Panel>
    <h2>카테고리</h2>
    {categories.isPending && <p className="subtle" role="status">불러오는 중...</p>}
    {categories.isError && <p role="alert">
      {messageOf(categories.error)} <button type="button" className="btn" onClick={() => void categories.refetch()}>다시 조회</button>
    </p>}
    {categories.isSuccess && (list.length === 0
      ? <p className="subtle">아직 카테고리가 없습니다. "+ 새 카테고리 추가"로 만드세요.</p>
      : <ul>{list.map((category) => editingId === category.id
        ? <EditRow key={category.id} category={category} onDone={() => setEditingId(null)} />
        : <li key={category.id}>
          <span className="dot" style={{ background: category.color }} aria-hidden="true" />
          <span className="name" title={category.name}>{category.name}</span>
          <button type="button" className="text-btn" disabled={remove.isPending} onClick={() => setEditingId(category.id)}>수정</button>
          <button type="button" className="text-btn danger" disabled={remove.isPending} onClick={() => {
            if (window.confirm(`'${category.name}' 카테고리를 삭제할까요? 이 카테고리를 쓰던 일정은 카테고리 없음이 됩니다.`)) {
              remove.mutate(category.id);
            }
          }}>삭제</button>
        </li>)}</ul>)}
    {errorText && <p role="alert">{errorText}</p>}
    {adding
      ? <form onSubmit={form.handleSubmit((input) => create.mutate(input))}>
        <label>새 카테고리
          <span className="row">
            <input type="color" aria-label="색" {...form.register('color')} />
            <input autoFocus placeholder="예: CoC, 단편, 캠페인" aria-invalid={!!form.formState.errors.name} {...form.register('name', nameRules)} />
          </span>
        </label>
        {form.formState.errors.name && <small role="alert">{form.formState.errors.name.message}</small>}
        <span className="row">
          <button className="btn-primary" disabled={create.isPending}>{create.isPending ? '추가 중...' : '추가'}</button>
          <button type="button" className="btn" disabled={create.isPending} onClick={() => {
            setAdding(false);
            form.reset({ name: '', color: NEW_COLOR });
          }}>접기</button>
        </span>
      </form>
      : <button type="button" className="btn" style={{ justifySelf: 'start' }} aria-expanded={false} onClick={() => setAdding(true)}>+ 새 카테고리 추가</button>}
  </Panel>;
}
