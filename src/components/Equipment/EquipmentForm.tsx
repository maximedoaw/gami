import React, { useState } from 'react';
import { useAuthContext } from '../../context/AuthContext';
import { addEquipment } from '../../lib/firestore';
import toast from 'react-hot-toast';
import { Layers } from 'lucide-react';

const CATEGORIES = [
  'PC Bureau', 'PC Portable', 'Imprimante Laser',
  "Imprimante Jet d'encre", 'Scanner', 'Onduleur', 'Téléphone', 'Autre',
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
      const year = new Date().getFullYear();
      const randomStr = () => Math.random().toString(36).substring(2, 6).toUpperCase();
      const catPrefix = form.category ? form.category.substring(0, 3).toUpperCase() : 'GEN';

      const generatedSN = `SN-${year}-${randomStr()}`;
      const generatedRef = `REF-${catPrefix}-${randomStr()}`;

      // Un seul document créé — la quantité est un champ numérique
      await addEquipment({
        serialNumber: generatedSN,
        designation:  form.designation,
        reference:    generatedRef,
        category:     form.category,
        type:         form.type,
        brand:        form.brand,
        model:        form.model,
        warrantyEnd:  form.warrantyEnd,
        quantity:     Math.max(1, form.quantity),
        status:       'available',
        entryDate:    new Date().toISOString(),
        storekeeperId: userProfile.staffId,
      });
      toast.success(
        form.quantity > 1
          ? `${form.quantity} unités ajoutées au stock (SN: ${generatedSN})`
          : `Matériel ajouté au stock (SN: ${generatedSN})`
      );
      onSuccess();
    } catch {
      toast.error("Erreur lors de l'ajout");
    } finally {
      setLoading(false);
    }
  };

  const set = (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">

      {/* Désignation */}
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

      {/* Catégorie */}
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

      {/* Type */}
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

      {/* Marque */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Marque</label>
        <input
          value={form.brand}
          onChange={set('brand')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: HP, Dell, Canon"
        />
      </div>

      {/* Modèle */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Modèle</label>
        <input
          value={form.model}
          onChange={set('model')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: EliteBook 840 G9"
        />
      </div>

      {/* Fin de garantie */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Fin de garantie</label>
        <input
          type="date"
          value={form.warrantyEnd}
          onChange={set('warrantyEnd')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Quantité */}
      <div className="col-span-2">
        <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1.5">
          <Layers size={14} className="text-blue-500" />
          Quantité en stock <span className="text-red-500">*</span>
        </label>
        <input
          type="number"
          min={1}
          max={9999}
          required
          value={form.quantity}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, quantity: Math.max(1, Number(e.target.value)) }))
          }
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {form.quantity > 1 && (
          <p className="mt-1.5 text-xs text-blue-600 flex items-center gap-1">
            <Layers size={11} />
            <strong>{form.quantity} unités</strong> seront enregistrées sous cette même entrée.
          </p>
        )}
      </div>

      {/* Bouton */}
      <div className="col-span-2">
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50"
        >
          {loading
            ? 'Enregistrement…'
            : form.quantity > 1
              ? `Ajouter (${form.quantity} unités)`
              : 'Ajouter au stock'
          }
        </button>
      </div>
    </form>
  );
};

export default EquipmentForm;