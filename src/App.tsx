import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';

import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import AuthCallbackHandler from './components/AuthCallbackHandler';

// Layouts
import AppLayout from './components/AppLayout';
import PublicLayout from './components/PublicLayout';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import CalendarPage from './pages/CalendarPage';
import PollsPage from './pages/PollsPage';
import RecordsPage from './pages/RecordsPage';
import ProfilePage from './pages/ProfilePage';
import AdminUsersPage from './pages/AdminUsersPage';
import PublicProfilePage from './pages/PublicProfilePage';
import EventDetailPage from './pages/EventDetailPage';
import PollNewPage from './pages/PollNewPage';
import PollDetailPage from './pages/PollDetailPage';
import SharedPollPage from './pages/SharedPollPage';
import NotFound from './components/NotFound';

// Styles
import GlobalStyles from './styles/GlobalStyles';

// React Query Client 생성
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5분
      retry: 1,
    },
  },
});

function App() {
  // 외부 인증은 해시 없는 /auth/callback으로 복귀하므로 HashRouter를 만들기 전에 처리합니다.
  if (window.location.pathname === '/auth/callback') return <AuthCallbackHandler />;
  return (
    // AuthProvider가 조회 캐시를 사용하므로 QueryClientProvider 안에 배치합니다.
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
      <HashRouter>
        <GlobalStyles />
        <Routes>
          {/* 비로그인 화면: 사이드바 없는 상단바 레이아웃 (공유 조율 /p/:token, 공개 프로필 /u/:id 포함) */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<RegisterPage />} />
            <Route path="/u/:id" element={<PublicProfilePage />} />
            <Route path="/p/:token" element={<SharedPollPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          {/* 로그인 후 화면: 왼쪽 사이드바 레이아웃 */}
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/calendar" element={<ProtectedRoute><CalendarPage /></ProtectedRoute>} />
            {/* 일정 등록은 내 달력의 등록 패널로 합쳤습니다. 예전 주소는 등록 모드로 엽니다(:id보다 고정 경로가 우선). */}
            <Route path="/events/new" element={<Navigate to="/calendar?panel=create" replace />} />
            <Route path="/events/:id" element={<ProtectedRoute><EventDetailPage /></ProtectedRoute>} />
            <Route path="/polls" element={<ProtectedRoute><PollsPage /></ProtectedRoute>} />
            <Route path="/polls/new" element={<ProtectedRoute><PollNewPage /></ProtectedRoute>} />
            <Route path="/polls/:id" element={<ProtectedRoute><PollDetailPage /></ProtectedRoute>} />
            <Route path="/records" element={<ProtectedRoute><RecordsPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/admin/users" element={<AdminRoute><AdminUsersPage /></AdminRoute>} />
          </Route>
        </Routes>
        <ToastContainer
          position="bottom-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />
      </HashRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
