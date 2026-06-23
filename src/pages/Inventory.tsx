import React, { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Equipment, EquipmentStatus } from '../types';
import KPICard from '../components/UI/KPICard';
import Badge from '../components/UI/Badge';
import { Package, CheckCircle, Wrench, AlertTriangle } from 'lucide-react';

// Statuts à afficher dans les KPIs du stock
const KPI_STATUSES: { status: EquipmentStatus; label: string; color: 'green' | 'blue' | 'orange' | 'red' }[] = [
  { status: 'available',    label: 'Disponibles',    color: 'green'  },
  { status: 'assigned',     label: 'Affectés',       color: 'blue'   },
  { status: 'under_repair', label: 'En réparation',  color: 'orange' },
  { status: 'defective',    label: 'Défectueux',     color: 'red'    },
];

const Inventory: React.FC = () => {
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [filterStatus, setFilterStatus] = useState<EquipmentStatus | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      const snap = await getDocs(collection(db, 'equipment'));
      setEquipmentList(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment)));
      setLoading(false);
    };
    fetch();
  }, []);

  // Calcule le nombre d'équipements pour un statut donné
  const countByStatus = (status: EquipmentStatus) =>
    equipmentList.filter((e) => e.status === status).length;

  // Extrait les catégories uniques pour le filtre
  const categories = [...new Set(equipmentList.map((e) => e.category))];

  // Applique les filtres de statut et de catégorie
  const filtered = equipmentList.filter((e) => {
    const matchStatus = filterStatus === 'all' || e.status === filterStatus;
    const matchCategory = !filterCategory || e.category === filterCategory;
    return matchStatus && matchCategory;
  });

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-800 mb-6">Stock</h2>

      {/* KPIs par statut */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {KPI_STATUSES.map(({ status, label, color }) => (
          <div
            key={status}
            onClick={() => setFilterStatus(filterStatus === status ? 'all' : status)}
            className="cursor-pointer"
          >
            <KPICard
              title={label}
              value={countByStatus(status)}
              icon={status === 'available' ? CheckCircle : status === 'under_repair' ? Wrench : status === 'defective' ? AlertTriangle : Package}
              color={color}
              subtitle={filterStatus === status ? '← Filtre actif' : undefined}
            />
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div className="flex gap-3 mb-4">
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Toutes les catégories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        {(filterStatus !== 'all' || filterCategory) && (
          <button
            onClick={() => { setFilterStatus('all'); setFilterCategory(''); }}
            className="text-sm text-slate-500 hover:text-red-500 underline transition-colors"
          >
            Réinitialiser les filtres
          </button>
        )}
      </div>

      {/* Tableau des équipements filtrés */}
      {loading ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">N° Série</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Désignation</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Catégorie</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Marque</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Garantie</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((eq) => (
                <tr key={eq.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-slate-700">{eq.serialNumber}</td>
                  <td className="px-4 py-3 text-slate-800">{eq.designation}</td>
                  <td className="px-4 py-3 text-slate-600">{eq.category}</td>
                  <td className="px-4 py-3 text-slate-500">{eq.brand ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {eq.warrantyEnd
                      ? new Date(eq.warrantyEnd).toLocaleDateString('fr-FR')
                      : '—'}
                  </td>
                  <td className="px-4 py-3"><Badge value={eq.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-center py-10 text-slate-400">Aucun équipement pour ces filtres</p>
          )}
        </div>
      )}
    </div>
  );
};

export default Inventory;