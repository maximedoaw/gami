// Dashboard.tsx
import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthContext } from '../context/AuthContext';
import {
  Package,
  ClipboardList,
  CheckCircle,
  AlertCircle,
  BarChart3,
  ShoppingCart,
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
  Radar,
} from 'recharts';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

// Tooltip personnalisé pour afficher les valeurs proprement
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-xs">
        <p className="font-semibold text-slate-700 mb-1">{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color }}>
            {p.name} : <strong>{p.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const Dashboard: React.FC = () => {
  const { userProfile } = useAuthContext();

  const [stats, setStats] = useState({
    totalItems: 0,        // nombre total d'entrées catalogue
    totalUnits: 0,        // somme de toutes les quantités en stock
    availableUnits: 0,    // unités avec status=available
    pendingRequests: 0,
    assigned: 0,
    defective: 0,
    ordersPending: 0,
    ordersReceived: 0,
    totalSuppliers: 0,
  });

  // Données pour les diagrammes par produit
  const [productStockData, setProductStockData] = useState<any[]>([]);   // bar chart stock par produit
  const [productStatusData, setProductStatusData] = useState<any[]>([]);  // pie chart statuts
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  // Raw data states
  const [equipmentData, setEquipmentData] = useState<any[]>([]);
  const [requestsData, setRequestsData] = useState<any[]>([]);
  const [ordersData, setOrdersData] = useState<any[]>([]);
  const [suppliersCount, setSuppliersCount] = useState(0);

  const [loading, setLoading] = useState(true);

  // Set up listeners for realtime updates
  useEffect(() => {
    setLoading(true);
    let isInitialLoad = { eq: false, req: false, ord: false, sup: false };
    const checkLoading = () => {
      if (isInitialLoad.eq && isInitialLoad.req && isInitialLoad.ord && isInitialLoad.sup) {
        setLoading(false);
      }
    };

    const unsubEq = onSnapshot(collection(db, 'equipment'), (snap) => {
      setEquipmentData(snap.docs.map((d) => d.data()));
      if (!isInitialLoad.eq) { isInitialLoad.eq = true; checkLoading(); }
    }, (error) => console.error(error));

    const requestQ = query(collection(db, 'requests'), where('status', '==', 'pending'));
    const unsubReq = onSnapshot(requestQ, (snap) => {
      setRequestsData(snap.docs.map((d) => ({ ...d.data(), id: d.id, type: 'request' })));
      if (!isInitialLoad.req) { isInitialLoad.req = true; checkLoading(); }
    }, (error) => console.error(error));

    const unsubOrd = onSnapshot(collection(db, 'orders'), (snap) => {
      setOrdersData(snap.docs.map((d) => ({ ...d.data(), id: d.id, type: 'order' })));
      if (!isInitialLoad.ord) { isInitialLoad.ord = true; checkLoading(); }
    }, (error) => console.error(error));

    const unsubSup = onSnapshot(collection(db, 'suppliers'), (snap) => {
      setSuppliersCount(snap.size);
      if (!isInitialLoad.sup) { isInitialLoad.sup = true; checkLoading(); }
    }, (error) => console.error(error));

    return () => {
      unsubEq();
      unsubReq();
      unsubOrd();
      unsubSup();
    };
  }, []);

  // Compute derived stats when raw data changes
  useEffect(() => {
    // ── Équipements ──────────────────────────────────────────────────
    const totalItems = equipmentData.length;
    const totalUnits = equipmentData.reduce((s, d) => s + (d.quantity ?? 1), 0);
    const availableUnits = equipmentData
      .filter((d) => d.status === 'available')
      .reduce((s, d) => s + (d.quantity ?? 1), 0);
    const assigned = equipmentData
      .filter((d) => d.status === 'assigned')
      .reduce((s, d) => s + (d.quantity ?? 1), 0);
    const defective = equipmentData
      .filter((d) => d.status === 'defective' || d.status === 'under_repair')
      .reduce((s, d) => s + (d.quantity ?? 1), 0);

    // ── Bar chart : stock disponible par produit (top 10) ────────────
    const productMap = new Map<string, { total: number; available: number; label: string }>();
    equipmentData.forEach((eq) => {
      const key = eq.designation || eq.category || 'Inconnu';
      const label = key.length > 18 ? key.slice(0, 16) + '…' : key;
      const qty = eq.quantity ?? 1;
      const cur = productMap.get(key) ?? { total: 0, available: 0, label };
      productMap.set(key, {
        total:     cur.total + qty,
        available: cur.available + (eq.status === 'available' ? qty : 0),
        label,
      });
    });

    const allProducts = Array.from(productMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 10)
      .map(({ label, total, available }) => ({
        name: label,
        'En stock': available,
        'Affecté / autre': total - available,
      }));
    setProductStockData(allProducts);

    // ── Pie chart : répartition des statuts (en unités) ──────────────
    const statusMap = new Map<string, number>();
    equipmentData.forEach((eq) => {
      const s = eq.status || 'unknown';
      statusMap.set(s, (statusMap.get(s) ?? 0) + (eq.quantity ?? 1));
    });
    const statData = Array.from(statusMap.entries()).map(([name, value]) => ({
      name: name.replace(/_/g, ' '),
      value,
    }));
    setProductStatusData(statData);

    // ── Commandes ────────────────────────────────────────────────────
    const ordersPending = ordersData.filter((d) => d.status === 'pending' || d.status === 'sent').length;
    const ordersReceived = ordersData.filter((d) => d.status === 'received').length;

    // ── Activité récente ─────────────────────────────────────────────
    const recentOrders = ordersData.slice(0, 5);
    const recentRequests = requestsData.slice(0, 5);

    const allRecent = [...recentOrders, ...recentRequests]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6);
    setRecentActivity(allRecent);

    setStats({
      totalItems,
      totalUnits,
      availableUnits,
      pendingRequests: requestsData.length,
      assigned,
      defective,
      ordersPending,
      ordersReceived,
      totalSuppliers: suppliersCount,
    });
  }, [equipmentData, requestsData, ordersData, suppliersCount]);

  // Radar : performance globale
  const radarData = [
    { subject: 'Disponibilité', value: stats.totalUnits > 0 ? Math.round((stats.availableUnits / stats.totalUnits) * 100) : 0 },
    { subject: 'Commandes',     value: stats.ordersReceived > 0 ? Math.round((stats.ordersReceived / (stats.ordersPending + stats.ordersReceived || 1)) * 100) : 0 },
    { subject: 'Demandes',      value: stats.pendingRequests > 0 ? Math.max(0, Math.round((1 - stats.pendingRequests / 20) * 100)) : 100 },
    { subject: 'Affectation',   value: stats.totalUnits > 0 ? Math.round((stats.assigned / stats.totalUnits) * 100) : 0 },
  ];

  // Tendance simulée (à remplacer par données Firestore réelles)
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
          <div className="w-12 h-12 rounded-full bg-slate-200" />
          <div className="mt-4 text-slate-400">Chargement...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── En-tête ────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <BarChart3 className="w-6 h-6 text-blue-500" />
            Tableau de bord
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Bonjour, {userProfile?.firstName} {userProfile?.lastName} 👋
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-medium rounded-full">
            {userProfile?.role === 'service_manager' ? 'Chef de service'
              : userProfile?.role === 'storekeeper' ? 'Magasinier'
              : 'Utilisateur'}
          </span>
          <span className="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded-full">
            {userProfile?.department}
          </span>
        </div>
      </div>

      {/* ── KPIs ───────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Unités en stock',
            value: stats.totalUnits,
            sub: `${stats.totalItems} références`,
            icon: Package,
            color: 'blue',
          },
          {
            label: 'Disponibles',
            value: stats.availableUnits,
            sub: `${stats.totalUnits > 0 ? Math.round((stats.availableUnits / stats.totalUnits) * 100) : 0}% du stock`,
            icon: CheckCircle,
            color: 'green',
          },
          {
            label: 'Demandes en attente',
            value: stats.pendingRequests,
            sub: 'à traiter',
            icon: ClipboardList,
            color: 'orange',
          },
          {
            label: 'Défectueux / Réparation',
            value: stats.defective,
            sub: `${stats.ordersPending} commande${stats.ordersPending > 1 ? 's' : ''} en cours`,
            icon: AlertCircle,
            color: 'red',
          },
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-4 hover:shadow-md transition-shadow">
            <div className={`p-3 bg-${color}-50 rounded-lg shrink-0`}>
              <Icon className={`w-5 h-5 text-${color}-500`} />
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">{label}</p>
              <p className="text-2xl font-bold text-slate-800">{value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Graphiques ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Bar chart : stock par produit */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">
            Stock disponible par produit
            <span className="ml-2 text-xs font-normal text-slate-400">(top 10 par quantité totale)</span>
          </h3>
          <div className="h-64">
            {productStockData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productStockData} margin={{ top: 0, right: 0, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="name"
                    fontSize={10}
                    tick={{ fill: '#64748b' }}
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis fontSize={11} tick={{ fill: '#64748b' }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="En stock" fill="#3b82f6" radius={[4, 4, 0, 0]} stackId="a" />
                  <Bar dataKey="Affecté / autre" fill="#cbd5e1" radius={[4, 4, 0, 0]} stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                Aucun matériel enregistré
              </div>
            )}
          </div>
        </div>

        {/* Pie chart : répartition des statuts (en unités) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Statut des unités</h3>
          <div className="h-64">
            {productStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={productStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ percent = 0 }) => `${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {productStatusData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    layout="vertical"
                    align="right"
                    verticalAlign="middle"
                    wrapperStyle={{ fontSize: '11px', paddingLeft: '10px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                Aucune donnée
              </div>
            )}
          </div>
        </div>

        {/* Area chart : tendance commandes */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Activité des commandes</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" fontSize={11} tick={{ fill: '#64748b' }} />
                <YAxis fontSize={11} tick={{ fill: '#64748b' }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="commandes" stroke="#3b82f6" fill="#93c5fd" />
                <Area type="monotone" dataKey="livraisons" stroke="#22c55e" fill="#86efac" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Radar + activité récente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Radar : performance */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Performance globale</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" fontSize={10} tick={{ fill: '#64748b' }} />
                <PolarRadiusAxis fontSize={10} tick={{ fill: '#64748b' }} domain={[0, 100]} />
                <Radar name="%" dataKey="value" stroke="#3b82f6" fill="#93c5fd" fillOpacity={0.6} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Activité récente */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-700">Activité récente</h3>
            <span className="text-xs text-slate-400">Dernières entrées</span>
          </div>
          <div className="space-y-2">
            {recentActivity.length > 0 ? (
              recentActivity.map((item, index) => (
                <div key={index} className="flex items-center gap-4 py-2 border-b border-slate-100 last:border-0">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${
                    item.type === 'order' ? 'bg-blue-500' : 'bg-orange-500'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-800 truncate">
                      {item.type === 'order' ? (
                        <><ShoppingCart size={11} className="inline mr-1 text-blue-400" />Commande — <span className="font-medium">{item.supplierName}</span></>
                      ) : (
                        <><ClipboardList size={11} className="inline mr-1 text-orange-400" />Demande — <span className="font-medium">{item.userName}</span></>
                      )}
                    </p>
                    <p className="text-xs text-slate-400 truncate">
                      {item.orderedItems
                        ? `${item.orderedItems.length} article${item.orderedItems.length > 1 ? 's' : ''}`
                        : `${item.quantity} × ${item.requestedDesignation}`}
                    </p>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">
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
    </div>
  );
};

export default Dashboard;
