import { Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './context/AppContext';
import Background from './components/Background';
import Shell from './components/Shell';
import { Spinner } from './components/ui';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Board from './pages/Board';
import NewComplaint from './pages/NewComplaint';
import Detail from './pages/Detail';
import Users from './pages/Users';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const { user, loading } = useApp();
  return (
    <>
      <Background />
      {loading ? (
        <div className="boot">
          <Spinner />
        </div>
      ) : !user ? (
        <Login />
      ) : (
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Dashboard />} />
            <Route path="board" element={<Board />} />
            <Route path="new" element={user.role === 'staff' ? <Navigate to="/" replace /> : <NewComplaint />} />
            <Route path="complaint/:id" element={<Detail />} />
            <Route path="users" element={user.role === 'warden' ? <Users /> : <Navigate to="/" replace />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      )}
    </>
  );
}
