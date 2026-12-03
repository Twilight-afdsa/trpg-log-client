import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <section className="card notice" style={{ maxWidth: 480, margin: 'var(--space-7) auto', display: 'grid', gap: 'var(--space-3)' }}>
      <span className="badge" style={{ justifySelf: 'center' }}>404</span>
      <h1>페이지를 찾을 수 없습니다</h1>
      <p>주소가 바뀌었거나 없는 페이지입니다.</p>
      <p><Link className="btn-primary" to="/">처음 화면으로</Link></p>
    </section>
  );
}

export default NotFound;
