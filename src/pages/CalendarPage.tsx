import Page from '../components/Page';

// 내 달력(임시 내용). 월간 달력·여러 날짜 선택·반복 등록은 다음 단계에서 만듭니다.
export default function CalendarPage() {
  return <Page
    title="내 달력"
    subtitle="세션 일정을 월 단위로 보고, 여러 날짜를 한 번에 등록하세요."
    actions={<button type="button" className="btn-primary" disabled>+ 일정 등록</button>}
  >
    <section className="card notice">
      <p>월간 달력은 다음 단계에서 이 자리에 표시됩니다.</p>
    </section>
  </Page>;
}
