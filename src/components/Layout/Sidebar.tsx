import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthContext } from '../../context/AuthContext';
import {
  LayoutDashboard, ClipboardList, Package,
  Warehouse, ShoppingCart, FileBarChart, LogOut
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import toast from 'react-hot-toast';

// Définition des liens de navigation avec leur chemin, label, icône et rôles autorisés
const navItems = [
  { to: '/',          label: 'Dashboard',  icon: LayoutDashboard, roles: ['storekeeper', 'service_manager', 'user'] },
  { to: '/requests',  label: 'Demandes',   icon: ClipboardList,   roles: ['storekeeper', 'service_manager', 'user'] },
  { to: '/equipment', label: 'Matériels',  icon: Package,         roles: ['storekeeper'] },
  { to: '/inventory', label: 'Stock',      icon: Warehouse,       roles: ['storekeeper', 'service_manager'] },
  { to: '/orders',    label: 'Commandes',  icon: ShoppingCart,    roles: ['storekeeper', 'service_manager'] },
  { to: '/reports',   label: 'États',      icon: FileBarChart,    roles: ['storekeeper', 'service_manager'] },
];

const Sidebar: React.FC = () => {
  const { userProfile } = useAuthContext();

  const handleLogout = async () => {
    await signOut(auth);
    toast.success('Déconnexion réussie');
  };

  // Filtrer les liens selon le rôle de l'utilisateur connecté
  const filteredNavItems = navItems.filter(
    (item) => userProfile && item.roles.includes(userProfile.role)
  );

  return (
    <aside className="w-64 bg-slate-800 text-white flex flex-col">
      {/* Logo et nom de l'organisation */}
      <div className="p-5 border-b border-slate-700">
        <h1 className="text-xl font-bold text-white">GAMI</h1>
        <p className="text-xs text-slate-400 mt-1">Groupe ITS</p>
      </div>

      {/* Liens de navigation filtrés par rôle */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {filteredNavItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-700 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Informations de l'utilisateur connecté + bouton de déconnexion */}
      <div className="p-4 border-t border-slate-700">
        {userProfile && (
          <div className="mb-3">
            <p className="text-sm font-medium text-white">
              {userProfile.firstName} {userProfile.lastName}
            </p>
            <p className="text-xs text-slate-400 capitalize">{userProfile.role.replace('_', ' ')}</p>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 transition-colors"
        >
          <LogOut size={16} />
          Déconnexion
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;