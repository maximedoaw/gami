import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthContext } from '../../context/AuthContext';
import { SidebarProvider } from '../../context/SidebarContext';
import Loader from '../UI/Loader';
import Sidebar from './Sidebar';
import type { UserRole } from '../../types';
import Header from './Header';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[]; // Si omis, tous les rôles sont autorisés
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { currentUser, userProfile, loading } = useAuthContext();

  // Affiche un loader pendant la vérification de la session
  if (loading) return <Loader />;

  // Redirige vers la page de connexion si non authentifié
  if (!currentUser) return <Navigate to="/login" replace />;

  // Redirige vers le dashboard si le rôle n'est pas autorisé
  if (allowedRoles && userProfile && !allowedRoles.includes(userProfile.role)) {
    return <Navigate to="/" replace />;
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-slate-100 overflow-hidden">
        <Sidebar />
        <div className="flex flex-col flex-1 overflow-hidden min-w-0">
          <Header />
          <main className="flex-1 overflow-y-auto p-6">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default ProtectedRoute;