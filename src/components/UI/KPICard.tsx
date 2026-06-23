import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'orange' | 'red';
  subtitle?: string;
}

// Variantes de couleur pour la carte KPI selon le type d'indicateur
const colorVariants = {
  blue:   'bg-blue-50 text-blue-600 border-blue-200',
  green:  'bg-green-50 text-green-600 border-green-200',
  orange: 'bg-orange-50 text-orange-600 border-orange-200',
  red:    'bg-red-50 text-red-600 border-red-200',
};

const KPICard: React.FC<KPICardProps> = ({ title, value, icon: Icon, color, subtitle }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
    <div className={`p-3 rounded-lg border ${colorVariants[color]}`}>
      <Icon size={22} />
    </div>
    <div>
      <p className="text-sm text-slate-500">{title}</p>
      <p className="text-2xl font-bold text-slate-800">{value}</p>
      {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
    </div>
  </div>
);

export default KPICard;