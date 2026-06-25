// Reports.tsx
import React, { useEffect, useState } from 'react';
import { collection, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Equipment, Assignment, AppUser, Order, UserRole } from '../types';
import Badge from '../components/UI/Badge';
import toast from 'react-hot-toast';
import { 
  LayoutGrid, 
  List, 
  Edit2, 
  X, 
  GripVertical,
  Search,
  ChevronDown,
  ChevronUp,
  User,
  Package,
  ClipboardList,
  ShoppingCart,
  ArrowUpDown,
} from 'lucide-react';

// Composant pour le Drag & Drop
const DraggableCard: React.FC<{
  id: string;
  children: React.ReactNode;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnd: (e: React.DragEvent) => void;
}> = ({ id, children, onDragStart, onDragEnd }) => {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, id)}
      onDragEnd={onDragEnd}
      className="cursor-grab active:cursor-grabbing"
    >
      {children}
    </div>
  );
};

// Composant pour la zone de drop
const DropZone: React.FC<{
  status: string;
  children: React.ReactNode;
  onDrop: (e: React.DragEvent, status: string) => void;
  onDragOver: (e: React.DragEvent) => void;
  count: number;
}> = ({ status, children, onDrop, onDragOver, count }) => {
  const statusLabels: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
    pending: { 
      label: 'En attente', 
      color: 'bg-yellow-50 border-yellow-200',
      icon: <div className="w-2 h-2 rounded-full bg-yellow-500" />
    },
    sent: { 
      label: 'Envoyées', 
      color: 'bg-blue-50 border-blue-200',
      icon: <div className="w-2 h-2 rounded-full bg-blue-500" />
    },
    received: { 
      label: 'Reçues', 
      color: 'bg-green-50 border-green-200',
      icon: <div className="w-2 h-2 rounded-full bg-green-500" />
    },
    cancelled: { 
      label: 'Annulées', 
      color: 'bg-red-50 border-red-200',
      icon: <div className="w-2 h-2 rounded-full bg-red-500" />
    },
    partially_received: { 
      label: 'Partiellement reçues', 
      color: 'bg-orange-50 border-orange-200',
      icon: <div className="w-2 h-2 rounded-full bg-orange-500" />
    },
  };

  const info = statusLabels[status] || statusLabels.pending;

  return (
    <div
      onDrop={(e) => onDrop(e, status)}
      onDragOver={onDragOver}
      className={`border-2 border-dashed rounded-xl p-3 min-h-[200px] transition-colors ${info.color}`}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {info.icon}
          <span className="font-medium text-sm text-slate-700">{info.label}</span>
        </div>
        <span className="text-xs bg-white px-2 py-0.5 rounded-full text-slate-500">
          {count}
        </span>
      </div>
      <div className="space-y-2">
        {children}
      </div>
    </div>
  );
};

// Composant de carte pour la vue grille
const OrderCard: React.FC<{
  order: Order;
  onClick?: () => void;
}> = ({ order, onClick }) => {
  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700',
    sent: 'bg-blue-100 text-blue-700',
    received: 'bg-green-100 text-green-700',
    partially_received: 'bg-orange-100 text-orange-700',
    cancelled: 'bg-red-100 text-red-700'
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
      onClick={onClick}
      className="bg-white border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <p className="font-medium text-slate-800 text-sm truncate">
              {order.supplierName}
            </p>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {order.orderedItems.slice(0, 2).map((item, i) => (
              <span key={i} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                {item.quantity}× {item.designation}
              </span>
            ))}
            {order.orderedItems.length > 2 && (
              <span className="text-xs text-slate-400">+{order.orderedItems.length - 2}</span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
            <span>{new Date(order.createdAt).toLocaleDateString('fr-FR')}</span>
            <span className="w-1 h-1 rounded-full bg-slate-300" />
            <span className={`px-2 py-0.5 rounded-full ${statusColors[order.status]}`}>
              {statusLabels[order.status]}
            </span>
          </div>
        </div>
        <GripVertical className="w-4 h-4 text-slate-300 flex-shrink-0" />
      </div>
    </div>
  );
};

// Composant de ligne pour la vue tableau
const OrderRow: React.FC<{
  order: Order;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnd: (e: React.DragEvent) => void;
}> = ({ order, onDragStart, onDragEnd }) => {
  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700',
    sent: 'bg-blue-100 text-blue-700',
    received: 'bg-green-100 text-green-700',
    partially_received: 'bg-orange-100 text-orange-700',
    cancelled: 'bg-red-100 text-red-700'
  };

  const statusLabels = {
    pending: 'En attente',
    sent: 'Envoyée',
    received: 'Reçue',
    partially_received: 'Partielle',
    cancelled: 'Annulée'
  };

  return (
    <tr 
      draggable
      onDragStart={(e) => onDragStart(e, order.id)}
      onDragEnd={onDragEnd}
      className="hover:bg-slate-50 cursor-grab active:cursor-grabbing"
    >
      <td className="px-4 py-3">
        <GripVertical className="w-4 h-4 text-slate-300" />
      </td>
      <td className="px-4 py-3 font-medium text-slate-800">{order.supplierName}</td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-1">
          {order.orderedItems.slice(0, 3).map((item, i) => (
            <span key={i} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
              {item.quantity}× {item.designation}
            </span>
          ))}
          {order.orderedItems.length > 3 && (
            <span className="text-xs text-slate-400">+{order.orderedItems.length - 3}</span>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-slate-500">
        {new Date(order.createdAt).toLocaleDateString('fr-FR')}
      </td>
      <td className="px-4 py-3">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}>
          {statusLabels[order.status]}
        </span>
      </td>
      <td className="px-4 py-3 text-slate-500 text-xs">
        {order.managerId}
      </td>
    </tr>
  );
};

// Modal d'édition utilisateur
const EditUserModal: React.FC<{
  user: AppUser | null;
  onClose: () => void;
  onSave: (userId: string, role: UserRole) => void;
}> = ({ user, onClose, onSave }) => {
  const [role, setRole] = useState<UserRole>(user?.role || 'user');

  if (!user) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-slate-800">Modifier l'utilisateur</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="text-sm text-slate-500">Utilisateur</label>
            <p className="font-medium text-slate-800">{user.firstName} {user.lastName}</p>
          </div>
          <div>
            <label className="text-sm text-slate-500">Email</label>
            <p className="text-slate-700">{user.email}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Rôle</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="user">Utilisateur</option>
              <option value="storekeeper">Magasinier</option>
              <option value="service_manager">Chef de service</option>
            </select>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={() => onSave(user.uid, role)}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Enregistrer
          </button>
          <button
            onClick={onClose}
            className="flex-1 border border-slate-200 hover:bg-slate-50 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
};

// Component principal
const Reports: React.FC = () => {
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'stock' | 'assignments' | 'users' | 'orders'>('stock');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<string>('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [draggedOrderId, setDraggedOrderId] = useState<string | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [eqSnap, assignSnap, userSnap, orderSnap] = await Promise.all([
        getDocs(collection(db, 'equipment')),
        getDocs(collection(db, 'assignments')),
        getDocs(collection(db, 'users')),
        getDocs(collection(db, 'orders')),
      ]);
      setEquipmentList(eqSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment)));
      setAssignments(assignSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Assignment)));
      setUsers(userSnap.docs.map((d) => ({ uid: d.id, ...d.data() } as AppUser)));
      setOrders(orderSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Order)));
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // Drag & Drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedOrderId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedOrderId(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    const orderId = draggedOrderId;
    if (!orderId) return;

    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus });
      toast.success(`Commande mise à jour vers ${newStatus}`);
      fetchAll();
    } catch (error) {
      console.error('Error updating order:', error);
      toast.error('Erreur lors de la mise à jour');
    }
    setDraggedOrderId(null);
  };

  // Fonction pour mettre à jour le rôle d'un utilisateur
  const handleUpdateUserRole = async (userId: string, role: UserRole) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role });
      toast.success('Rôle mis à jour avec succès');
      fetchAll();
      setEditingUser(null);
    } catch (error) {
      console.error('Error updating user role:', error);
      toast.error('Erreur lors de la mise à jour du rôle');
    }
  };

  // Fonctions de tri
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection(field.toLowerCase().includes('date') || field.endsWith('At') ? 'desc' : 'asc');
    }
  };

  const getSortIcon = (field: string) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3" />;
    return sortDirection === 'asc' ? 
      <ChevronUp className="w-3 h-3" /> : 
      <ChevronDown className="w-3 h-3" />;
  };

  const normalize = (value?: string | number | null) => String(value ?? '').toLowerCase();
  const parseDate = (value?: string | null) => {
    if (!value) return 0;
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
  };
  const sortByDateDesc = <T,>(data: T[], getDate: (item: T) => string | undefined) =>
    [...data].sort((a, b) => parseDate(getDate(b)) - parseDate(getDate(a)));

  // Filtrage
  const filterEquipment = (equipment: Equipment[]) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return equipment;
    return equipment.filter((e) =>
      normalize(e.serialNumber).includes(q) ||
      normalize(e.designation).includes(q) ||
      normalize(e.category).includes(q) ||
      normalize(e.brand).includes(q) ||
      normalize(e.model).includes(q) ||
      normalize(e.status).includes(q)
    );
  };

  const filterAssignments = (assignmentList: Assignment[]) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return assignmentList;
    return assignmentList.filter((a) =>
      normalize(a.designation).includes(q) ||
      normalize(a.serialNumber).includes(q) ||
      normalize(a.userName).includes(q) ||
      normalize(a.departmentId).includes(q) ||
      normalize(a.date).includes(q) ||
      normalize(a.time).includes(q)
    );
  };

  const filterOrders = (orders: Order[]) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(o => 
      normalize(o.supplierName).includes(q) ||
      normalize(o.status).includes(q) ||
      normalize(o.managerId).includes(q) ||
      o.orderedItems.some(item =>
        normalize(item.designation).includes(q) ||
        normalize(item.category).includes(q) ||
        normalize(item.quantity).includes(q)
      )
    );
  };

  const filterUsers = (users: AppUser[]) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return users;
    return users.filter(u =>
      normalize(u.firstName).includes(q) ||
      normalize(u.lastName).includes(q) ||
      normalize(u.email).includes(q) ||
      normalize(u.staffId).includes(q) ||
      normalize(u.department).includes(q) ||
      normalize(u.role).includes(q)
    );
  };

  // Tri des données
  const sortData = (data: any[], field: string) => {
    if (!field) return sortByDateDesc(data, (item) => item.createdAt ?? item.entryDate ?? item.date);
    return [...data].sort((a, b) => {
      let aVal = a[field];
      let bVal = b[field];
      if (field.toLowerCase().includes('date') || field.endsWith('At')) {
        aVal = parseDate(aVal);
        bVal = parseDate(bVal);
      }
      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  };

  const tabs = [
    { key: 'stock', label: `Stock (${equipmentList.length})`, icon: Package },
    { key: 'assignments', label: `Affectations (${assignments.length})`, icon: ClipboardList },
    { key: 'users', label: `Utilisateurs (${users.length})`, icon: User },
    { key: 'orders', label: `Commandes (${orders.length})`, icon: ShoppingCart },
  ] as const;

  const filteredStock = sortByDateDesc(filterEquipment(equipmentList), (eq) => eq.entryDate);
  const filteredAssignments = sortByDateDesc(
    filterAssignments(assignments),
    (assignment) => `${assignment.date}T${assignment.time || '00:00:00'}`
  );
  const filteredUsers = [...filterUsers(users)].sort((a, b) =>
    `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'fr')
  );

  // Rendu du contenu des commandes
  const renderOrdersContent = () => {
    const filteredOrders = filterOrders(orders);
    const sortedOrders = sortData(filteredOrders, sortField);

    if (viewMode === 'grid') {
      // Vue grille avec Drag & Drop par statut
      const ordersByStatus = {
        pending: sortedOrders.filter(o => o.status === 'pending'),
        sent: sortedOrders.filter(o => o.status === 'sent'),
        received: sortedOrders.filter(o => o.status === 'received'),
        cancelled: sortedOrders.filter(o => o.status === 'cancelled'),
        partially_received: sortedOrders.filter(o => o.status === 'partially_received'),
      };

      return (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {Object.entries(ordersByStatus).map(([status, items]) => (
            <DropZone
              key={status}
              status={status}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              count={items.length}
            >
              {items.map(order => (
                <DraggableCard
                  key={order.id}
                  id={order.id}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                >
                  <OrderCard order={order} />
                </DraggableCard>
              ))}
              {items.length === 0 && (
                <div className="text-center py-8 text-slate-400 text-sm">
                  Aucune commande
                </div>
              )}
            </DropZone>
          ))}
        </div>
      );
    }

    // Vue tableau
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 text-slate-400 w-10"></th>
              <th 
                className="text-left px-4 py-3 text-slate-600 font-medium cursor-pointer hover:text-slate-800"
                onClick={() => handleSort('supplierName')}
              >
                <div className="flex items-center gap-1">
                  Fournisseur {getSortIcon('supplierName')}
                </div>
              </th>
              <th className="text-left px-4 py-3 text-slate-600 font-medium">Articles</th>
              <th 
                className="text-left px-4 py-3 text-slate-600 font-medium cursor-pointer hover:text-slate-800"
                onClick={() => handleSort('createdAt')}
              >
                <div className="flex items-center gap-1">
                  Date {getSortIcon('createdAt')}
                </div>
              </th>
              <th 
                className="text-left px-4 py-3 text-slate-600 font-medium cursor-pointer hover:text-slate-800"
                onClick={() => handleSort('status')}
              >
                <div className="flex items-center gap-1">
                  Statut {getSortIcon('status')}
                </div>
              </th>
              <th className="text-left px-4 py-3 text-slate-600 font-medium">Émis par</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedOrders.map(order => (
              <OrderRow
                key={order.id}
                order={order}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              />
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
          <ClipboardList className="w-6 h-6 text-blue-500" />
          États & Rapports
        </h2>
      </div>

      {/* Barre d'outils */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Onglets */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-lg overflow-x-auto">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === key
                  ? 'bg-white text-slate-800 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        {/* Contrôles */}
        <div className="flex items-center gap-3">
          {/* Recherche */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-48"
            />
          </div>

          {/* Toggle vue */}
          {(activeTab === 'orders') && (
            <div className="flex bg-slate-100 rounded-lg p-0.5">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'table' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400'
                }`}
                title="Vue tableau"
              >
                <List size={18} />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition-colors ${
                  viewMode === 'grid' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400'
                }`}
                title="Vue grille"
              >
                <LayoutGrid size={18} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Contenu */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-slate-200"></div>
            <div className="mt-4 text-slate-400">Chargement...</div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm p-6">
          {/* Stock */}
          {activeTab === 'stock' && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">N° Série</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Désignation</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Catégorie</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Marque</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Entrée stock</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStock.map((eq) => (
                    <tr key={eq.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-slate-700">{eq.serialNumber}</td>
                      <td className="px-4 py-3 text-slate-800">{eq.designation}</td>
                      <td className="px-4 py-3 text-slate-600">{eq.category}</td>
                      <td className="px-4 py-3 text-slate-500">{eq.brand ?? '—'}</td>
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(eq.entryDate).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-4 py-3"><Badge value={eq.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredStock.length === 0 && (
                <p className="text-center py-10 text-slate-400">
                  {searchTerm ? `Aucun matériel correspondant à "${searchTerm}"` : 'Aucun matériel enregistré'}
                </p>
              )}
            </div>
          )}

          {/* Affectations */}
          {activeTab === 'assignments' && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Matériel</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">N° Série</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Bénéficiaire</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Service</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Date</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Heure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAssignments.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-800">{a.designation}</td>
                      <td className="px-4 py-3 font-mono text-slate-700">{a.serialNumber}</td>
                      <td className="px-4 py-3 text-slate-600">{a.userName}</td>
                      <td className="px-4 py-3 text-slate-500">{a.departmentId}</td>
                      <td className="px-4 py-3 text-slate-500">{a.date}</td>
                      <td className="px-4 py-3 text-slate-500">{a.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredAssignments.length === 0 && (
                <p className="text-center py-10 text-slate-400">
                  {searchTerm ? `Aucune affectation correspondant à "${searchTerm}"` : 'Aucune affectation enregistrée'}
                </p>
              )}
            </div>
          )}

          {/* Utilisateurs */}
          {activeTab === 'users' && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Matricule</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Nom complet</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Email</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Service</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Rôle</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-slate-700">{u.staffId}</td>
                      <td className="px-4 py-3 text-slate-800">{u.firstName} {u.lastName}</td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-slate-500">{u.department}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                          u.role === 'service_manager' ? 'bg-blue-100 text-blue-700' :
                          u.role === 'storekeeper' ? 'bg-green-100 text-green-700' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {u.role === 'service_manager' ? 'Chef de service' :
                           u.role === 'storekeeper' ? 'Magasinier' : 'Utilisateur'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setEditingUser(u)}
                          className="text-blue-600 hover:text-blue-800 transition-colors p-1"
                          title="Modifier le rôle"
                        >
                          <Edit2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredUsers.length === 0 && (
                <p className="text-center py-10 text-slate-400">
                  {searchTerm ? `Aucun utilisateur correspondant à "${searchTerm}"` : 'Aucun utilisateur enregistré'}
                </p>
              )}
            </div>
          )}

          {/* Commandes */}
          {activeTab === 'orders' && renderOrdersContent()}
        </div>
      )}

      {/* Modal d'édition utilisateur */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSave={handleUpdateUserRole}
        />
      )}
    </div>
  );
};

export default Reports;
