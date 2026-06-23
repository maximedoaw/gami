import React from 'react';

// Spinner de chargement centré — affiché pendant la vérification de session Auth
const Loader: React.FC = () => (
  <div className="flex items-center justify-center h-screen bg-slate-100">
    <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
  </div>
);

export default Loader;