import Page from '../components/Page';

// 플레이 기록(임시 내용). 기록 목록·검색·타래 작성은 다음 단계에서 만듭니다.
export default function RecordsPage() {
  return <Page
    title="플레이 기록"
    subtitle="지나온 이야기와 중요한 순간을 검색하고 다시 읽어보세요."
    actions={<button type="button" className="btn-primary" disabled>+ 새 기록 작성</button>}
  >
    <section className="card notice">
      <p>세션별 기록 목록과 검색은 다음 단계에서 이 자리에 표시됩니다.</p>
    </section>
  </Page>;
}
