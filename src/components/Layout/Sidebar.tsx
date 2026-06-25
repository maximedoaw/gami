import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuthContext } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import {
  LayoutDashboard, ClipboardList, Package,
  Warehouse, ShoppingCart, FileBarChart, LogOut,
  ChevronLeft, ChevronRight, X,
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import toast from 'react-hot-toast';

// DÃ©finition des liens de navigation avec leur chemin, label, icÃ´ne et rÃ´les autorisÃ©s
const navItems = [
  { to: '/',          label: 'Dashboard',  icon: LayoutDashboard, roles: ['storekeeper', 'service_manager', 'user'], paginated: false },
  { to: '/requests',  label: 'Demandes',   icon: ClipboardList,   roles: ['storekeeper', 'service_manager', 'user'], paginated: true },
  { to: '/equipment', label: 'MatÃ©riels',  icon: Package,         roles: ['storekeeper'], paginated: true },
  { to: '/inventory', label: 'Stock',      icon: Warehouse,       roles: ['storekeeper', 'service_manager'], paginated: true },
  { to: '/orders',    label: 'Commandes',  icon: ShoppingCart,    roles: ['storekeeper', 'service_manager'], paginated: true },
  { to: '/reports',   label: 'États',      icon: FileBarChart,    roles: ['storekeeper', 'service_manager'], paginated: true },
];

const Sidebar: React.FC = () => {
  const { userProfile } = useAuthContext();
  const { isOpen, toggle, close } = useSidebar();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    toast.success('Déconnexion réussie');
    navigate('/login');
  };

  // Filtrer les liens selon le rÃ´le de l'utilisateur connectÃ©
  const filteredNavItems = navItems.filter(
    (item) => userProfile && item.roles.includes(userProfile.role)
  );

  return (
    <>
      {/* â”€â”€ Overlay mobile (clique pour fermer) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-20 md:hidden"
          onClick={close}
        />
      )}

      {/* â”€â”€ Sidebar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <aside
        className={`
          fixed md:relative z-30 md:z-auto
          h-full flex flex-col
          bg-slate-800 text-white
          transition-all duration-300 ease-in-out
          ${isOpen ? 'w-64 translate-x-0' : 'w-0 md:w-16 -translate-x-full md:translate-x-0'}
          overflow-hidden shrink-0
        `}
      >
        {/* â”€â”€ Header sidebar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div className="flex items-center justify-between px-4 py-5 border-b border-slate-700 min-w-max">
          {isOpen && (
            <div>
              <h1 className="text-xl font-bold text-white">GAMI</h1>
              <p className="text-xs text-slate-400 mt-0.5">Groupe ITS</p>
            </div>
          )}
          {/* Bouton toggle */}
          <button
            onClick={toggle}
            className={`p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors ${!isOpen ? 'mx-auto' : ''}`}
            title={isOpen ? 'RÃ©duire la sidebar' : 'Ouvrir la sidebar'}
          >
            {isOpen
              ? <><ChevronLeft size={18} className="hidden md:block" /><X size={18} className="md:hidden" /></>
              : <ChevronRight size={18} />
            }
          </button>
        </div>

        {/* â”€â”€ Navigation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-hidden min-w-max">
          {filteredNavItems.map(({ to, label, icon: Icon, paginated }) => (
            <NavLink
              key={to}
              to={paginated ? `${to}?page=1&pageSize=5` : to}
              end={to === '/'}
              onClick={() => { if (window.innerWidth < 768) close(); }}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                }`
              }
            >
              <Icon size={18} className="shrink-0" />
              {isOpen && <span className="whitespace-nowrap">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* â”€â”€ Pied de sidebar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div className="p-4 border-t border-slate-700 min-w-max">
          {isOpen && userProfile && (
            <div className="mb-3">
              <p className="text-sm font-medium text-white">
                {userProfile.firstName} {userProfile.lastName}
              </p>
              <p className="text-xs text-slate-400 capitalize">{userProfile.role.replace('_', ' ')}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className={`flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 transition-colors ${!isOpen ? 'justify-center' : ''}`}
            title="Déconnexion"
          >
            <LogOut size={16} className="shrink-0" />
            {isOpen && 'Déconnexion'}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
