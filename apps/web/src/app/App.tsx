import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from '../components/layout/AppLayout';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { DetailPage } from '../features/requests/pages/DetailPage';
import { ListPage } from '../features/requests/pages/ListPage';
import { NewRequestPage } from '../features/requests/pages/NewRequestPage';
import { GuestOnly, RequireAuth, RequireHomeowner } from './guards';

export function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/requests" element={<ListPage />} />
          <Route element={<RequireHomeowner />}>
            <Route path="/requests/new" element={<NewRequestPage />} />
          </Route>
          <Route path="/requests/:id" element={<DetailPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/requests" replace />} />
    </Routes>
  );
}
