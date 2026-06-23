import React from 'react';
import type { EquipmentStatus, OrderStatus, RequestStatus } from '../../types';

// Union type couvrant tous les statuts possibles affichables sous forme de badge
type BadgeValue = EquipmentStatus | RequestStatus | OrderStatus;

// Correspondance statut → classes Tailwind de couleur
const colorMap: Record<string, string> = {
  // Équipements
  available:        'bg-green-100 text-green-800',
  assigned:         'bg-blue-100 text-blue-800',
  defective:        'bg-red-100 text-red-800',
  under_repair:     'bg-orange-100 text-orange-800',
  supplier_return:  'bg-purple-100 text-purple-800',
  obsolete:         'bg-gray-100 text-gray-600',
  scrapped:         'bg-slate-100 text-slate-500',
  // Demandes
  pending:          'bg-yellow-100 text-yellow-800',
  approved:         'bg-green-100 text-green-800',
  rejected:         'bg-red-100 text-red-800',
  in_delivery:      'bg-blue-100 text-blue-800',
  delivered:        'bg-emerald-100 text-emerald-800',
  // Commandes
  sent:             'bg-blue-100 text-blue-800',
  received:         'bg-green-100 text-green-800',
  partially_received: 'bg-yellow-100 text-yellow-800',
};

interface BadgeProps {
  value: BadgeValue;
  label?: string; // Étiquette personnalisée — si omis, utilise la valeur formatée
}

const Badge: React.FC<BadgeProps> = ({ value, label }) => {
  const classes = colorMap[value] ?? 'bg-gray-100 text-gray-600';
  const display = label ?? value.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${classes}`}>
      {display}
    </span>
  );
};

export default Badge;