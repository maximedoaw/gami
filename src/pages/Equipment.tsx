import React, { useEffect, useRef, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Equipment, EquipmentStatus } from '../types';
import Badge from '../components/UI/Badge';
import Modal from '../components/UI/Modal';
import Pagination from '../components/UI/Pagination';
import EquipmentForm from '../components/Equipment/EquipmentForm';
import { useAuthContext } from '../context/AuthContext';
import {
  Plus, Search, Pencil, Trash2, Check, X,
  ChevronDown, Package,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { updateEquipment, deleteEquipment } from '../lib/firestore';
import { useUrlPagination } from '../hooks/useUrlPagination';

// Transitions d'état autorisées selon le cycle de vie du matériel
const STATUS_TRANSITIONS: Partial<Record<EquipmentStatus, EquipmentStatus[]>> = {
  assigned:        ['defective'],
  defective:       ['under_repair', 'supplier_return', 'obsolete'],
  under_repair:    ['available'],
  supplier_return: ['available'],
  obsolete:        ['scrapped'],
};

const CATEGORIES = [
  'PC Bureau', 'PC Portable', 'Imprimante Laser',
  "Imprimante Jet d'encre", 'Scanner', 'Onduleur', 'Téléphone', 'Autre',
];

// ── Cellule éditable inline (édition fantôme) ──────────────────────────────
interface InlineCellProps {
  value: string;
  editing: boolean;
  type?: 'text' | 'number' | 'date' | 'select';
  options?: { value: string; label: string }[] | string[];
  min?: number;
  onChange: (v: string) => void;
  className?: string;
}

const InlineCell: React.FC<InlineCellProps> = ({
  value, editing, type = 'text', options, min, onChange, className = '',
}) => {
  if (!editing) {
    return <span className={className}>{value || <span className="text-slate-300">—</span>}</span>;
  }

  const base =
    'w-full px-2 py-1 text-sm border border-blue-300 rounded-md bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-400';

  if (type === 'select' && options) {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={base}>
        {options.map((o) => {
          if (typeof o === 'string') return <option key={o} value={o}>{o}</option>;
          return <option key={o.value} value={o.value}>{o.label}</option>;
        })}
      </select>
    );
  }

  return (
    <input
      type={type}
      value={value}
      min={min}
      onChange={(e) => onChange(e.target.value)}
      className={base}
      autoFocus={type === 'text'}
    />
  );
};

// ── Page principale ────────────────────────────────────────────────────────
const EquipmentPage: React.FC = () => {
  const { userProfile } = useAuthContext();
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // Ghost editing — id de la ligne en cours d'édition + ses valeurs modifiées
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<Equipment>>({});

  // Confirmation de suppression
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(collection(db, 'equipment'), (snap) => {
      setEquipmentList(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment)));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching equipment:", error);
      toast.error("Erreur de synchronisation en temps réel");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // ── Filtrage et tri ───────────────────────────────────────────────
  const filteredAndSorted = equipmentList
    .filter((eq) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        eq.designation?.toLowerCase().includes(q) ||
        eq.serialNumber?.toLowerCase().includes(q) ||
        eq.category?.toLowerCase().includes(q) ||
        eq.brand?.toLowerCase().includes(q) ||
        eq.model?.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const dateA = a.entryDate ? new Date(a.entryDate).getTime() : 0;
      const dateB = b.entryDate ? new Date(b.entryDate).getTime() : 0;
      return dateB - dateA;
    });
  const pagination = useUrlPagination(filteredAndSorted.length);
  const paginatedEquipment = filteredAndSorted.slice(pagination.startIndex, pagination.endIndex);

  // ── Démarrer l'édition fantôme ───────────────────────────────────────────
  const startEdit = (eq: Equipment) => {
    setEditingId(eq.id);
    setEditDraft({
      designation: eq.designation,
      serialNumber: eq.serialNumber,
      category: eq.category,
      brand: eq.brand ?? '',
      model: eq.model ?? '',
      quantity: eq.quantity ?? 1,
      status: eq.status,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft({});
  };

  // ── Sauvegarder l'édition ───────────────────────────────────────────────
  const saveEdit = async (id: string) => {
    setSavingId(id);
    try {
      await updateEquipment(id, {
        ...editDraft,
        quantity: Number(editDraft.quantity ?? 1),
      });
      toast.success('Matériel mis à jour');
      setEditingId(null);
      setEditDraft({});
    } catch {
      toast.error('Erreur lors de la mise à jour');
    } finally {
      setSavingId(null);
    }
  };

  // ── Supprimer un équipement ──────────────────────────────────────────────
  const confirmDelete = async (id: string) => {
    try {
      await deleteEquipment(id);
      toast.success('Matériel supprimé du stock');
      setDeleteId(null);
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  // ── Changer le statut via les transitions autorisées ────────────────────
  const handleStatusChange = async (id: string, newStatus: EquipmentStatus) => {
    await updateEquipment(id, { status: newStatus });
    toast.success(`Statut → ${newStatus.replace(/_/g, ' ')}`);
  };

  const isStorekeeper = userProfile?.role === 'storekeeper';

  return (
    <div>
      {/* ── En-tête ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Gestion des matériels</h2>
        {isStorekeeper && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            Ajouter un matériel
          </button>
        )}
      </div>

      {/* ── Barre de recherche ───────────────────────────────────────────── */}
      <div className="mb-4 relative">
        <Search
          size={15}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
        />
        <input
          ref={searchRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher par désignation, N° série, catégorie, marque…"
          className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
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

      {/* ── Tableau ─────────────────────────────────────────────────────── */}
      {loading ? (
        <p className="text-slate-500">Chargement…</p>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Désignation</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">N° Série</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Catégorie</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Marque / Modèle</th>
                <th className="text-center px-4 py-3 text-slate-600 font-medium">Qté</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Statut</th>
                {isStorekeeper && (
                  <th className="text-left px-4 py-3 text-slate-600 font-medium">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedEquipment.map((eq) => {
                const isEditing = editingId === eq.id;
                const nextStatuses = STATUS_TRANSITIONS[eq.status] ?? [];
                const isSaving = savingId === eq.id;
                const isDeleteConfirm = deleteId === eq.id;

                return (
                  <tr
                    key={eq.id}
                    className={`transition-colors ${
                      isEditing
                        ? 'bg-blue-50 ring-1 ring-inset ring-blue-200'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* Désignation */}
                    <td className="px-4 py-3 font-medium text-slate-800 max-w-[200px]">
                      <InlineCell
                        value={isEditing ? (editDraft.designation ?? '') : eq.designation}
                        editing={isEditing}
                        onChange={(v) => setEditDraft((d) => ({ ...d, designation: v }))}
                      />
                    </td>

                    {/* N° de série */}
                    <td className="px-4 py-3 font-mono text-slate-600 text-xs">
                      <InlineCell
                        value={isEditing ? (editDraft.serialNumber ?? '') : eq.serialNumber}
                        editing={isEditing}
                        onChange={(v) => setEditDraft((d) => ({ ...d, serialNumber: v }))}
                      />
                    </td>

                    {/* Catégorie */}
                    <td className="px-4 py-3 text-slate-600">
                      <InlineCell
                        value={isEditing ? (editDraft.category ?? '') : eq.category}
                        editing={isEditing}
                        type="select"
                        options={CATEGORIES}
                        onChange={(v) => setEditDraft((d) => ({ ...d, category: v }))}
                      />
                    </td>

                    {/* Marque / Modèle */}
                    <td className="px-4 py-3 text-slate-500">
                      {isEditing ? (
                        <div className="flex gap-1">
                          <InlineCell
                            value={editDraft.brand ?? ''}
                            editing={true}
                            onChange={(v) => setEditDraft((d) => ({ ...d, brand: v }))}
                            className="w-1/2"
                          />
                          <InlineCell
                            value={editDraft.model ?? ''}
                            editing={true}
                            onChange={(v) => setEditDraft((d) => ({ ...d, model: v }))}
                            className="w-1/2"
                          />
                        </div>
                      ) : (
                        <span>{[eq.brand, eq.model].filter(Boolean).join(' ') || '—'}</span>
                      )}
                    </td>

                    {/* Quantité */}
                    <td className="px-4 py-3 text-center">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          value={editDraft.quantity ?? 1}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, quantity: Number(e.target.value) }))
                          }
                          className="w-16 text-center px-2 py-1 text-sm border border-blue-300 rounded-md bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                      ) : (
                        <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${
                          (eq.quantity ?? 0) === 0
                            ? 'bg-red-100 text-red-600'
                            : (eq.quantity ?? 0) <= 2
                              ? 'bg-orange-100 text-orange-600'
                              : 'bg-green-100 text-green-700'
                        }`}>
                          {eq.quantity ?? 0}
                        </span>
                      )}
                    </td>

                    {/* Statut */}
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <InlineCell
                          value={editDraft.status ?? eq.status}
                          editing={true}
                          type="select"
                          options={[
                            { value: 'available', label: 'Disponible' },
                            { value: 'assigned', label: 'Affecté' },
                            { value: 'defective', label: 'Défectueux' },
                            { value: 'under_repair', label: 'En réparation' },
                            { value: 'supplier_return', label: 'Retour fournisseur' },
                            { value: 'obsolete', label: 'Obsolète' },
                            { value: 'scrapped', label: 'Au rebut' }
                          ]}
                          onChange={(v) => setEditDraft((d) => ({ ...d, status: v as EquipmentStatus }))}
                        />
                      ) : (
                        <div className="flex flex-col gap-1">
                          <Badge value={eq.status} />
                          {isStorekeeper && nextStatuses.length > 0 && (
                            <div className="flex gap-1 flex-wrap mt-1">
                              {nextStatuses.map((s) => (
                                <button
                                  key={s}
                                  onClick={() => handleStatusChange(eq.id, s)}
                                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-xs transition-colors flex items-center gap-0.5"
                                >
                                  <ChevronDown size={10} />
                                  {s.replace(/_/g, ' ')}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Actions (magasinier uniquement) */}
                    {isStorekeeper && (
                      <td className="px-4 py-3">
                        {isEditing ? (
                          /* ── Mode édition fantôme ── */
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => saveEdit(eq.id)}
                              disabled={isSaving}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                            >
                              <Check size={12} />
                              {isSaving ? '…' : 'Sauver'}
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs transition-colors"
                            >
                              <X size={12} />
                              Annuler
                            </button>
                          </div>
                        ) : isDeleteConfirm ? (
                          /* ── Confirmation de suppression ── */
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-red-600 font-medium">Confirmer ?</span>
                            <button
                              onClick={() => confirmDelete(eq.id)}
                              className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-medium transition-colors"
                            >
                              Oui
                            </button>
                            <button
                              onClick={() => setDeleteId(null)}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs transition-colors"
                            >
                              Non
                            </button>
                          </div>
                        ) : (
                          /* ── Actions normales ── */
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => startEdit(eq)}
                              title="Modifier"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => setDeleteId(eq.id)}
                              title="Supprimer"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* ── État vide ──────────────────────────────────────────────── */}
          {filteredAndSorted.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-14 text-slate-400">
              <Package size={32} className="opacity-40" />
              {searchQuery
                ? <p className="text-sm">Aucun matériel correspondant à « {searchQuery} »</p>
                : <p className="text-sm">Aucun matériel enregistré</p>
              }
            </div>
          )}
        </div>
      )}

      {/* ── Légende quantité ────────────────────────────────────────────── */}
      {!loading && equipmentList.length > 0 && (
        <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-green-100 inline-block" /> ≥ 3 en stock
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-orange-100 inline-block" /> 1 – 2 en stock
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded-full bg-red-100 inline-block" /> Épuisé
          </span>
        </div>
      )}

      {/* ── Modal ajout ────────────────────────────────────────────────── */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Ajouter un matériel" size="lg">
        <EquipmentForm onSuccess={() => setIsModalOpen(false)} />
      </Modal>
    </div>
  );
};

export default EquipmentPage;
