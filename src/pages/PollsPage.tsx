import Page from '../components/Page';

// 일정 조율(임시 내용). 조율 목록·만들기·응답표는 다음 단계에서 만듭니다.
export default function PollsPage() {
  return <Page
    title="일정 조율"
    subtitle="참여자의 응답을 비교하고 모두가 가능한 날짜를 찾으세요."
    actions={<button type="button" className="btn" disabled>+ 새 조율 만들기</button>}
  >
    <section className="card notice">
      <p>내 조율 목록과 날짜별 응답표는 다음 단계에서 이 자리에 표시됩니다.</p>
    </section>
  </Page>;
}
