// 플랫폼 입력(쉼표로 구분한 글자) ↔ 배열 변환과 검사입니다. 서버 stringListField와 같은 한도를 씁니다.
export const MAX_PLATFORMS = 10;
export const MAX_PLATFORM_LENGTH = 40;

// "Discord, 롤20 ,, discord" → ["Discord", "롤20", "discord"]: 앞뒤 공백 제거, 빈 칸 제외, 완전히 같은 값은 한 번만.
export function parsePlatforms(text: string): string[] {
  return [...new Set(text.split(',').map((item) => item.trim()).filter(Boolean))];
}

export function formatPlatforms(platforms: readonly string[]): string {
  return platforms.join(', ');
}

// 올바르면 true, 아니면 화면에 보여줄 오류 문구(react-hook-form validate 형식).
export function validatePlatforms(text: string): true | string {
  const list = parsePlatforms(text);
  if (list.length > MAX_PLATFORMS) return `플랫폼은 최대 ${MAX_PLATFORMS}개까지 입력할 수 있습니다.`;
  const long = list.find((item) => item.length > MAX_PLATFORM_LENGTH);
  if (long) return `플랫폼 이름은 각각 ${MAX_PLATFORM_LENGTH}자 이하여야 합니다: ${long.slice(0, 10)}...`;
  return true;
}
