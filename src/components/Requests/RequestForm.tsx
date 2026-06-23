import React, { useState } from 'react';
import { useAuthContext } from '../../context/AuthContext';
import { createRequest } from '../../lib/firestore';
import toast from 'react-hot-toast';

// Catégories de matériels disponibles à la demande
const EQUIPMENT_CATEGORIES = [
  'PC Bureau', 'PC Portable', 'Imprimante Laser',
  "Imprimante Jet d'encre", 'Scanner', 'Onduleur', 'Téléphone', 'Autre'
];

interface RequestFormProps {
  onSuccess: () => void;
}

const RequestForm: React.FC<RequestFormProps> = ({ onSuccess }) => {
  const { userProfile } = useAuthContext();
  const [form, setForm] = useState({
    designation: '',
    category: '',
    quantity: 1,
    reason: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setLoading(true);
    try {
      await createRequest({
        userId:               userProfile.uid,
        userName:             `${userProfile.firstName} ${userProfile.lastName}`,
        departmentId:         userProfile.department,
        departmentName:       userProfile.department,
        requestedDesignation: form.designation,
        requestedCategory:    form.category,
        quantity:             form.quantity,
        reason:               form.reason,
      });
      toast.success('Demande créée avec succès');
      onSuccess();
    } catch {
      toast.error('Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Désignation</label>
        <input
          type="text"
          required
          value={form.designation}
          onChange={(e) => setForm({ ...form, designation: e.target.value })}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="ex: Ordinateur de bureau"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Catégorie</label>
        <select
          required
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Sélectionner...</option>
          {EQUIPMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Quantité</label>
        <input
          type="number"
          min={1}
          required
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Motif</label>
        <textarea
          required
          value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}
          rows={3}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          placeholder="Justification de la demande..."
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50"
      >
        {loading ? 'Envoi...' : 'Soumettre la demande'}
      </button>
    </form>
  );
};

export default RequestForm;