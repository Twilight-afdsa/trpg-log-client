export type UserType = 'user' | 'admin';
export type SocialProvider = 'google' | 'custom:naver';
export interface AppUser {
  id: string;
  email: string | null;
  name: string;
  avatar: string | null;
  provider: string;
  userType: UserType;
  isActive: boolean;
  // 프로필 확장(F20)
  mainRule: string;
  playRole: 'gm' | 'pl' | 'both';
  platforms: string[];
  bio: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}
// PUT /api/users/profile 본문. 모든 필드는 선택이며 보낸 것만 저장됩니다.
export interface ProfileUpdateInput {
  name?: string;
  avatar?: string;
  mainRule?: string;
  playRole?: AppUser['playRole'];
  platforms?: string[];
  bio?: string;
  isPublic?: boolean;
}
export interface Credentials { email: string; password: string }
export interface SignUpInput extends Credentials { name: string }
export interface AuthResult {
  success: boolean;
  message: string;
  needsConfirmation?: boolean;
}
export interface ProviderState {
  email: { provider: 'email'; enabled: boolean };
  google: { provider: 'google'; enabled: boolean };
  naver: { provider: 'custom:naver'; enabled: boolean };
}
