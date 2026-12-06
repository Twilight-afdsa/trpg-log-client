# TRPG Log — 클라이언트

TRPG 플레이 **일정**, 함께할 날짜를 맞추는 **일정 조율**, 플레이 후의 **기록**을 하나의 흐름으로 관리하는 웹 서비스의 화면(React 앱)입니다.

> 8주차 실습 클라이언트 코드를 기반으로 만들었습니다.

- 배포: https://trpg-log-client.vercel.app
- API 서버: https://trpg-log-server.onrender.com
- 서버 저장소: https://github.com/Twilight-afdsa/trpg-log-server

## 주요 기능

| 기능 | 내용 |
| --- | --- |
| 달력·일정 등록 | 월간 달력에서 칸을 눌러 날짜를 고르고 등록합니다. 날짜 1개는 단일, 2개 이상은 일괄, 반복을 켜면 매주·격주 반복 등록이 됩니다. 일정 상세에서 수정·상태 변경(예정/진행 중/완료)·삭제를 하고, 반복 일정은 이 회차만·이후 회차·전체 중 골라 수정합니다. |
| 카테고리 | 달력 오른쪽 패널에서 이름·색으로 만들고 수정·삭제합니다. 삭제하면 그 카테고리를 쓰던 일정은 "카테고리 없음"이 됩니다. |
| 일정 조율 | 기간(최대 93일)과 참여자 이름으로 조율을 만들고 공유 링크(`/p/:token`)를 보냅니다. 참여자는 로그인 없이 이름을 고르고 달력에서 안 되는 날을 눌러 기간 전체를 한 번에 응답합니다(가능/불가능/미정, 메모). 로그인한 회원은 이름을 자기 계정에 연결할 수 있습니다. 주최자는 공통 가능일 달력과 참여자 표를 보고 날짜를 골라 확정하면, 고른 날짜마다 일정이 만들어집니다. |
| 세션 | 한 팀이 한 시나리오를 진행하는 단위입니다. 기록 화면에서 만들고(제목·룰·시나리오·카테고리) 종료할 수 있습니다. |
| 플레이 기록 | 세션이나 일정(하나 이상)에 연결해 본문을 씁니다. 공개 범위는 공개 / 비밀번호 보호 / 비공개입니다. 검색·세션 필터·정렬, 보기·수정·삭제를 지원하고, 일정 상세에서 "이 일정의 기록 쓰기"로 바로 갈 수 있습니다. |
| 공개 프로필 | `/u/:id`를 로그인 없이 볼 수 있습니다. 공개 일정과 그 일정에 연결된 공개 기록을 보여 주고, 비밀번호 보호 기록은 비밀번호를 넣어 엽니다. |
| 대시보드 | 이번 달 플레이(이번 달 완료 일정 수), 조율 중(진행 중인 내 조율 수), 작성할 기록(최근 92일 완료 일정 중 기록이 없는 수)을 보여 줍니다. |
| 로그인 | 이메일·비밀번호, Google, 네이버(Supabase Custom OIDC `custom:naver`). 어느 방식이든 같은 서버 프로필과 권한을 씁니다. |
| 내 프로필 | 이름·주 룰·플레이 역할·플랫폼·소개·공개 여부 수정, 비밀번호 변경, 계정 비활성화 |

### 권한

| 사용자 | 할 수 있는 것 |
| --- | --- |
| 비회원 | 소개 화면, 로그인·가입, 공개 프로필 보기, 공유 링크로 조율 응답 |
| 일반 사용자(`user`) | 위 기능 + 내 달력·일정·카테고리·조율·세션·기록·프로필 (본인 데이터만) |
| 관리자(`admin`) | 위 기능 + 사용자 관리(역할 변경, 계정 활성·비활성) |

화면의 메뉴 표시와 별개로, 실제 권한은 서버가 로그인 토큰과 프로필 역할로 검사합니다.

## 기술 스택

| 구분 | 사용 |
| --- | --- |
| 화면 | React 19, TypeScript, Vite 7 (`@vitejs/plugin-react-swc`) |
| 주소 | React Router 7 (`HashRouter`) |
| 서버 데이터 | TanStack React Query 5, axios |
| 폼 | react-hook-form |
| 스타일 | Emotion (`@emotion/styled`) |
| 알림·아이콘 | react-toastify, react-icons, react-spinners |
| 로그인 | `@supabase/supabase-js` (Supabase Auth) |
| 검사 | ESLint 9 + typescript-eslint, `tsx --test` |
| 배포 | Vercel (`vercel.json`에서 모든 경로를 `index.html`로 rewrite) |

## 화면 경로

`HashRouter`를 쓰므로 실제 주소는 `/#/calendar`처럼 `#` 뒤에 붙습니다. 소셜 로그인 복귀 주소 `/auth/callback`만 `#` 없이 처리합니다.

| 경로 | 화면 | 접근 |
| --- | --- | --- |
| `/` | 소개 | 누구나 |
| `/login`, `/signup` | 로그인, 회원가입 | 누구나 |
| `/u/:id` | 공개 프로필 | 누구나 |
| `/p/:token` | 공유 링크 조율 응답 | 누구나 |
| `/dashboard` | 대시보드 | 로그인 |
| `/calendar` | 내 달력(보기·일정 등록·카테고리). `?panel=create`면 등록 모드 | 로그인 |
| `/events/new` | `/calendar?panel=create`로 이동 | 로그인 |
| `/events/:id` | 일정 상세·수정 | 로그인 |
| `/polls`, `/polls/new`, `/polls/:id` | 조율 목록, 만들기, 상세·확정 | 로그인 |
| `/records` | 세션·플레이 기록. `?new=1&event=ID`면 그 일정으로 새 기록 | 로그인 |
| `/profile` | 내 프로필 | 로그인 |
| `/admin/users` | 사용자 관리 | 관리자 |
| 그 밖 | 404 | 누구나 |

## 환경변수

`.env.example`을 복사해 `.env.local`을 만들고 값을 채웁니다. `.env.local`은 Git에 올리지 않습니다. Vercel에는 같은 이름으로 등록합니다.

| 이름 | 설명 |
| --- | --- |
| `VITE_API_BASE_URL` | API 서버 주소(끝의 `/`와 `/api` 없이) |
| `VITE_SUPABASE_URL` | Supabase 프로젝트 주소 |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase Publishable key(브라우저용 공개 키) |

`VITE_`로 시작하는 값은 빌드 결과에 그대로 들어가 브라우저에서 보이므로, 서버용 Secret key는 넣지 않습니다.

## 실행 방법

Node.js 24.x가 필요합니다. `client/` 폴더에서:

```bash
npm ci --include=dev
npm run dev        # http://127.0.0.1:5173 으로 엽니다
```

로그인 복귀 주소와 서버 CORS 설정이 `http://127.0.0.1:5173` 기준이므로 `localhost`와 섞어 쓰지 않습니다. 서버(`http://localhost:3000`)를 함께 실행해야 데이터가 보입니다.

## 검사 스크립트

`client/` 폴더에서:

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run typecheck` | `tsc -b` 타입 검사 |
| `npm run lint` | ESLint 검사 |
| `npm test` | `tests/*.test.ts`를 `tsx --test`로 실행(달력·조율·기록·대시보드 계산 등 `src/utils`의 순수 함수) |
| `npm run build` | 타입 검사 후 `dist/` 생성 |
| `npm run preview` | 빌드 결과 미리 보기 |

## 폴더 구조

```text
public/            # robots.txt (검색·AI 수집기에 Disallow 요청)
src/
├── App.tsx        # 라우트, React Query·로그인 Provider
├── pages/         # 화면 단위 컴포넌트
├── components/    # 달력, 폼, 패널, 레이아웃, 로그인 보호 라우트
├── contexts/      # AuthContext (로그인 상태·내 프로필)
├── services/      # api.ts(업무 API), authApi.ts(로그인), http.ts(axios 인스턴스)
├── config/        # Supabase 클라이언트
├── utils/         # 날짜·조율·기록·대시보드 계산 등 순수 함수
├── types/         # API 타입
└── styles/        # 전역 스타일
tests/             # utils 단위 테스트
```

## 알려진 제한

- API 서버가 Render 무료 인스턴스라, 한동안 사용이 없으면 첫 요청에 약 50초가 걸릴 수 있습니다.
- 네이버 로그인은 네이버 앱이 "개발 중" 상태라 네이버 Developers에 등록된 계정만 로그인할 수 있습니다.
- 회원가입 이메일 인증 메일은 아직 보내지 않습니다.
