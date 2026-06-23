import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import './App.css'
import { AuthProvider } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import ProtectedRoute from './components/Layout/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Requests from './pages/Requests';
import EquipmentPage from './pages/Equipment';
import Inventory from './pages/Inventory';
import Orders from './pages/Orders';
import Reports from './pages/Reports';
import SignUp from './pages/SignUp';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        {/* Notifications toast globales — positionnées en haut à droite */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              borderRadius: '8px',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />

          {/* Routes accessibles à tous les rôles */}
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/requests" element={<ProtectedRoute><Requests /></ProtectedRoute>} />

          {/* Route réservée au magasinier */}
          <Route
            path="/equipment"
            element={<ProtectedRoute allowedRoles={['storekeeper']}><EquipmentPage /></ProtectedRoute>}
          />

          {/* Routes réservées au magasinier et au chef de service */}
          <Route
            path="/inventory"
            element={<ProtectedRoute allowedRoles={['storekeeper', 'service_manager']}><Inventory /></ProtectedRoute>}
          />
          <Route
            path="/orders"
            element={<ProtectedRoute allowedRoles={['storekeeper', 'service_manager']}><Orders /></ProtectedRoute>}
          />
          <Route
            path="/reports"
            element={<ProtectedRoute allowedRoles={['storekeeper', 'service_manager']}><Reports /></ProtectedRoute>}
          />

          {/* Toute route inconnue redirige vers le dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
