// Orders.tsx
import React, { useEffect, useState } from 'react';
import { collection, doc, updateDoc, addDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthContext } from '../context/AuthContext';
import type { Order, Supplier } from '../types';
import Modal from '../components/UI/Modal';
import OrderForm from '../components/Orders/OrderForm';
import toast from 'react-hot-toast';
import { 
  Plus, 
  ShoppingBag, 
  Truck, 
  CheckCircle, 
  Clock, 
  X,
  Pencil,
  Trash2,
  Building2,
  MoreVertical,
  GripVertical,
  AlertCircle,
  Search
} from 'lucide-react';

// Composant pour les colonnes type Trello avec Drop Zone
const Column: React.FC<{
  title: string;
  icon: React.ReactNode;
  count: number;
  color: string;
  status: string;
  children: React.ReactNode;
  onDrop: (e: React.DragEvent, status: string) => void;
  onDragOver: (e: React.DragEvent) => void;
  isDraggingOver?: boolean;
}> = ({ title, icon, count, color, status, children, onDrop, onDragOver, isDraggingOver }) => {
  const statusColors: Record<string, string> = {
    pending: 'border-yellow-200 bg-yellow-50/50',
    sent: 'border-blue-200 bg-blue-50/50',
    received: 'border-green-200 bg-green-50/50',
    partially_received: 'border-orange-200 bg-orange-50/50',
    cancelled: 'border-red-200 bg-red-50/50'
  };

  const dropColors: Record<string, string> = {
    pending: 'border-yellow-400 bg-yellow-100',
    sent: 'border-blue-400 bg-blue-100',
    received: 'border-green-400 bg-green-100',
    partially_received: 'border-orange-400 bg-orange-100',
    cancelled: 'border-red-400 bg-red-100'
  };

  const bgColor = isDraggingOver ? dropColors[status] : statusColors[status];

  return (
    <div 
      className={`bg-slate-50/80 rounded-xl p-4 min-w-70 flex-1 border-2 border-dashed transition-colors ${bgColor}`}
      onDrop={(e) => onDrop(e, status)}
      onDragOver={onDragOver}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="font-semibold text-slate-700 text-sm">{title}</h3>
        </div>
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>
          {count}
        </span>
      </div>
      <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
        {children}
      </div>
    </div>
  );
};

// Carte de commande style Trello avec Drag
const OrderCard: React.FC<{
  order: Order;
  onReceive?: (id: string) => void;
  onEdit?: (order: Order) => void;
  onDelete?: (id: string) => void;
  onStatusChange?: (id: string, status: string) => void;
  showActions?: boolean;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnd: (e: React.DragEvent) => void;
}> = ({ 
  order, 
  onReceive, 
  onEdit, 
  onDelete, 
  onStatusChange,
  showActions = false,
  onDragStart,
  onDragEnd
}) => {
  const [showMenu, setShowMenu] = useState(false);

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700',
    sent: 'bg-blue-100 text-blue-700',
    received: 'bg-green-100 text-green-700',
    partially_received: 'bg-orange-100 text-orange-700',
    cancelled: 'bg-red-100 text-red-700'
  };

  const statusIcons = {
    pending: <Clock className="w-3 h-3" />,
    sent: <Truck className="w-3 h-3" />,
    received: <CheckCircle className="w-3 h-3" />,
    partially_received: <AlertCircle className="w-3 h-3" />,
    cancelled: <X className="w-3 h-3" />
  };

  const statusLabels = {
    pending: 'En attente',
    sent: 'Envoyée',
    received: 'Reçue',
    partially_received: 'Partielle',
    cancelled: 'Annulée'
  };

  return (
    <div 
      draggable
      onDragStart={(e) => onDragStart(e, order.id)}
      onDragEnd={onDragEnd}
      className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow cursor-grab active:cursor-grabbing"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <GripVertical className="w-4 h-4 text-slate-300 flex-shrink-0" />
            <Building2 className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <p className="font-medium text-slate-800 text-sm truncate">
              {order.supplierName}
            </p>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {order.orderedItems.slice(0, 3).map((item, i) => (
              <span key={i} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                {item.quantity}× {item.designation}
              </span>
            ))}
            {order.orderedItems.length > 3 && (
              <span className="text-xs text-slate-400">+{order.orderedItems.length - 3}</span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
            <span>{new Date(order.createdAt).toLocaleDateString('fr-FR')}</span>
            <span className="w-1 h-1 rounded-full bg-slate-300" />
            <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${statusColors[order.status]}`}>
              {statusIcons[order.status]}
              <span className="capitalize text-xs">
                {statusLabels[order.status]}
              </span>
            </div>
            {order.receivedAt && (
              <>
                <span className="w-1 h-1 rounded-full bg-slate-300" />
                <span>Reçu le {new Date(order.receivedAt).toLocaleDateString('fr-FR')}</span>
              </>
            )}
          </div>
        </div>
        
        {showActions && (
          <div className="relative flex-shrink-0 ml-2">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1 hover:bg-slate-100 rounded"
            >
              <MoreVertical className="w-4 h-4 text-slate-400" />
            </button>
            {showMenu && (
              <div className="absolute right-0 mt-1 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-10">
                {/* Changement de statut rapide */}
                {order.status !== 'pending' && onStatusChange && (
                  <button
                    onClick={() => { onStatusChange(order.id, 'pending'); setShowMenu(false); }}
                    className="w-full text-left px-3 py-1.5 text-sm text-yellow-600 hover:bg-yellow-50 flex items-center gap-2"
                  >
                    <Clock className="w-3 h-3" /> Mettre en attente
                  </button>
                )}
                {order.status !== 'sent' && onStatusChange && order.status !== 'cancelled' && (
                  <button
                    onClick={() => { onStatusChange(order.id, 'sent'); setShowMenu(false); }}
                    className="w-full text-left px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2"
                  >
                    <Truck className="w-3 h-3" /> Marquer comme envoyée
                  </button>
                )}
                {order.status !== 'received' && onReceive && (
                  <button
                    onClick={() => { onReceive(order.id); setShowMenu(false); }}
                    className="w-full text-left px-3 py-1.5 text-sm text-green-600 hover:bg-green-50 flex items-center gap-2"
                  >
                    <CheckCircle className="w-3 h-3" /> Réceptionner
                  </button>
                )}
                {order.status !== 'partially_received' && onStatusChange && order.status !== 'cancelled' && (
                  <button
                    onClick={() => { onStatusChange(order.id, 'partially_received'); setShowMenu(false); }}
                    className="w-full text-left px-3 py-1.5 text-sm text-orange-600 hover:bg-orange-50 flex items-center gap-2"
                  >
                    <AlertCircle className="w-3 h-3" /> Réception partielle
                  </button>
                )}
                {order.status !== 'cancelled' && onStatusChange && order.status !== 'received' && (
                  <button
                    onClick={() => { 
                      if (confirm('Annuler cette commande ?')) {
                        onStatusChange(order.id, 'cancelled');
                        setShowMenu(false);
                      }
                    }}
                    className="w-full text-left px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 border-t border-slate-100"
                  >
                    <X className="w-3 h-3" /> Annuler la commande
                  </button>
                )}
                {onEdit && (
                  <button
                    onClick={() => { onEdit(order); setShowMenu(false); }}
                    className="w-full text-left px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 flex items-center gap-2 border-t border-slate-100"
                  >
                    <Pencil className="w-3 h-3" /> Modifier
                  </button>
                )}
                {onDelete && (
                  <button
                    onClick={() => { onDelete(order.id); setShowMenu(false); }}
                    className="w-full text-left px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <Trash2 className="w-3 h-3" /> Supprimer
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Formulaire de fournisseur
const SupplierForm: React.FC<{
  onSuccess: () => void;
  onCancel: () => void;
}> = ({ onSuccess, onCancel }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      toast.error('Le nom et le téléphone sont requis');
      return;
    }
    setLoading(true);
    try {
      await addDoc(collection(db, 'suppliers'), { name, phone, email, address });
      toast.success('Fournisseur ajouté avec succès');
      onSuccess();
    } catch {
      toast.error('Erreur lors de l\'ajout');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Nom *</label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Nom du fournisseur"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Téléphone *</label>
        <input
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Numéro de téléphone"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Email"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Adresse</label>
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Adresse"
        />
      </div>
      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          {loading ? 'Ajout...' : 'Ajouter le fournisseur'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 border border-slate-200 hover:bg-slate-50 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Annuler
        </button>
      </div>
    </form>
  );
};

// Main Orders Component
const Orders: React.FC = () => {
  const { userProfile } = useAuthContext();
  const [orders, setOrders] = useState<Order[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [draggedOrderId, setDraggedOrderId] = useState<string | null>(null);
  const [draggingOverStatus, setDraggingOverStatus] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const unsubOrders = onSnapshot(collection(db, 'orders'), (snap) => {
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Order)));
      setLoadingOrders(false);
    }, (error) => {
      console.error('Error fetching orders:', error);
      toast.error('Erreur de synchronisation des commandes');
      setLoadingOrders(false);
    });

    const unsubSuppliers = onSnapshot(collection(db, 'suppliers'), (snap) => {
      setSuppliers(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Supplier)));
      setLoadingSuppliers(false);
    }, (error) => {
      console.error('Error fetching suppliers:', error);
      toast.error('Erreur de synchronisation des fournisseurs');
      setLoadingSuppliers(false);
    });

    return () => {
      unsubOrders();
      unsubSuppliers();
    };
  }, []);

  // Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedOrderId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedOrderId(null);
    setDraggingOverStatus(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    const orderId = draggedOrderId;
    setDraggedOrderId(null);
    setDraggingOverStatus(null);

    if (!orderId) return;

    // Vérifier si le statut a vraiment changé
    const order = orders.find(o => o.id === orderId);
    if (!order || order.status === newStatus) return;

    try {
      await updateDoc(doc(db, 'orders', orderId), { 
        status: newStatus,
        ...(newStatus === 'received' ? { receivedAt: new Date().toISOString() } : {})
      });
      
      const statusLabels: Record<string, string> = {
        pending: 'en attente',
        sent: 'envoyée',
        received: 'reçue',
        partially_received: 'partiellement reçue',
        cancelled: 'annulée'
      };
      
      toast.success(`Commande ${statusLabels[newStatus] || newStatus}`);
    } catch (error) {
      console.error('Error updating order:', error);
      toast.error('Erreur lors de la mise à jour du statut');
    }
  };

  // Status change handler
  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'orders', id), { 
        status: newStatus,
        ...(newStatus === 'received' ? { receivedAt: new Date().toISOString() } : {})
      });
      const statusLabels: Record<string, string> = {
        pending: 'en attente',
        sent: 'envoyée',
        received: 'reçue',
        partially_received: 'partiellement reçue',
        cancelled: 'annulée'
      };
      toast.success(`Commande ${statusLabels[newStatus] || newStatus}`);
    } catch (error) {
      console.error('Error updating order status:', error);
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const handleReceive = async (id: string) => {
    try {
      await updateDoc(doc(db, 'orders', id), {
        status: 'received',
        receivedAt: new Date().toISOString()
      });
      toast.success('Commande réceptionnée');
    } catch {
      toast.error('Erreur lors de la réception');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette commande ?')) return;
    try {
      await updateDoc(doc(db, 'orders', id), { status: 'cancelled' });
      toast.success('Commande annulée');
    } catch {
      toast.error('Erreur lors de l\'annulation');
    }
  };

  const isManager = userProfile?.role === 'service_manager';
  const isStorekeeper = userProfile?.role === 'storekeeper';

  // Filtrer les commandes par recherche et trier de la plus récente à la plus ancienne
  const filteredAndSortedOrders = orders
    .filter((o) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        o.supplierName?.toLowerCase().includes(q) ||
        o.orderedItems.some(item => item.designation.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Filtrer les commandes par statut
  const pendingOrders = filteredAndSortedOrders.filter(o => o.status === 'pending');
  const sentOrders = filteredAndSortedOrders.filter(o => o.status === 'sent');
  const receivedOrders = filteredAndSortedOrders.filter(o => o.status === 'received');
  const partiallyReceivedOrders = filteredAndSortedOrders.filter(o => o.status === 'partially_received');
  const cancelledOrders = filteredAndSortedOrders.filter(o => o.status === 'cancelled');

  if (loadingOrders || loadingSuppliers) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-slate-200"></div>
          <div className="mt-4 text-slate-400">Chargement des commandes...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <ShoppingBag className="w-6 h-6 text-blue-500" />
            Commandes fournisseurs
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {orders.length} commandes au total 
            {orders.filter(o => o.status === 'pending' || o.status === 'sent').length > 0 && (
              <span className="ml-2 text-yellow-600">
                • {orders.filter(o => o.status === 'pending' || o.status === 'sent').length} en cours
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-3">
          {isManager && (
            <>
              <button
                onClick={() => setIsSupplierModalOpen(true)}
                className="flex items-center gap-2 border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                <Building2 className="w-4 h-4" />
                Fournisseurs
              </button>
              <button
                onClick={() => {
                  setEditingOrder(null);
                  setIsModalOpen(true);
                }}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Nouvelle commande
              </button>
            </>
          )}
        </div>
      </div>

      {/* Barre de recherche */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher par fournisseur, article..."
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

      {/* Vue Trello - Colonnes avec Drag & Drop */}
      <div className="flex gap-4 overflow-x-auto pb-2">
        <Column
          title="En attente"
          icon={<Clock className="w-4 h-4 text-yellow-500" />}
          count={pendingOrders.length}
          color="bg-yellow-100 text-yellow-700"
          status="pending"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          isDraggingOver={draggingOverStatus === 'pending'}
        >
          {pendingOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onReceive={isStorekeeper ? handleReceive : undefined}
              onEdit={isManager ? (o) => { setEditingOrder(o); setIsModalOpen(true); } : undefined}
              onDelete={isManager ? handleDelete : undefined}
              onStatusChange={isManager ? handleStatusChange : undefined}
              showActions={isManager || isStorekeeper}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            />
          ))}
          {pendingOrders.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-6">Aucune commande en attente</p>
          )}
        </Column>

        <Column
          title="Envoyées"
          icon={<Truck className="w-4 h-4 text-blue-500" />}
          count={sentOrders.length}
          color="bg-blue-100 text-blue-700"
          status="sent"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          isDraggingOver={draggingOverStatus === 'sent'}
        >
          {sentOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onReceive={isStorekeeper ? handleReceive : undefined}
              onEdit={isManager ? (o) => { setEditingOrder(o); setIsModalOpen(true); } : undefined}
              onDelete={isManager ? handleDelete : undefined}
              onStatusChange={isManager ? handleStatusChange : undefined}
              showActions={isManager || isStorekeeper}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            />
          ))}
          {sentOrders.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-6">Aucune commande envoyée</p>
          )}
        </Column>

        <Column
          title="Partiellement reçues"
          icon={<AlertCircle className="w-4 h-4 text-orange-500" />}
          count={partiallyReceivedOrders.length}
          color="bg-orange-100 text-orange-700"
          status="partially_received"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          isDraggingOver={draggingOverStatus === 'partially_received'}
        >
          {partiallyReceivedOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onReceive={isStorekeeper ? handleReceive : undefined}
              onEdit={isManager ? (o) => { setEditingOrder(o); setIsModalOpen(true); } : undefined}
              onDelete={isManager ? handleDelete : undefined}
              onStatusChange={isManager ? handleStatusChange : undefined}
              showActions={isManager || isStorekeeper}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            />
          ))}
          {partiallyReceivedOrders.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-6">Aucune réception partielle</p>
          )}
        </Column>

        <Column
          title="Reçues"
          icon={<CheckCircle className="w-4 h-4 text-green-500" />}
          count={receivedOrders.length}
          color="bg-green-100 text-green-700"
          status="received"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          isDraggingOver={draggingOverStatus === 'received'}
        >
          {receivedOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onEdit={isManager ? (o) => { setEditingOrder(o); setIsModalOpen(true); } : undefined}
              onDelete={isManager ? handleDelete : undefined}
              onStatusChange={isManager ? handleStatusChange : undefined}
              showActions={isManager}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            />
          ))}
          {receivedOrders.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-6">Aucune commande reçue</p>
          )}
        </Column>

        <Column
          title="Annulées"
          icon={<X className="w-4 h-4 text-red-500" />}
          count={cancelledOrders.length}
          color="bg-red-100 text-red-700"
          status="cancelled"
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          isDraggingOver={draggingOverStatus === 'cancelled'}
        >
          {cancelledOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onEdit={isManager ? (o) => { setEditingOrder(o); setIsModalOpen(true); } : undefined}
              onDelete={isManager ? handleDelete : undefined}
              onStatusChange={isManager ? handleStatusChange : undefined}
              showActions={isManager}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            />
          ))}
          {cancelledOrders.length === 0 && (
            <p className="text-sm text-slate-400 text-center py-6">Aucune commande annulée</p>
          )}
        </Column>
      </div>

      {/* Modal Commande */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingOrder(null); }}
        title={editingOrder ? 'Modifier la commande' : 'Nouvelle commande fournisseur'}
        size="lg"
      >
        <OrderForm
          key={editingOrder?.id || 'new'}
          initialOrder={editingOrder || undefined}
          suppliers={suppliers}
          onSuccess={() => {
            setIsModalOpen(false);
            setEditingOrder(null);
          }}
        />
      </Modal>

      {/* Modal Fournisseur */}
      <Modal
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        title="Ajouter un fournisseur"
        size="md"
      >
        <SupplierForm
          onSuccess={() => {
            setIsSupplierModalOpen(false);
          }}
          onCancel={() => setIsSupplierModalOpen(false)}
        />
      </Modal>
    </div>
  );
};

export default Orders;
