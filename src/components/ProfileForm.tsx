import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { authAPIService } from '../services/authApi';
import { messageOf } from '../utils/errorMessage';
import { formatPlatforms, parsePlatforms, validatePlatforms } from '../utils/platforms';
import type { AppUser } from '../types/auth';

// 화면 입력값. platforms는 쉼표로 구분한 글자로 받고 저장할 때 배열로 바꿉니다.
interface ProfileInput {
  name: string;
  avatar: string;
  mainRule: string;
  playRole: AppUser['playRole'];
  platforms: string;
  bio: string;
  isPublic: boolean;
}
interface PasswordInput { currentPassword: string; password: string; confirmation: string }
type Notice = { kind: 'success' | 'error'; text: string } | null;

const formValues = (user: AppUser | null): ProfileInput => ({
  name: user?.name ?? '',
  avatar: user?.avatar ?? '',
  mainRule: user?.mainRule ?? '',
  playRole: user?.playRole ?? 'both',
  platforms: formatPlatforms(user?.platforms ?? []),
  bio: user?.bio ?? '',
  isPublic: user?.isPublic ?? false,
});

export default function ProfileForm() {
  const { user, checkAuthStatus, logout } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [profileNotice, setProfileNotice] = useState<Notice>(null);
  const [copied, setCopied] = useState('');
  const [deactivating, setDeactivating] = useState(false);
  const profile = useForm<ProfileInput>({ defaultValues: formValues(user) });
  const password = useForm<PasswordInput>();
  const busy = profile.formState.isSubmitting || password.formState.isSubmitting || deactivating;
  const errors = profile.formState.errors;
  // 공개 주소는 저장된 값(user.isPublic) 기준으로 보여줍니다. HashRouter라 # 뒤에 경로가 옵니다.
  const publicUrl = user ? `${window.location.origin}/#/u/${user.id}` : '';
  return <section>
    <h3>프로필 수정</h3>
    <form noValidate onSubmit={profile.handleSubmit(async (input) => {
      try {
        setProfileNotice(null);
        await authAPIService.updateProfile({
          name: input.name.trim(),
          avatar: input.avatar.trim(),
          mainRule: input.mainRule.trim(),
          playRole: input.playRole,
          platforms: parsePlatforms(input.platforms),
          bio: input.bio.trim(),
          isPublic: input.isPublic,
        });
        const updated = await checkAuthStatus();
        profile.reset(formValues(updated));
        setProfileNotice({ kind: 'success', text: '프로필을 저장했습니다.' });
      } catch (error) { setProfileNotice({ kind: 'error', text: messageOf(error) }); }
    })}>
      <label>이름
        <input aria-invalid={!!errors.name} {...profile.register('name', {
          validate: (value) => (value.trim() ? true : '이름을 입력하세요.'),
          maxLength: { value: 80, message: '이름은 80자 이하로 입력하세요.' },
        })} />
      </label>
      {errors.name && <small role="alert">{errors.name.message}</small>}
      <label>프로필 이미지 URL
        <input type="url" placeholder="https://... (선택)" aria-invalid={!!errors.avatar} {...profile.register('avatar', {
          pattern: { value: /^(https?:\/\/\S+)?$/, message: 'http:// 또는 https://로 시작하는 주소를 입력하세요.' },
        })} />
      </label>
      {errors.avatar && <small role="alert">{errors.avatar.message}</small>}
      <label>주력 룰
        <input placeholder="예: CoC 7판, D&D 5e" aria-invalid={!!errors.mainRule} {...profile.register('mainRule', {
          maxLength: { value: 100, message: '주력 룰은 100자 이하로 입력하세요.' },
        })} />
      </label>
      {errors.mainRule && <small role="alert">{errors.mainRule.message}</small>}
      <label>주로 맡는 역할
        <select {...profile.register('playRole')}>
          <option value="gm">GM(진행자)</option>
          <option value="pl">PL(플레이어)</option>
          <option value="both">GM·PL 모두</option>
        </select>
      </label>
      <label>플랫폼
        <input placeholder="쉼표로 구분 (예: Discord, Roll20, 오프라인)" aria-invalid={!!errors.platforms}
          {...profile.register('platforms', { validate: validatePlatforms })} />
      </label>
      {errors.platforms
        ? <small role="alert">{errors.platforms.message}</small>
        : <small className="subtle">최대 10개, 각 40자 이하</small>}
      <label>소개
        <textarea rows={5} aria-invalid={!!errors.bio} {...profile.register('bio', {
          maxLength: { value: 2000, message: '소개는 2000자 이하로 입력하세요.' },
        })} />
      </label>
      {errors.bio && <small role="alert">{errors.bio.message}</small>}
      <label className="check">
        <input type="checkbox" {...profile.register('isPublic')} />
        프로필 공개 (비회원도 내 프로필과 공개 일정을 볼 수 있습니다)
      </label>
      <button className="btn-primary" disabled={busy}>
        {profile.formState.isSubmitting ? '저장 중...' : '프로필 저장'}
      </button>
      {profileNotice && <p role={profileNotice.kind === 'error' ? 'alert' : 'status'}>{profileNotice.text}</p>}
    </form>
    {user?.isPublic && <div className="public-link">
      <strong>내 공개 프로필 주소</strong>
      <div>
        <input readOnly value={publicUrl} aria-label="내 공개 프로필 주소" onFocus={(event) => event.currentTarget.select()} />
        <button type="button" className="btn" onClick={() => {
          void navigator.clipboard.writeText(publicUrl).then(
            () => setCopied('주소를 복사했습니다.'),
            () => setCopied('복사하지 못했습니다. 주소를 직접 선택해 복사하세요.'),
          );
        }}>복사</button>
      </div>
      {copied && <small role="status">{copied}</small>}
    </div>}
    {(user?.provider === 'email' || user?.provider === 'local') && <>
      <h3>이메일 계정 비밀번호 변경</h3>
      <form onSubmit={password.handleSubmit(async (input) => {
        if (input.password !== input.confirmation) { setMessage('새 비밀번호 확인이 일치하지 않습니다.'); return; }
        try {
          await authAPIService.changePassword(input.currentPassword, input.password);
          password.reset();
          setMessage('비밀번호를 변경했습니다. 다음 로그인부터 새 비밀번호를 사용하세요.');
        } catch (error) { setMessage(messageOf(error)); }
      })}>
        <label>현재 비밀번호<input type="password" required autoComplete="current-password" {...password.register('currentPassword')} /></label>
        <label>새 비밀번호<input type="password" required minLength={8} autoComplete="new-password" {...password.register('password')} /></label>
        <label>새 비밀번호 확인<input type="password" required minLength={8} autoComplete="new-password" {...password.register('confirmation')} /></label>
        <button className="btn-primary" disabled={busy}>비밀번호 변경</button>
      </form>
    </>}
    <h3>계정 비활성화</h3>
    <p className="muted">서비스 접근이 차단됩니다. 세션·일정·기록은 남지만 다시 로그인할 수 없습니다. Supabase Auth 계정 자체를 삭제하는 작업과 구분합니다.</p>
    <button className="btn" disabled={busy} onClick={() => {
      if (!window.confirm('이 서비스의 계정을 비활성화할까요? 이후 보호 API를 사용할 수 없습니다.')) return;
      setDeactivating(true);
      void (async () => {
        try {
          await authAPIService.deactivateAccount();
          await logout();
          navigate('/login', { replace: true });
        } catch (error) { setMessage(messageOf(error)); }
        finally { setDeactivating(false); }
      })();
    }}>계정 비활성화</button>
    {message && <p role="status">{message}</p>}
  </section>;
}
