/** @jsxImportSource @emotion/react */
import { Global, css } from '@emotion/react';

// 기본 HTML 요소(링크·제목·폼·표)의 모양입니다. 색·글자·모서리는 styles/theme.css의 디자인 토큰을 씁니다.
const GlobalStyles = () => (
  <Global
    styles={css`
      a {
        color: inherit;
        text-decoration: none;
      }
      ul,
      ol {
        list-style: none;
      }
      h1,
      h2,
      h3 {
        color: var(--color-text);
        font-weight: var(--font-weight-heading);
        line-height: var(--line-height-heading);
        letter-spacing: var(--letter-spacing-heading);
        word-break: keep-all;
      }
      h1 {
        font-size: var(--font-size-2xl);
      }
      h2 {
        font-size: var(--font-size-xl);
      }
      h3 {
        font-size: var(--font-size-lg);
        font-weight: 700;
      }
      img {
        max-width: 100%;
      }

      /* 폼 */
      form {
        display: grid;
        gap: var(--space-3);
      }
      label {
        display: grid;
        gap: var(--space-1);
        font-size: var(--font-size-sm);
        font-weight: 600;
        color: var(--color-text);
      }
      input,
      select,
      textarea {
        width: 100%;
        min-height: 42px;
        padding: var(--space-2) var(--space-3);
        border: 1px solid var(--color-border-strong);
        border-radius: var(--radius-md);
        background: var(--color-surface);
        color: var(--color-text);
        font: inherit;
        font-weight: 400;
        transition: border-color var(--duration-fast);
      }
      input:hover,
      select:hover,
      textarea:hover {
        border-color: var(--color-text-subtle);
      }
      input:focus-visible,
      select:focus-visible,
      textarea:focus-visible,
      button:focus-visible,
      a:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 2px;
      }
      button {
        font: inherit;
      }

      /* 표 */
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th,
      td {
        padding: var(--space-3);
        border-bottom: 1px solid var(--color-border);
        text-align: left;
        vertical-align: middle;
      }
      th {
        color: var(--color-text-muted);
        font-size: var(--font-size-sm);
        font-weight: 600;
        background: var(--color-surface-muted);
      }
    `}
  />
);

export default GlobalStyles;
