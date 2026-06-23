import React, { useEffect, useState } from 'react';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Equipment, EquipmentStatus } from '../types';
import Badge from '../components/UI/Badge';
import Modal from '../components/UI/Modal';
import EquipmentForm from '../components/Equipment/EquipmentForm';
import { useAuthContext } from '../context/AuthContext';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';

// Transitions d'état autorisées selon le cycle de vie du matériel
const STATUS_TRANSITIONS: Partial<Record<EquipmentStatus, EquipmentStatus[]>> = {
  assigned:         ['defective'],
  defective:        ['under_repair', 'supplier_return', 'obsolete'],
  under_repair:     ['available'],
  supplier_return:  ['available'],
  obsolete:         ['scrapped'],
};

const EquipmentPage: React.FC = () => {
  const { userProfile } = useAuthContext();
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchEquipment = async () => {
    setLoading(true);
    const snap = await getDocs(collection(db, 'equipment'));
    setEquipmentList(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment)));
    setLoading(false);
  };

  useEffect(() => { fetchEquipment(); }, []);

  // Met à jour le statut d'un équipement et rafraîchit la liste
  const handleStatusChange = async (id: string, newStatus: EquipmentStatus) => {
    await updateDoc(doc(db, 'equipment', id), { status: newStatus });
    toast.success(`Statut mis à jour : ${newStatus.replace('_', ' ')}`);
    fetchEquipment();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Gestion des matériels</h2>
        {/* Seul le magasinier peut ajouter du matériel */}
        {userProfile?.role === 'storekeeper' && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            Ajouter un matériel
          </button>
        )}
      </div>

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
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Marque / Modèle</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Date entrée</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Statut</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {equipmentList.map((eq) => {
                const nextStatuses = STATUS_TRANSITIONS[eq.status] ?? [];
                return (
                  <tr key={eq.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-slate-700">{eq.serialNumber}</td>
                    <td className="px-4 py-3 text-slate-800">{eq.designation}</td>
                    <td className="px-4 py-3 text-slate-600">{eq.category}</td>
                    <td className="px-4 py-3 text-slate-500">{eq.brand} {eq.model}</td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(eq.entryDate).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-4 py-3"><Badge value={eq.status} /></td>
                    <td className="px-4 py-3">
                      {/* Affiche les transitions d'état disponibles sous forme de boutons */}
                      {nextStatuses.length > 0 && (
                        <div className="flex gap-1 flex-wrap">
                          {nextStatuses.map((s) => (
                            <button
                              key={s}
                              onClick={() => handleStatusChange(eq.id, s)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs transition-colors"
                            >
                              → {s.replace('_', ' ')}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {equipmentList.length === 0 && (
            <p className="text-center py-10 text-slate-400">Aucun matériel enregistré</p>
          )}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Ajouter un matériel" size="lg">
        <EquipmentForm onSuccess={() => { setIsModalOpen(false); fetchEquipment(); }} />
      </Modal>
    </div>
  );
};

export default EquipmentPage;