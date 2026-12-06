import type { ReactNode } from 'react';
import styled from '@emotion/styled';
import PollCalendar from './PollCalendar';
import { commonDays, memoText, respondedMemberIds } from '../utils/polls';
import type { PollMember, PollParts } from '../types';

// 공통 가능일 달력 + 참여자 표(참여자 / 상태 / 메모, 주최자 상세·공유 페이지 공용).
// 공통 가능일은 "응답한 참여자"만 기준입니다. 아직 응답하지 않은 사람 수는 따로 보여 줍니다.
// onToggleSelect가 있으면 날짜 칸을 눌러 확정할 날짜를 고를 수 있습니다(주최자 상세).
// memoCell이 참여자에 대해 내용을 돌려주면 그 칸을 대신 그립니다(공유 페이지에서 내 줄만 메모 입력란). 없으면 읽기 전용입니다.
const Table = styled.table`
  width: 100%;
  margin-top: var(--space-4);
  border-collapse: collapse;
  th,
  td {
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--color-border);
    text-align: left;
  }
  th {
    font-size: 0.8rem;
    color: var(--color-text-muted);
  }
  /* 메모는 본문처럼: 내 줄이 굵게 강조돼도 메모 칸만은 보통 굵기, 본문보다 한 단계 작게 */
  td.memo {
    min-width: 12rem;
    font-size: 0.9rem;
    font-weight: 400;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  td.memo textarea {
    width: 100%;
    min-width: 14rem;
    min-height: 0;
    padding: var(--space-1) var(--space-2);
    resize: vertical;
    font-size: inherit;
    font-weight: 400;
    line-height: inherit;
  }
  td.memo small {
    display: block;
    font-size: 0.8rem;
    font-weight: 400;
  }
  td.empty {
    color: var(--color-text-subtle);
  }
  .done {
    background: var(--color-primary);
    color: var(--color-on-primary);
  }
`;

export default function PollSummary({ parts, highlightMemberId, selectedIds, onToggleSelect, memoCell, tableNote }: {
  parts: PollParts;
  memoCell?: (member: PollMember) => ReactNode | undefined;
  tableNote?: ReactNode;
  highlightMemberId?: number | null;
  selectedIds?: ReadonlySet<number>;
  onToggleSelect?: (dateId: number) => void;
}) {
  const { days, respondedCount, noAnswerCount } = commonDays(parts.dates, parts.members, parts.responses);
  const responded = respondedMemberIds(parts.responses);
  const allCount = [...days.values()].filter((day) => day.level === 'all').length;

  return <div>
    <p style={{ marginBottom: 'var(--space-3)' }}>
      <strong>공통 가능일 {allCount}일</strong>
      <span className="subtle"> · 응답 {respondedCount}명 · </span>
      <strong style={{ color: noAnswerCount ? 'var(--color-danger)' : undefined }}>미응답 {noAnswerCount}명</strong>
      {respondedCount === 0 && <span className="subtle"> · 아직 응답한 참여자가 없습니다.</span>}
    </p>
    <PollCalendar
      dates={parts.dates}
      onCellClick={onToggleSelect}
      cellOf={(id) => {
        const day = days.get(id);
        const base = day?.level === 'all' ? 'all' : day?.level === 'maybe' ? 'maybe-all' : '';
        const selected = selectedIds?.has(id) ? ' selected' : '';
        const text = !day || respondedCount === 0 ? '' : day.level === 'all' ? '모두 가능' : `가능 ${day.yes}/${respondedCount}`;
        return {
          className: base + selected,
          text,
          title: day ? `가능 ${day.yes} · 미정 ${day.maybe} · 불가 ${day.no} · 미응답 ${noAnswerCount}` : undefined,
        };
      }}
      legend={<>
        <span><i style={{ background: 'var(--color-common-soft)', border: '2px solid var(--color-common)' }} />응답한 모두 가능</span>
        <span><i style={{ border: '1px dashed var(--color-common)' }} />미정 섞임</span>
        {onToggleSelect && <span><i style={{ outline: '3px solid var(--color-primary)' }} />확정할 날짜</span>}
      </>}
    />
    {tableNote && <p className="subtle" style={{ marginTop: 'var(--space-4)' }}>{tableNote}</p>}
    <div style={{ overflowX: 'auto' }}>
      <Table>
        <thead><tr><th>참여자</th><th>상태</th><th>메모</th></tr></thead>
        <tbody>{parts.members.map((member) => {
          const did = responded.has(member.id);
          const memo = memoText(member.memo);
          const editor = memoCell?.(member);
          return <tr key={member.id} style={member.id === highlightMemberId ? { fontWeight: 700 } : undefined}>
            <td>{member.name}{member.claimed && <> <span className="badge">회원</span></>}</td>
            <td><span className={did ? 'badge done' : 'badge'}>{did ? '응답함' : '미응답'}</span></td>
            {editor !== undefined
              ? <td className="memo">{editor}</td>
              : <td className={memo === '-' ? 'memo empty' : 'memo'}>{memo}</td>}
          </tr>;
        })}</tbody>
      </Table>
    </div>
  </div>;
}
