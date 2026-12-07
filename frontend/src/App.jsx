import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from './components/ui';
import AppLayout from './layouts/AppLayout';
import { GuestRoute, ProtectedRoute } from './routes/ProtectedRoute';

const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'));
const MyTasksPage = lazy(() => import('./pages/tasks/MyTasksPage'));
const TeamsPage = lazy(() => import('./pages/teams/TeamsPage'));
const TeamDetailPage = lazy(() => import('./pages/teams/TeamDetailPage'));
const ProjectsPage = lazy(() => import('./pages/projects/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./pages/projects/ProjectDetailPage'));
const NotificationsPage = lazy(() => import('./pages/notifications/NotificationsPage'));
const ActivityPage = lazy(() => import('./pages/activity/ActivityPage'));
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage'));

function Placeholder({ title }) { return <section className="content-card"><h1>{title}</h1><p>This route is not available.</p></section>; }

export default function App() {
  return <Suspense fallback={<LoadingState />}><Routes>
    <Route element={<GuestRoute />}><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} /></Route>
    <Route element={<ProtectedRoute />}><Route element={<AppLayout />}>
      <Route index element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/my-tasks" element={<MyTasksPage />} />
      <Route path="/teams" element={<TeamsPage />} />
      <Route path="/teams/:teamId" element={<TeamDetailPage />} />
      <Route path="/projects" element={<ProjectsPage />} />
      <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/activity" element={<ActivityPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Placeholder title="Page not found" />} />
    </Route></Route>
  </Routes></Suspense>;
}
