import styled from '@emotion/styled';

// 일정 등록·수정 폼 카드. 입력칸 두 개를 한 줄에 두는 .field-row와 체크박스 줄(.check)을 정합니다.
const FormCard = styled.section`
  form {
    max-width: 640px;
  }
  form > button,
  .actions {
    justify-self: start;
  }
  .actions {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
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
  label.check input,
  .modes input {
    width: auto;
    min-height: 0;
  }
  .modes {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
    border: 0;
    padding: 0;
    margin: 0;
  }
  .modes legend {
    margin-bottom: var(--space-2);
    font-size: 0.9rem;
    font-weight: 600;
  }
  .modes label {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    font-weight: 500;
    cursor: pointer;
  }
  .modes label:has(input:checked) {
    border-color: var(--color-primary);
    background: var(--color-badge-bg);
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
  @media (max-width: 700px) {
    .field-row {
      grid-template-columns: 1fr;
    }
  }
`;
export default FormCard;
