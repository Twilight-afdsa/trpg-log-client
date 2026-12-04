// 월 단위 조회에 쓰는 날짜 계산 함수입니다. 화면·브라우저와 무관한 순수 함수라 tests/에서 바로 검사합니다.
// month는 1~12(사람이 읽는 달)로 다룹니다. Date의 0~11과 헷갈리지 않게 함수 안에서만 바꿉니다.
export interface YearMonth { year: number; month: number }

const pad = (value: number) => String(value).padStart(2, '0');

// 해당 달의 첫날·마지막 날(YYYY-MM-DD). 서버 /api/events/public?from=&to=에 그대로 넣습니다.
export function monthRange({ year, month }: YearMonth): { from: string; to: string } {
  // Date.UTC(year, month, 0)은 "다음 달 0일" = 이번 달 마지막 날입니다. UTC로 계산해 시간대 영향을 없앱니다.
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { from: `${year}-${pad(month)}-01`, to: `${year}-${pad(month)}-${pad(lastDay)}` };
}

// delta달 앞·뒤의 연월. 12월 다음은 다음 해 1월입니다.
export function addMonths({ year, month }: YearMonth, delta: number): YearMonth {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12 + 12) % 12 + 1 };
}

export function yearMonthOf(date: Date): YearMonth {
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

// 날짜(YYYY-MM-DD)별로 묶습니다. 입력 순서(서버의 날짜·시각 정렬)를 그대로 유지합니다.
export function groupByDate<T extends { eventDate: string }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const list = groups.get(item.eventDate);
    if (list) list.push(item);
    else groups.set(item.eventDate, [item]);
  }
  return [...groups.entries()];
}
