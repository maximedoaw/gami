// OrderForm.tsx
import React, { useState, useEffect, useRef } from 'react';
import { doc, updateDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthContext } from '../../context/AuthContext';
import type { Supplier, Order } from '../../types';
import toast from 'react-hot-toast';
import { Plus, Trash2, Building2, ChevronDown, X } from 'lucide-react';

interface OrderItem {
  designation: string;
  category: string;
  quantity: number;
}

const CATEGORIES = ['PC Bureau', 'PC Portable', 'Imprimante Laser', "Imprimante Jet d'encre", 'Scanner', 'Onduleur', 'Téléphone', 'Autre'];

interface OrderFormProps {
  onSuccess: () => void;
  initialOrder?: Order;
  suppliers: Supplier[];
}

// Composant de sélection de fournisseur avec autocomplétion
const SupplierInput: React.FC<{
  suppliers: Supplier[];
  value: string;
  onChange: (id: string, name: string) => void;
}> = ({ suppliers, value, onChange }) => {
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [filteredSuppliers, setFilteredSuppliers] = useState<Supplier[]>([]);
  const [isNewSupplier, setIsNewSupplier] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Initialiser la valeur si un fournisseur est déjà sélectionné
  useEffect(() => {
    if (value) {
      const found = suppliers.find(s => s.id === value);
      if (found) {
        setInputValue(found.name);
        setIsNewSupplier(false);
      } else {
        // Si l'ID ne correspond à aucun fournisseur, c'est un nouveau
        setInputValue(value);
        setIsNewSupplier(true);
      }
    }
  }, [value, suppliers]);

  // Filtrer les fournisseurs en fonction de la saisie
  useEffect(() => {
    if (inputValue.trim() === '') {
      setFilteredSuppliers([]);
      return;
    }
    const filtered = suppliers.filter(s =>
      s.name.toLowerCase().includes(inputValue.toLowerCase())
    );
    setFilteredSuppliers(filtered);
  }, [inputValue, suppliers]);

  // Fermer la liste déroulante quand on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    setIsOpen(true);
    setIsNewSupplier(true);
    
    // Vérifier si la saisie correspond exactement à un fournisseur existant
    const exactMatch = suppliers.find(s => s.name.toLowerCase() === val.toLowerCase());
    if (exactMatch) {
      onChange(exactMatch.id, exactMatch.name);
      setIsNewSupplier(false);
      setIsOpen(false);
    } else if (val === '') {
      onChange('', '');
      setIsNewSupplier(false);
    } else {
      // C'est un nouveau fournisseur
      onChange(val, val);
      setIsNewSupplier(true);
    }
  };

  const handleSelectSupplier = (supplier: Supplier) => {
    setInputValue(supplier.name);
    onChange(supplier.id, supplier.name);
    setIsNewSupplier(false);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && inputValue.trim() && isNewSupplier) {
      // Confirmer le nouveau fournisseur
      onChange(inputValue.trim(), inputValue.trim());
      setIsOpen(false);
    }
    if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleClear = () => {
    setInputValue('');
    onChange('', '');
    setIsNewSupplier(false);
    setIsOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => {
            if (inputValue.trim()) {
              const filtered = suppliers.filter(s =>
                s.name.toLowerCase().includes(inputValue.toLowerCase())
              );
              setFilteredSuppliers(filtered);
              setIsOpen(filtered.length > 0);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder="Chercher ou saisir un fournisseur..."
          className={`w-full border rounded-lg pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            isNewSupplier && inputValue.trim()
              ? 'border-blue-400 bg-blue-50'
              : 'border-slate-200 bg-white'
          }`}
        />
        {inputValue && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X size={16} />
          </button>
        )}
        {filteredSuppliers.length > 0 && !isNewSupplier && (
          <ChevronDown 
            size={16} 
            className={`absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        )}
      </div>

      {/* Liste des suggestions */}
      {isOpen && filteredSuppliers.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {filteredSuppliers.map((supplier) => (
            <button
              key={supplier.id}
              type="button"
              onClick={() => handleSelectSupplier(supplier)}
              className="w-full text-left px-4 py-2.5 text-sm hover:bg-blue-50 transition-colors flex items-center gap-3 border-b border-slate-50 last:border-0"
            >
              <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                <Building2 size={14} className="text-blue-500" />
              </div>
              <div>
                <p className="font-medium text-slate-700">{supplier.name}</p>
                {supplier.phone && (
                  <p className="text-xs text-slate-400">{supplier.phone}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Indicateur nouveau fournisseur */}
      {isNewSupplier && inputValue.trim() && (
        <div className="mt-1.5 flex items-center gap-2">
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
            Nouveau fournisseur
          </span>
          <span className="text-xs text-slate-400">
            Appuyez sur Entrée pour confirmer
          </span>
        </div>
      )}
    </div>
  );
};

const OrderForm: React.FC<OrderFormProps> = ({ onSuccess, initialOrder, suppliers }) => {
  const { userProfile } = useAuthContext();
  const [supplierId, setSupplierId] = useState(initialOrder?.supplierId || '');
  const [supplierName, setSupplierName] = useState(initialOrder?.supplierName || '');
  const [items, setItems] = useState<OrderItem[]>(
    initialOrder?.orderedItems || [{ designation: '', category: '', quantity: 1 }]
  );
  const [loading, setLoading] = useState(false);
  const [isSavingSupplier, setIsSavingSupplier] = useState(false);

  const handleSupplierChange = (id: string, name: string) => {
    setSupplierId(id);
    setSupplierName(name);
  };

  // Sauvegarder automatiquement le nouveau fournisseur
  const saveNewSupplier = async (name: string) => {
    if (!name.trim() || isSavingSupplier) return;
    
    // Vérifier si le fournisseur existe déjà
    const existing = suppliers.find(s => s.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      setSupplierId(existing.id);
      setSupplierName(existing.name);
      return;
    }

    setIsSavingSupplier(true);
    try {
      const docRef = await addDoc(collection(db, 'suppliers'), {
        name: name.trim(),
        phone: '',
        email: '',
        address: ''
      });
      setSupplierId(docRef.id);
      setSupplierName(name.trim());
      toast.success(`Fournisseur "${name.trim()}" ajouté à la base`);
      
      // Notifier le parent pour rafraîchir la liste
      onSuccess(); // Cela va rafraîchir les données via fetchData dans Orders
    } catch (error) {
      console.error('Error saving supplier:', error);
      toast.error('Erreur lors de l\'enregistrement du fournisseur');
    } finally {
      setIsSavingSupplier(false);
    }
  };

  const updateItem = (index: number, field: keyof OrderItem, value: string | number) => {
    setItems((prev) => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const addItem = () => setItems((prev) => [...prev, { designation: '', category: '', quantity: 1 }]);
  const removeItem = (index: number) => setItems((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      toast.error('Utilisateur non connecté');
      return;
    }

    // Si c'est un nouveau fournisseur, le sauvegarder d'abord
    let finalSupplierId = supplierId;
    let finalSupplierName = supplierName;

    // Vérifier si le fournisseur est nouveau (l'ID ne correspond à aucun fournisseur existant)
    const isNew = supplierId && !suppliers.some(s => s.id === supplierId);
    
    if (isNew && supplierName.trim()) {
      try {
        const existing = suppliers.find(s => s.name.toLowerCase() === supplierName.toLowerCase());
        if (existing) {
          finalSupplierId = existing.id;
          finalSupplierName = existing.name;
        } else {
          const docRef = await addDoc(collection(db, 'suppliers'), {
            name: supplierName.trim(),
            phone: '',
            email: '',
            address: ''
          });
          finalSupplierId = docRef.id;
          finalSupplierName = supplierName.trim();
          toast.success(`Fournisseur "${finalSupplierName}" ajouté à la base`);
        }
      } catch (error) {
        toast.error('Erreur lors de l\'enregistrement du fournisseur');
        return;
      }
    }

    if (!finalSupplierId || !finalSupplierName) {
      toast.error('Veuillez saisir un fournisseur');
      return;
    }

    if (items.some(item => !item.designation || !item.category)) {
      toast.error('Tous les articles doivent avoir une désignation et une catégorie');
      return;
    }
    
    setLoading(true);
    try {
      const orderData = {
        supplierId: finalSupplierId,
        supplierName: finalSupplierName,
        orderedItems: items,
        managerId: userProfile.staffId,
      };

      if (initialOrder) {
        await updateDoc(doc(db, 'orders', initialOrder.id), {
          ...orderData,
          status: 'pending'
        });
        toast.success('Commande mise à jour');
      } else {
        await addDoc(collection(db, 'orders'), {
          ...orderData,
          status: 'pending',
          createdAt: new Date().toISOString()
        });
        toast.success('Bon de commande créé');
      }
      onSuccess();
    } catch {
      toast.error(initialOrder ? 'Erreur lors de la mise à jour' : 'Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Sélection du fournisseur avec autocomplétion */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Fournisseur *
        </label>
        <SupplierInput
          suppliers={suppliers}
          value={supplierId}
          onChange={handleSupplierChange}
        />
        <p className="text-xs text-slate-400 mt-1.5">
          {supplierId && suppliers.some(s => s.id === supplierId)
            ? '✓ Fournisseur existant sélectionné'
            : supplierId
            ? '✏️ Nouveau fournisseur - sera ajouté à la base'
            : 'Saisissez un nom ou sélectionnez un fournisseur existant'}
        </p>
      </div>

      {/* Articles */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-slate-700">Articles *</label>
          <button
            type="button"
            onClick={addItem}
            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            <Plus size={14} /> Ajouter un article
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item, i) => (
            <div key={i} className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <div className="grid grid-cols-12 gap-2 items-start">
                <div className="col-span-5">
                  <input
                    required
                    placeholder="Désignation"
                    value={item.designation}
                    onChange={(e) => updateItem(i, 'designation', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>
                <div className="col-span-4">
                  <select
                    required
                    value={item.category}
                    onChange={(e) => updateItem(i, 'category', e.target.value)}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value="">Catégorie...</option>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    min={1}
                    required
                    value={item.quantity}
                    onChange={(e) => updateItem(i, 'quantity', Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>
                <div className="col-span-1 flex justify-center pt-2">
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(i)}
                      className="text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={loading || isSavingSupplier}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50"
      >
        {loading ? 'Enregistrement...' : 
         isSavingSupplier ? 'Enregistrement du fournisseur...' :
         initialOrder ? 'Mettre à jour' : 'Émettre le bon de commande'}
      </button>
    </form>
  );
};

export default OrderForm;