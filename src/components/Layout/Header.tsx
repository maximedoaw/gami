import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthContext } from '../../context/AuthContext';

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
  const location = useLocation();
  const title = pageTitles[location.pathname] ?? 'GAMI';

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
      <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
      <div className="flex items-center gap-3">
        {/* Affiche le badge de rôle de l'utilisateur connecté */}
        {userProfile && (
          <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-medium capitalize">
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