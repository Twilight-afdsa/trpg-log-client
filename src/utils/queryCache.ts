// 로그인 사용자가 바뀔 때 조회 캐시를 비울지 정합니다.
// 이전 사용자가 있었고(로그아웃·계정 전환) 다음 사용자와 다를 때만 비웁니다.
// 처음 세션을 복원할 때(undefined → id)는 비우지 않습니다. 비우면 이미 시작한 공개 조회 결과가 사라집니다.
export function shouldClearQueryCache(previousUserId: string | undefined, nextUserId: string | undefined): boolean {
  return previousUserId !== undefined && previousUserId !== nextUserId;
}
