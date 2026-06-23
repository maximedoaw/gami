import React, { useState } from 'react';
import { useAuthContext } from '../../context/AuthContext';
import { addEquipment } from '../../lib/firestore';
import toast from 'react-hot-toast';
import { Layers } from 'lucide-react';

const CATEGORIES = [
  'PC Bureau', 'PC Portable', 'Imprimante Laser',
  "Imprimante Jet d'encre", 'Scanner', 'Onduleur', 'Téléphone', 'Autre'
];

interface EquipmentFormProps {
  onSuccess: () => void;
}

const EquipmentForm: React.FC<EquipmentFormProps> = ({ onSuccess }) => {
  const { userProfile } = useAuthContext();
  const [form, setForm] = useState({
    serialNumber: '', designation: '', reference: '',
    category: '', type: '', brand: '', model: '', warrantyEnd: '',
    quantity: 1,
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setLoading(true);
    try {
      const qty = Math.max(1, form.quantity);

      if (qty === 1) {
        // Ajout simple — le numéro de série est utilisé tel quel
        await addEquipment({
          serialNumber: form.serialNumber,
          designation: form.designation,
          reference: form.reference,
          category: form.category,
          type: form.type,
          brand: form.brand,
          model: form.model,
          warrantyEnd: form.warrantyEnd,
          status: 'available',
          entryDate: new Date().toISOString(),
          storekeeperId: userProfile.staffId,
        });
      } else {
        // Ajout en lot — le numéro de série est suffixé par -001, -002, …
        const promises = Array.from({ length: qty }, (_, i) =>
          addEquipment({
            serialNumber: `${form.serialNumber}-${String(i + 1).padStart(3, '0')}`,
            designation: form.designation,
            reference: form.reference,
            category: form.category,
            type: form.type,
            brand: form.brand,
            model: form.model,
            warrantyEnd: form.warrantyEnd,
            status: 'available',
            entryDate: new Date().toISOString(),
            storekeeperId: userProfile.staffId,
          })
        );
        await Promise.all(promises);
      }

      toast.success(
        qty === 1
          ? 'Matériel ajouté au stock'
          : `${qty} matériels ajoutés au stock`
      );
      onSuccess();
    } catch {
      toast.error("Erreur lors de l'ajout");
    } finally {
      setLoading(false);
    }
  };

  // Helper pour mettre à jour un champ texte/select
  const set = (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const isMultiple = form.quantity > 1;

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">

      {/* ── Désignation ─────────────────────────────────────────────────── */}
      <div className="col-span-2">
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Désignation <span className="text-red-500">*</span>
        </label>
        <input
          required
          value={form.designation}
          onChange={set('designation')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: Ordinateur de bureau HP"
        />
      </div>

      {/* ── N° de série ─────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          N° de série <span className="text-red-500">*</span>
        </label>
        <input
          required
          value={form.serialNumber}
          onChange={set('serialNumber')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder={isMultiple ? 'ex: SN-2024 → SN-2024-001…' : 'ex: SN-2024-001'}
        />
        {isMultiple && (
          <p className="mt-1 text-xs text-blue-500 flex items-center gap-1">
            <Layers size={12} />
            Les N° de série seront suffixés : …-001, …-002, etc.
          </p>
        )}
      </div>

      {/* ── Référence ───────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Référence
        </label>
        <input
          value={form.reference}
          onChange={set('reference')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: REF-HP-001"
        />
      </div>

      {/* ── Catégorie ───────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Catégorie <span className="text-red-500">*</span>
        </label>
        <select
          required
          value={form.category}
          onChange={set('category')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Sélectionner…</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* ── Type ────────────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Type <span className="text-red-500">*</span>
        </label>
        <input
          required
          value={form.type}
          onChange={set('type')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: Laser, Tour, Ultrabook"
        />
      </div>

      {/* ── Marque ──────────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Marque</label>
        <input
          value={form.brand}
          onChange={set('brand')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: HP, Dell, Canon"
        />
      </div>

      {/* ── Modèle ──────────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Modèle</label>
        <input
          value={form.model}
          onChange={set('model')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: EliteBook 840 G9"
        />
      </div>

      {/* ── Fin de garantie ─────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Fin de garantie
        </label>
        <input
          type="date"
          value={form.warrantyEnd}
          onChange={set('warrantyEnd')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* ── Quantité ────────────────────────────────────────────────────── */}
      <div className="col-span-2">
        <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1.5">
          <Layers size={14} className="text-blue-500" />
          Quantité à ajouter au stock <span className="text-red-500">*</span>
        </label>
        <input
          type="number"
          min={1}
          max={500}
          required
          value={form.quantity}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, quantity: Math.max(1, Number(e.target.value)) }))
          }
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {isMultiple && (
          <div className="mt-2 flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-xs text-blue-700">
            <Layers size={14} className="shrink-0" />
            <span>
              <strong>{form.quantity} unités</strong> identiques seront créées dans le stock avec des numéros de série distincts.
            </span>
          </div>
        )}
      </div>

      {/* ── Bouton ──────────────────────────────────────────────────────── */}
      <div className="col-span-2">
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50"
        >
          {loading
            ? 'Enregistrement…'
            : form.quantity > 1
              ? `Ajouter ${form.quantity} matériels au stock`
              : 'Ajouter au stock'
          }
        </button>
      </div>
    </form>
  );
};

export default EquipmentForm;