import { useState } from 'react';
import styled from '@emotion/styled';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { categoryAPI } from '../services/api';
import { messageOf } from '../utils/errorMessage';
import type { Category, CategoryInput } from '../types';

// 달력 옆 카테고리 패널: 목록(색 점 + 이름), 추가, 수정, 삭제.
// 삭제하면 이 카테고리를 쓰던 일정은 "카테고리 없음"이 됩니다(서버 DB 규칙).
const Panel = styled.aside`
  display: grid;
  gap: var(--space-4);
  align-content: start;
  h2 {
    font-size: 1rem;
  }
  ul {
    display: grid;
    gap: var(--space-2);
    list-style: none;
    padding: 0;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  li .name {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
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
  return <li>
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
  return <Panel className="card">
    <h2>카테고리</h2>
    {categories.isPending && <p className="subtle" role="status">불러오는 중...</p>}
    {categories.isError && <p role="alert">
      {messageOf(categories.error)} <button type="button" className="btn" onClick={() => void categories.refetch()}>다시 조회</button>
    </p>}
    {categories.isSuccess && (list.length === 0
      ? <p className="subtle">아직 카테고리가 없습니다. 아래에서 추가하세요.</p>
      : <ul>{list.map((category) => editingId === category.id
        ? <EditRow key={category.id} category={category} onDone={() => setEditingId(null)} />
        : <li key={category.id}>
          <span className="dot" style={{ background: category.color }} aria-hidden="true" />
          <span className="name">{category.name}</span>
          <button type="button" className="btn" disabled={remove.isPending} onClick={() => setEditingId(category.id)}>수정</button>
          <button type="button" className="btn" disabled={remove.isPending} onClick={() => {
            if (window.confirm(`'${category.name}' 카테고리를 삭제할까요? 이 카테고리를 쓰던 일정은 카테고리 없음이 됩니다.`)) {
              remove.mutate(category.id);
            }
          }}>삭제</button>
        </li>)}</ul>)}
    {errorText && <p role="alert">{errorText}</p>}
    <form onSubmit={form.handleSubmit((input) => create.mutate(input))}>
      <label>새 카테고리
        <span className="row">
          <input type="color" aria-label="색" {...form.register('color')} />
          <input placeholder="예: CoC, 단편, 캠페인" aria-invalid={!!form.formState.errors.name} {...form.register('name', nameRules)} />
        </span>
      </label>
      {form.formState.errors.name && <small role="alert">{form.formState.errors.name.message}</small>}
      <button className="btn-primary" disabled={create.isPending}>{create.isPending ? '추가 중...' : '추가'}</button>
    </form>
  </Panel>;
}
