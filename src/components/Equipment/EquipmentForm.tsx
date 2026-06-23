import React, { useState } from 'react';
import { useAuthContext } from '../../context/AuthContext';
import { addEquipment } from '../../lib/firestore';
import toast from 'react-hot-toast';

const CATEGORIES = ['PC Bureau', 'PC Portable', 'Imprimante Laser', "Imprimante Jet d'encre", 'Scanner', 'Onduleur', 'Téléphone', 'Autre'];

interface EquipmentFormProps {
  onSuccess: () => void;
}

const EquipmentForm: React.FC<EquipmentFormProps> = ({ onSuccess }) => {
  const { userProfile } = useAuthContext();
  const [form, setForm] = useState({
    serialNumber: '', designation: '', reference: '',
    category: '', type: '', brand: '', model: '', warrantyEnd: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setLoading(true);
    try {
      await addEquipment({
        ...form,
        status: 'available', // Tout matériel est disponible à son entrée en stock
        entryDate: new Date().toISOString(),
        storekeeperId: userProfile.staffId,
      });
      toast.success('Matériel ajouté au stock');
      onSuccess();
    } catch {
      toast.error("Erreur lors de l'ajout");
    } finally {
      setLoading(false);
    }
  };

  // Helper pour mettre à jour un champ du formulaire
  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
      {/* Champs obligatoires */}
      <div className="col-span-2">
        <label className="block text-sm font-medium text-slate-700 mb-1">Désignation *</label>
        <input required value={form.designation} onChange={set('designation')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: Ordinateur de bureau HP" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">N° de série *</label>
        <input required value={form.serialNumber} onChange={set('serialNumber')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: SN-2024-001" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Référence</label>
        <input value={form.reference} onChange={set('reference')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: REF-HP-001" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Catégorie *</label>
        <select required value={form.category} onChange={set('category')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Sélectionner...</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Type *</label>
        <input required value={form.type} onChange={set('type')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: Laser, Tour, Ultrabook" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Marque</label>
        <input value={form.brand} onChange={set('brand')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: HP, Dell, Canon" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Modèle</label>
        <input value={form.model} onChange={set('model')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: EliteBook 840 G9" />
      </div>

      <div className="col-span-2">
        <label className="block text-sm font-medium text-slate-700 mb-1">Fin de garantie</label>
        <input type="date" value={form.warrantyEnd} onChange={set('warrantyEnd')}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>

      <div className="col-span-2">
        <button type="submit" disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50">
          {loading ? 'Enregistrement...' : 'Ajouter au stock'}
        </button>
      </div>
    </form>
  );
};

export default EquipmentForm;