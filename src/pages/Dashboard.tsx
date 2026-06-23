// Dashboard.tsx
import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthContext } from '../context/AuthContext';
import { 
  Package, 
  ClipboardList, 
  CheckCircle, 
  AlertCircle,
  BarChart3
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,

  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from 'recharts';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const Dashboard: React.FC = () => {
  const { userProfile } = useAuthContext();
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    pendingRequests: 0,
    assigned: 0,
    defective: 0,
    ordersPending: 0,
    ordersReceived: 0,
    totalSuppliers: 0
  });
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [statusData, setStatusData] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        
        // Équipements
        const equipmentSnap = await getDocs(collection(db, 'equipment'));
        const equipmentData = equipmentSnap.docs.map(d => d.data());
        const total = equipmentSnap.size;
        const available = equipmentData.filter(d => d.status === 'available').length;
        const assigned = equipmentData.filter(d => d.status === 'assigned').length;
        const defective = equipmentData.filter(d => d.status === 'defective' || d.status === 'under_repair').length;

        // Demandes en attente
        const requestQ = query(collection(db, 'requests'), where('status', '==', 'pending'));
        const requestSnap = await getDocs(requestQ);

        // Commandes
        const ordersSnap = await getDocs(collection(db, 'orders'));
        const ordersData = ordersSnap.docs.map(d => d.data());
        const ordersPending = ordersData.filter(d => d.status === 'pending' || d.status === 'sent').length;
        const ordersReceived = ordersData.filter(d => d.status === 'received').length;

        // Fournisseurs
        const suppliersSnap = await getDocs(collection(db, 'suppliers'));

        // Catégories
        const categoryMap = new Map();
        equipmentData.forEach(eq => {
          const cat = eq.category || 'Autre';
          categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
        });
        const catData = Array.from(categoryMap.entries()).map(([name, value]) => ({ name, value }));
        setCategoryData(catData);

        // Statuts
        const statusMap = new Map();
        equipmentData.forEach(eq => {
          const status = eq.status || 'unknown';
          statusMap.set(status, (statusMap.get(status) || 0) + 1);
        });
        const statData = Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));
        setStatusData(statData);

        // Activité récente (dernières commandes et demandes)
        const recentOrders = ordersSnap.docs
          .slice(0, 5)
          .map(d => ({ ...d.data(), id: d.id, type: 'order' }));
        const recentRequests = requestSnap.docs
          .slice(0, 5)
          .map(d => ({ ...d.data(), id: d.id, type: 'request' }));
        
        const allRecent = [...recentOrders, ...recentRequests]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 6);
        
        setRecentActivity(allRecent);

        setStats({
          total,
          available,
          pendingRequests: requestSnap.size,
          assigned,
          defective,
          ordersPending,
          ordersReceived,
          totalSuppliers: suppliersSnap.size
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  // Données pour le radar chart (performance)
  const radarData = [
    { subject: 'Stock', value: stats.total > 0 ? Math.min((stats.available / stats.total) * 100, 100) : 0 },
    { subject: 'Commandes', value: stats.ordersReceived > 0 ? Math.min((stats.ordersReceived / (stats.ordersPending + stats.ordersReceived || 1)) * 100, 100) : 0 },
    { subject: 'Demandes', value: stats.pendingRequests > 0 ? Math.min((1 - stats.pendingRequests / 20) * 100, 100) : 100 },
    { subject: 'Matériel', value: stats.total > 0 ? Math.min((stats.assigned / stats.total) * 100, 100) : 0 },
  ];

  // Données de tendance simulées (seraient remplacées par des données réelles)
  const trendData = [
    { month: 'Jan', commandes: 4, livraisons: 2 },
    { month: 'Fév', commandes: 6, livraisons: 4 },
    { month: 'Mar', commandes: 3, livraisons: 5 },
    { month: 'Avr', commandes: 7, livraisons: 6 },
    { month: 'Mai', commandes: 5, livraisons: 8 },
    { month: 'Jun', commandes: 9, livraisons: 7 },
  ];


  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-slate-200"></div>
          <div className="mt-4 text-slate-400">Chargement...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <BarChart3 className="w-6 h-6 text-blue-500" />
            Tableau de bord
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Bonjour, {userProfile?.firstName} {userProfile?.lastName} 👋
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-medium rounded-full">
            {userProfile?.role === 'service_manager' ? 'Chef de service' : 'Magasinier'}
          </span>
          <span className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded-full">
            {userProfile?.department}
          </span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-4 hover:shadow-md transition-shadow">
          <div className="p-3 bg-blue-50 rounded-lg">
            <Package className="w-5 h-5 text-blue-500" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Total matériels</p>
            <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-4 hover:shadow-md transition-shadow">
          <div className="p-3 bg-green-50 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-500" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Disponibles</p>
            <p className="text-2xl font-bold text-slate-800">{stats.available}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-4 hover:shadow-md transition-shadow">
          <div className="p-3 bg-orange-50 rounded-lg">
            <ClipboardList className="w-5 h-5 text-orange-500" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Demandes en attente</p>
            <p className="text-2xl font-bold text-slate-800">{stats.pendingRequests}</p>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-4 hover:shadow-md transition-shadow">
          <div className="p-3 bg-red-50 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">Défectueux / Réparation</p>
            <p className="text-2xl font-bold text-slate-800">{stats.defective}</p>
          </div>
        </div>
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Catégories */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Répartition par catégorie</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" fontSize={11} tick={{ fill: '#64748b' }} />
                <YAxis fontSize={11} tick={{ fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
                  }}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Statut */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Statut des équipements</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {statusData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0'
                  }}
                />
                <Legend 
                  layout="vertical"
                  align="right"
                  verticalAlign="middle"
                  wrapperStyle={{ fontSize: '11px', paddingLeft: '10px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tendance */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Activité des commandes</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" fontSize={11} tick={{ fill: '#64748b' }} />
                <YAxis fontSize={11} tick={{ fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0'
                  }}
                />
                <Area type="monotone" dataKey="commandes" stroke="#3b82f6" fill="#93c5fd" />
                <Area type="monotone" dataKey="livraisons" stroke="#22c55e" fill="#86efac" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Radar Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Performance globale</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" fontSize={10} tick={{ fill: '#64748b' }} />
                <PolarRadiusAxis fontSize={10} tick={{ fill: '#64748b' }} domain={[0, 100]} />
                <Radar
                  name="Performance"
                  dataKey="value"
                  stroke="#3b82f6"
                  fill="#93c5fd"
                  fillOpacity={0.6}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0'
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Activité récente */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-700">Activité récente</h3>
          <span className="text-xs text-slate-400">Dernières 24h</span>
        </div>
        <div className="space-y-2">
          {recentActivity.length > 0 ? (
            recentActivity.map((item, index) => (
              <div key={index} className="flex items-center gap-4 py-2 border-b border-slate-100 last:border-0">
                <div className={`w-2 h-2 rounded-full ${
                  item.type === 'order' ? 'bg-blue-500' : 'bg-orange-500'
                }`} />
                <div className="flex-1">
                  <p className="text-sm text-slate-800">
                    {item.type === 'order' ? 'Commande' : 'Demande'} 
                    <span className="font-medium"> {item.supplierName || item.userName}</span>
                  </p>
                  <p className="text-xs text-slate-400">
                    {item.orderedItems ? `${item.orderedItems.length} articles` : `${item.quantity} x ${item.requestedDesignation}`}
                  </p>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(item.createdAt).toLocaleDateString('fr-FR')}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400 text-center py-4">Aucune activité récente</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;