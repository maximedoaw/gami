import React, { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Equipment, EquipmentStatus } from '../types';
import KPICard from '../components/UI/KPICard';
import Badge from '../components/UI/Badge';
import Pagination from '../components/UI/Pagination';
import { Package, CheckCircle, Wrench, AlertTriangle, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useUrlPagination } from '../hooks/useUrlPagination';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(collection(db, 'equipment'), (snap) => {
      setEquipmentList(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment)));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching inventory:", error);
      toast.error("Erreur de synchronisation en temps réel");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Calcule le nombre d'équipements pour un statut donné
  const countByStatus = (status: EquipmentStatus) =>
    equipmentList.filter((e) => e.status === status).length;

  // Extrait les catégories uniques pour le filtre
  const categories = [...new Set(equipmentList.map((e) => e.category))];

  // Applique les filtres de statut, de catégorie et de recherche, puis trie
  const filteredAndSorted = equipmentList
    .filter((e) => {
      const matchStatus = filterStatus === 'all' || e.status === filterStatus;
      const matchCategory = !filterCategory || e.category === filterCategory;
      
      let matchSearch = true;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        matchSearch = Boolean(
          e.designation?.toLowerCase().includes(q) ||
          e.serialNumber?.toLowerCase().includes(q) ||
          e.brand?.toLowerCase().includes(q)
        );
      }
      return matchStatus && matchCategory && matchSearch;
    })
    .sort((a, b) => {
      const dateA = a.entryDate ? new Date(a.entryDate).getTime() : 0;
      const dateB = b.entryDate ? new Date(b.entryDate).getTime() : 0;
      return dateB - dateA;
    });
  const pagination = useUrlPagination(filteredAndSorted.length);
  const paginatedEquipment = filteredAndSorted.slice(pagination.startIndex, pagination.endIndex);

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

      {/* Filtres et recherche */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex gap-3">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="">Toutes les catégories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par désignation, N° série, marque..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {(filterStatus !== 'all' || filterCategory || searchQuery) && (
          <button
            onClick={() => { setFilterStatus('all'); setFilterCategory(''); setSearchQuery(''); }}
            className="text-sm text-slate-500 hover:text-red-500 underline transition-colors"
          >
            Réinitialiser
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
              {paginatedEquipment.map((eq) => (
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
          <Pagination
            page={pagination.page}
            pageSize={pagination.pageSize}
            totalItems={filteredAndSorted.length}
            totalPages={pagination.totalPages}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
          {filteredAndSorted.length === 0 && (
            <p className="text-center py-10 text-slate-400">Aucun équipement pour ces filtres ou cette recherche</p>
          )}
        </div>
      )}
    </div>
  );
};

export default Inventory;
