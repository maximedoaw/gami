import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthContext } from '../../context/AuthContext';
import { useSidebar } from '../../context/SidebarContext';
import { Menu } from 'lucide-react';

// Correspondance route → titre de page affiché dans le header
const pageTitles: Record<string, string> = {
  '/':          'Dashboard',
  '/requests':  'Demandes de matériel',
  '/equipment': 'Gestion des matériels',
  '/inventory': 'Stock',
  '/orders':    'Commandes fournisseurs',
  '/reports':   'États & Rapports',
};

const Header: React.FC = () => {
  const { userProfile } = useAuthContext();
  const { toggle } = useSidebar();
  const location = useLocation();
  const title = pageTitles[location.pathname] ?? 'GAMI';

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-3">
        {/* Bouton hamburger / toggle sidebar — visible sur toutes les tailles */}
        <button
          onClick={toggle}
          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          title="Ouvrir / fermer le menu"
        >
          <Menu size={20} />
        </button>
        <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
      </div>

      <div className="flex items-center gap-3">
        {/* Affiche le badge de rôle de l'utilisateur connecté */}
        {userProfile && (
          <span className="hidden sm:inline text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-medium capitalize">
            {userProfile.role.replace('_', ' ')}
          </span>
        )}
        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
          {userProfile?.firstName?.[0]}{userProfile?.lastName?.[0]}
        </div>
      </div>
    </header>
  );
};

export default Header;