import React, { useEffect, useState, useRef } from 'react';
import { useAuthContext } from '../../context/AuthContext';
import { createRequest } from '../../lib/firestore';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import toast from 'react-hot-toast';
import { Search, PackageX, PackageCheck, AlertTriangle, X, Minus, Plus } from 'lucide-react';
import type { Equipment } from '../../types';

interface RequestFormProps {
  onSuccess: () => void;
}

interface StockItem {
  designation: string;
  category: string;
  count: number;
}

const RequestForm: React.FC<RequestFormProps> = ({ onSuccess }) => {
  const { userProfile } = useAuthContext();

  // ── Stock disponible ─────────────────────────────────────────────────────
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [stockLoading, setStockLoading] = useState(true);

  // ── État du formulaire ───────────────────────────────────────────────────
  const [searchText, setSearchText] = useState('');
  const [selected, setSelected] = useState<StockItem | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // ── Chargement du stock disponible ──────────────────────────────────────
  useEffect(() => {
    setStockLoading(true);
    const q = query(collection(db, 'equipment'), where('status', '==', 'available'));
    const unsubscribe = onSnapshot(q, (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment));

      // Chaque document a son propre champ quantity — on regroupe au cas où
      // il y aurait des doublons de désignation (héritage), en sommant les quantités
      const map = new Map<string, StockItem>();
      items.forEach((eq) => {
        const qty = eq.quantity ?? 1;
        if (qty <= 0) return; // ignorer les entrées épuisées
        const key = `${eq.designation}||${eq.category}`;
        if (map.has(key)) {
          map.get(key)!.count += qty;
        } else {
          map.set(key, { designation: eq.designation, category: eq.category, count: qty });
        }
      });

      const result = Array.from(map.values()).sort((a, b) =>
        a.designation.localeCompare(b.designation)
      );
      setStockItems(result);
      setStockLoading(false);
    }, (error) => {
      console.error('Error fetching stock:', error);
      toast.error('Erreur lors du chargement du stock');
      setStockLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // ── Fermer le dropdown si clic extérieur ────────────────────────────────
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current && !inputRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ── Filtrer les suggestions selon le texte saisi ────────────────────────
  const suggestions = stockItems.filter((item) =>
    item.designation.toLowerCase().includes(searchText.toLowerCase()) ||
    item.category.toLowerCase().includes(searchText.toLowerCase())
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchText(e.target.value);
    setSelected(null);
    setQuantity(1);
    setShowDropdown(true);
  };

  const handleSelect = (item: StockItem) => {
    setSelected(item);
    setSearchText(item.designation);
    setQuantity(1);
    setShowDropdown(false);
  };

  const handleClear = () => {
    setSearchText('');
    setSelected(null);
    setQuantity(1);
    setShowDropdown(false);
    inputRef.current?.focus();
  };

  // ── Soumission ───────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !selected) return;

    if (quantity > selected.count) {
      toast.error(`Stock insuffisant — maximum disponible : ${selected.count}`);
      return;
    }

    setLoading(true);
    try {
      await createRequest({
        userId: userProfile.uid,
        userName: `${userProfile.firstName} ${userProfile.lastName}`,
        departmentId: userProfile.department,
        departmentName: userProfile.department,
        requestedDesignation: selected.designation,
        requestedCategory: selected.category,
        quantity,
        reason,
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
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* ── Recherche de produit ─────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Produit recherché <span className="text-red-500">*</span>
        </label>

        <div className="relative">
          {/* Input */}
          <div className="relative flex items-center">
            <Search
              size={15}
              className="absolute left-3 text-slate-400 pointer-events-none"
            />
            <input
              ref={inputRef}
              type="text"
              required
              autoComplete="off"
              value={searchText}
              onChange={handleInputChange}
              onFocus={() => setShowDropdown(true)}
              placeholder={
                stockLoading
                  ? 'Chargement du stock…'
                  : 'Rechercher un produit disponible…'
              }
              disabled={stockLoading}
              className={`w-full pl-9 pr-9 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 transition-all
                ${selected
                  ? 'border-green-400 ring-2 ring-green-100 bg-green-50'
                  : 'border-slate-200 focus:ring-blue-500 bg-white'
                }
                ${stockLoading ? 'bg-slate-50 text-slate-400 animate-pulse' : ''}
              `}
            />
            {searchText && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-3 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Badge du produit sélectionné */}
          {selected && (
            <div className="mt-2 flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
              <PackageCheck size={13} className="text-green-500 shrink-0" />
              <span>
                <strong>{selected.designation}</strong>
                <span className="text-green-500 ml-1">({selected.category})</span>
              </span>
              <span className="ml-auto font-semibold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">
                {selected.count} en stock
              </span>
            </div>
          )}

          {/* Dropdown suggestions */}
          {showDropdown && searchText && !selected && (
            <div
              ref={dropdownRef}
              className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto"
            >
              {suggestions.length === 0 ? (
                <div className="flex items-center gap-2 px-4 py-3 text-sm text-slate-400">
                  <PackageX size={15} />
                  Aucun produit disponible correspondant
                </div>
              ) : (
                suggestions.map((item) => (
                  <button
                    key={`${item.designation}||${item.category}`}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-blue-50 transition-colors text-left group"
                  >
                    <div className="flex items-center gap-2.5">
                      <PackageCheck
                        size={14}
                        className="text-green-500 shrink-0"
                      />
                      <div>
                        <p className="text-sm font-medium text-slate-800 group-hover:text-blue-700">
                          {item.designation}
                        </p>
                        <p className="text-xs text-slate-400">{item.category}</p>
                      </div>
                    </div>
                    <span className="ml-4 shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-600">
                      {item.count} dispo
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Message si stock vide */}
        {!stockLoading && stockItems.length === 0 && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-600">
            <AlertTriangle size={13} />
            Aucun matériel disponible en stock pour le moment.
          </p>
        )}
      </div>

      {/* ── Quantité ─────────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Quantité <span className="text-red-500">*</span>
          {selected && (
            <span className="ml-2 font-normal text-slate-400 text-xs">
              — {selected.count} disponible{selected.count > 1 ? 's' : ''} en stock
            </span>
          )}
        </label>

        <div className={`flex items-center rounded-lg border overflow-hidden transition-colors
          ${!selected ? 'border-slate-100 bg-slate-50' : 'border-slate-200 bg-white'}`}>
          {/* Bouton décrement */}
          <button
            type="button"
            disabled={!selected || quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="px-3 py-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors border-r border-slate-200"
          >
            <Minus size={14} />
          </button>

          {/* Valeur */}
          <input
            type="number"
            min={1}
            max={selected?.count ?? 1}
            required
            disabled={!selected}
            value={quantity}
            onChange={(e) => {
              const val = Math.max(1, Number(e.target.value));
              setQuantity(selected ? Math.min(val, selected.count) : 1);
            }}
            className="flex-1 text-center py-2 text-sm font-medium text-slate-800 focus:outline-none bg-transparent disabled:text-slate-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />

          {/* Bouton increment */}
          <button
            type="button"
            disabled={!selected || quantity >= (selected?.count ?? 1)}
            onClick={() => setQuantity((q) => Math.min(q + 1, selected?.count ?? 1))}
            className="px-3 py-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors border-l border-slate-200"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Barre de progression visuelle */}
        {selected && (
          <div className="mt-2">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>{quantity} demandé{quantity > 1 ? 's' : ''}</span>
              <span>{selected.count - quantity} restera{selected.count - quantity > 1 ? 'nt' : ''} en stock</span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  quantity / selected.count > 0.8 ? 'bg-orange-400' : 'bg-blue-500'
                }`}
                style={{ width: `${Math.min((quantity / selected.count) * 100, 100)}%` }}
              />
            </div>
          </div>
        )}

        {!selected && (
          <p className="mt-1.5 text-xs text-slate-400">
            Sélectionnez d'abord un produit pour choisir la quantité.
          </p>
        )}
      </div>

      {/* ── Motif ────────────────────────────────────────────────────────── */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Motif <span className="text-red-500">*</span>
        </label>
        <textarea
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          placeholder="Justification de la demande…"
        />
      </div>

      <button
        type="submit"
        disabled={loading || !selected}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Envoi…' : 'Soumettre la demande'}
      </button>
    </form>
  );
};

export default RequestForm;