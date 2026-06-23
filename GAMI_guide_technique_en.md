# GAMI — Automated IT Store Management (ITS)
## Guide technique MVP — One-shot 3h

---

## 📋 Contexte

Application de gestion de stock du magasin informatique du Groupe ITS (Yaoundé, Cameroun).  
L'app gère le **cycle de vie complet du matériel informatique** avec un workflow multi-acteurs.

---

## 👥 Acteurs & Rôles

| Rôle | Valeur Firebase | Permissions |
|---|---|---|
| Magasinier | `storekeeper` | CRUD complet, affectations, réception commandes |
| Chef Service | `service_manager` | Valider/rejeter demandes, émettre bons de commande |
| Utilisateur | `user` | Créer demandes, voir ses affectations |

---

## 🔄 Workflow Principal

```
[User] → Crée demande
     ↓
[ServiceManager] → Valide ou Rejette
     ↓ (si validée)
[Storekeeper] → Vérifie stock
     ├── Stock OK → Livraison → Affectation matériel → statut "assigned"
     └── Rupture  → Bon de commande → [Fournisseur livre] → Réception → Stock → Livraison
```

### Cycle de vie du matériel

```
available → assigned → defective → under_repair → available
                                 ↘ obsolete → scrapped
              (si sous garantie) → supplier_return → available
```

---

## 🗂️ Architecture du projet

### Structure des dossiers

```
src/
├── components/
│   ├── Layout/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   └── ProtectedRoute.tsx
│   ├── UI/
│   │   ├── Badge.tsx
│   │   ├── KPICard.tsx
│   │   ├── Modal.tsx
│   │   ├── Table.tsx
│   │   ├── Button.tsx
│   │   └── Loader.tsx
│   ├── Requests/
│   │   ├── RequestForm.tsx
│   │   ├── RequestList.tsx
│   │   └── RequestCard.tsx
│   ├── Equipment/
│   │   ├── EquipmentForm.tsx
│   │   ├── EquipmentList.tsx
│   │   └── StatusStepper.tsx
│   ├── Inventory/
│   │   └── InventoryKPIs.tsx
│   └── Orders/
│       ├── OrderForm.tsx
│       └── OrderList.tsx
├── pages/
│   ├── Login.tsx
│   ├── Dashboard.tsx
│   ├── Requests.tsx
│   ├── Equipment.tsx
│   ├── Inventory.tsx
│   ├── Orders.tsx
│   └── Reports.tsx
├── hooks/
│   ├── useAuth.ts
│   ├── useEquipment.ts
│   ├── useRequests.ts
│   └── useOrders.ts
├── lib/
│   ├── firebase.ts
│   └── firestore.ts
├── types/
│   └── index.ts
├── context/
│   └── AuthContext.tsx
└── App.tsx
```

---

## 🔥 Firebase — Configuration

### `src/lib/firebase.ts`

```typescript
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// Les clés sont lues depuis les variables d'environnement Vite
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
```

---

## 📐 Types TypeScript

### `src/types/index.ts`

```typescript
// ─── ENUMS ────────────────────────────────────────────────────────────────────

// Rôles possibles pour un utilisateur de l'application
export type UserRole = 'storekeeper' | 'service_manager' | 'user';

// États possibles d'un équipement tout au long de son cycle de vie
export type EquipmentStatus =
  | 'available'
  | 'assigned'
  | 'defective'
  | 'under_repair'
  | 'supplier_return'
  | 'obsolete'
  | 'scrapped';

// Statuts possibles d'une demande de matériel
export type RequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'in_delivery'
  | 'delivered';

// Statuts possibles d'une commande fournisseur
export type OrderStatus =
  | 'pending'
  | 'sent'
  | 'received'
  | 'partially_received';

// ─── MODELS ───────────────────────────────────────────────────────────────────

// Profil complet d'un utilisateur de l'application (stocké dans Firestore)
export interface AppUser {
  uid: string;
  email: string;
  lastName: string;
  firstName: string;
  staffId: string;
  role: UserRole;
  department: string;
  office?: string;
  phone?: string;
}

// Représente un équipement informatique physique dans le stock
export interface Equipment {
  id: string;
  serialNumber: string;
  designation: string;
  reference?: string;
  status: EquipmentStatus;
  category: string;       // ex: "Desktop PC", "Printer"
  type: string;           // ex: "Laser", "Inkjet"
  brand?: string;
  model?: string;
  entryDate: string;      // ISO string — date d'entrée en stock
  warrantyEnd?: string;   // ISO string — fin de garantie
  locationId?: string;
  storekeeperId: string;  // matricule du magasinier qui a enregistré le matériel
}

// Demande de matériel émise par un utilisateur
export interface Request {
  id: string;
  userId: string;
  userName: string;
  departmentId: string;
  departmentName: string;
  requestedDesignation: string;
  requestedCategory: string;
  quantity: number;
  reason: string;
  status: RequestStatus;
  createdAt: string;
  approvedAt?: string;
  approverId?: string;
  rejectionComment?: string;
  assignedEquipmentId?: string;
  deliveryNoteId?: string;
}

// Fiche d'affectation créée lors de la livraison d'un matériel à un utilisateur
export interface Assignment {
  id: string;
  equipmentId: string;
  serialNumber: string;
  designation: string;
  userStaffId: string;
  userName: string;
  departmentId: string;
  date: string;
  time: string;
  requestId: string;
  storekeeperId: string;
}

// Bon de commande passé auprès d'un fournisseur
export interface Order {
  id: string;
  supplierId: string;
  supplierName: string;
  orderedItems: {
    designation: string;
    category: string;
    quantity: number;
  }[];
  status: OrderStatus;
  createdAt: string;
  receivedAt?: string;
  sourceRequestId?: string;
  managerId: string; // matricule du chef service qui a émis la commande
}

// Fournisseur de matériel informatique
export interface Supplier {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
}
```

---

## 🔐 Auth Context

### `src/context/AuthContext.tsx`

```typescript
import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { AppUser } from '../types';

// Structure du contexte exposé aux composants enfants
interface AuthContextType {
  currentUser: User | null;
  userProfile: AppUser | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  userProfile: null,
  loading: true,
});

export const useAuthContext = () => useContext(AuthContext);

// Fournisseur du contexte — à placer à la racine de l'application
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Écoute les changements d'état d'authentification Firebase
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        // Récupère le profil complet depuis la collection "users"
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setUserProfile({ uid: user.uid, ...docSnap.data() } as AppUser);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, userProfile, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
```

---

## 🗺️ Routing — App.tsx

```typescript
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/Layout/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Requests from './pages/Requests';
import Equipment from './pages/Equipment';
import Inventory from './pages/Inventory';
import Orders from './pages/Orders';
import Reports from './pages/Reports';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        {/* Notifications toast globales — positionnées en haut à droite */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              borderRadius: '8px',
            },
            success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Routes accessibles à tous les rôles */}
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/requests" element={<ProtectedRoute><Requests /></ProtectedRoute>} />

          {/* Route réservée au magasinier */}
          <Route
            path="/equipment"
            element={<ProtectedRoute allowedRoles={['storekeeper']}><Equipment /></ProtectedRoute>}
          />

          {/* Routes réservées au magasinier et au chef de service */}
          <Route
            path="/inventory"
            element={<ProtectedRoute allowedRoles={['storekeeper', 'service_manager']}><Inventory /></ProtectedRoute>}
          />
          <Route
            path="/orders"
            element={<ProtectedRoute allowedRoles={['storekeeper', 'service_manager']}><Orders /></ProtectedRoute>}
          />
          <Route
            path="/reports"
            element={<ProtectedRoute allowedRoles={['storekeeper', 'service_manager']}><Reports /></ProtectedRoute>}
          />

          {/* Toute route inconnue redirige vers le dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
```

### `src/components/Layout/ProtectedRoute.tsx`

```typescript
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthContext } from '../../context/AuthContext';
import { UserRole } from '../../types';
import Loader from '../UI/Loader';
import Sidebar from './Sidebar';
import Header from './Header';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[]; // Si omis, tous les rôles sont autorisés
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { currentUser, userProfile, loading } = useAuthContext();

  // Affiche un loader pendant la vérification de la session
  if (loading) return <Loader />;

  // Redirige vers la page de connexion si non authentifié
  if (!currentUser) return <Navigate to="/login" replace />;

  // Redirige vers le dashboard si le rôle n'est pas autorisé
  if (allowedRoles && userProfile && !allowedRoles.includes(userProfile.role)) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default ProtectedRoute;
```

---

## 🎨 Layout & Navigation

### `src/components/Layout/Sidebar.tsx`

```typescript
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthContext } from '../../context/AuthContext';
import {
  LayoutDashboard, ClipboardList, Package,
  Warehouse, ShoppingCart, FileBarChart, LogOut
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import toast from 'react-hot-toast';

// Définition des liens de navigation avec leur chemin, label, icône et rôles autorisés
const navItems = [
  { to: '/',          label: 'Dashboard',  icon: LayoutDashboard, roles: ['storekeeper', 'service_manager', 'user'] },
  { to: '/requests',  label: 'Demandes',   icon: ClipboardList,   roles: ['storekeeper', 'service_manager', 'user'] },
  { to: '/equipment', label: 'Matériels',  icon: Package,         roles: ['storekeeper'] },
  { to: '/inventory', label: 'Stock',      icon: Warehouse,       roles: ['storekeeper', 'service_manager'] },
  { to: '/orders',    label: 'Commandes',  icon: ShoppingCart,    roles: ['storekeeper', 'service_manager'] },
  { to: '/reports',   label: 'États',      icon: FileBarChart,    roles: ['storekeeper', 'service_manager'] },
];

const Sidebar: React.FC = () => {
  const { userProfile } = useAuthContext();

  const handleLogout = async () => {
    await signOut(auth);
    toast.success('Déconnexion réussie');
  };

  // Filtrer les liens selon le rôle de l'utilisateur connecté
  const filteredNavItems = navItems.filter(
    (item) => userProfile && item.roles.includes(userProfile.role)
  );

  return (
    <aside className="w-64 bg-slate-800 text-white flex flex-col">
      {/* Logo et nom de l'organisation */}
      <div className="p-5 border-b border-slate-700">
        <h1 className="text-xl font-bold text-white">GAMI</h1>
        <p className="text-xs text-slate-400 mt-1">Groupe ITS</p>
      </div>

      {/* Liens de navigation filtrés par rôle */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {filteredNavItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-700 hover:text-white'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Informations de l'utilisateur connecté + bouton de déconnexion */}
      <div className="p-4 border-t border-slate-700">
        {userProfile && (
          <div className="mb-3">
            <p className="text-sm font-medium text-white">
              {userProfile.firstName} {userProfile.lastName}
            </p>
            <p className="text-xs text-slate-400 capitalize">{userProfile.role.replace('_', ' ')}</p>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 transition-colors"
        >
          <LogOut size={16} />
          Déconnexion
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
```

---

## 🧩 Composants UI Réutilisables

### `src/components/UI/Badge.tsx`

```typescript
import React from 'react';
import { EquipmentStatus, RequestStatus, OrderStatus } from '../../types';

// Union type couvrant tous les statuts possibles affichables sous forme de badge
type BadgeValue = EquipmentStatus | RequestStatus | OrderStatus;

// Correspondance statut → classes Tailwind de couleur
const colorMap: Record<string, string> = {
  // Équipements
  available:        'bg-green-100 text-green-800',
  assigned:         'bg-blue-100 text-blue-800',
  defective:        'bg-red-100 text-red-800',
  under_repair:     'bg-orange-100 text-orange-800',
  supplier_return:  'bg-purple-100 text-purple-800',
  obsolete:         'bg-gray-100 text-gray-600',
  scrapped:         'bg-slate-100 text-slate-500',
  // Demandes
  pending:          'bg-yellow-100 text-yellow-800',
  approved:         'bg-green-100 text-green-800',
  rejected:         'bg-red-100 text-red-800',
  in_delivery:      'bg-blue-100 text-blue-800',
  delivered:        'bg-emerald-100 text-emerald-800',
  // Commandes
  sent:             'bg-blue-100 text-blue-800',
  received:         'bg-green-100 text-green-800',
  partially_received: 'bg-yellow-100 text-yellow-800',
};

interface BadgeProps {
  value: BadgeValue;
  label?: string; // Étiquette personnalisée — si omis, utilise la valeur formatée
}

const Badge: React.FC<BadgeProps> = ({ value, label }) => {
  const classes = colorMap[value] ?? 'bg-gray-100 text-gray-600';
  const display = label ?? value.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${classes}`}>
      {display}
    </span>
  );
};

export default Badge;
```

### `src/components/UI/KPICard.tsx`

```typescript
import React from 'react';
import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'orange' | 'red';
  subtitle?: string;
}

// Variantes de couleur pour la carte KPI selon le type d'indicateur
const colorVariants = {
  blue:   'bg-blue-50 text-blue-600 border-blue-200',
  green:  'bg-green-50 text-green-600 border-green-200',
  orange: 'bg-orange-50 text-orange-600 border-orange-200',
  red:    'bg-red-50 text-red-600 border-red-200',
};

const KPICard: React.FC<KPICardProps> = ({ title, value, icon: Icon, color, subtitle }) => (
  <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
    <div className={`p-3 rounded-lg border ${colorVariants[color]}`}>
      <Icon size={22} />
    </div>
    <div>
      <p className="text-sm text-slate-500">{title}</p>
      <p className="text-2xl font-bold text-slate-800">{value}</p>
      {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
    </div>
  </div>
);

export default KPICard;
```

### `src/components/UI/Modal.tsx`

```typescript
import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

// Largeur maximale de la modale selon la taille choisie
const sizeMap = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md' }) => {
  if (!isOpen) return null;
  return (
    // Fond sombre semi-transparent en arrière-plan
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className={`bg-white rounded-xl shadow-xl w-full ${sizeMap[size]} max-h-[90vh] overflow-y-auto`}>
        {/* En-tête avec titre et bouton de fermeture */}
        <div className="flex items-center justify-between p-5 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
```

---

## 🔧 Firestore Helpers

### `src/lib/firestore.ts`

```typescript
import {
  collection, addDoc, updateDoc, doc, getDocs,
  query, where, serverTimestamp, orderBy
} from 'firebase/firestore';
import { db } from './firebase';
import { Equipment, Request, Assignment, Order } from '../types';

// ─── EQUIPMENT ────────────────────────────────────────────────────────────────

// Ajoute un nouvel équipement au stock et enregistre la date d'entrée
export const addEquipment = async (data: Omit<Equipment, 'id'>) => {
  const ref = await addDoc(collection(db, 'equipment'), {
    ...data,
    entryDate: new Date().toISOString(),
  });
  return ref.id;
};

// Met à jour le statut d'un équipement (ex: available → assigned)
export const updateEquipmentStatus = async (id: string, status: Equipment['status']) => {
  await updateDoc(doc(db, 'equipment', id), { status });
};

// Retourne tous les équipements disponibles pour une catégorie donnée
export const getAvailableEquipment = async (category: string) => {
  const q = query(
    collection(db, 'equipment'),
    where('category', '==', category),
    where('status', '==', 'available')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Equipment));
};

// ─── REQUESTS ─────────────────────────────────────────────────────────────────

// Crée une nouvelle demande de matériel avec le statut initial "pending"
export const createRequest = async (data: Omit<Request, 'id' | 'status' | 'createdAt'>) => {
  const ref = await addDoc(collection(db, 'requests'), {
    ...data,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  return ref.id;
};

// Valide une demande — enregistre l'identifiant du chef de service valideur
export const approveRequest = async (id: string, managerId: string) => {
  await updateDoc(doc(db, 'requests', id), {
    status: 'approved',
    approverId: managerId,
    approvedAt: new Date().toISOString(),
  });
};

// Rejette une demande avec un commentaire de justification
export const rejectRequest = async (id: string, comment: string) => {
  await updateDoc(doc(db, 'requests', id), {
    status: 'rejected',
    rejectionComment: comment,
  });
};

// ─── ASSIGNMENTS (Livraison) ──────────────────────────────────────────────────

// Effectue la livraison : crée une fiche d'affectation, met à jour le matériel et la demande
export const deliverEquipment = async (
  request: Request,
  equipment: Equipment,
  storekeeperId: string
) => {
  const now = new Date();

  // 1. Créer la fiche d'affectation
  await addDoc(collection(db, 'assignments'), {
    equipmentId: equipment.id,
    serialNumber: equipment.serialNumber,
    designation: equipment.designation,
    userStaffId: request.userId,
    userName: request.userName,
    departmentId: request.departmentId,
    date: now.toISOString().split('T')[0],
    time: now.toTimeString().split(' ')[0],
    requestId: request.id,
    storekeeperId,
  } as Omit<Assignment, 'id'>);

  // 2. Passer le statut de l'équipement à "assigned"
  await updateEquipmentStatus(equipment.id, 'assigned');

  // 3. Passer la demande à "delivered" et lier l'équipement affecté
  await updateDoc(doc(db, 'requests', request.id), {
    status: 'delivered',
    assignedEquipmentId: equipment.id,
  });
};

// ─── ORDERS ───────────────────────────────────────────────────────────────────

// Crée un bon de commande fournisseur avec le statut initial "pending"
export const createOrder = async (data: Omit<Order, 'id' | 'status' | 'createdAt'>) => {
  const ref = await addDoc(collection(db, 'orders'), {
    ...data,
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  return ref.id;
};

// Marque une commande comme reçue et enregistre la date de réception
export const receiveOrder = async (id: string) => {
  await updateDoc(doc(db, 'orders', id), {
    status: 'received',
    receivedAt: new Date().toISOString(),
  });
};
```

---

## 📄 Pages

### `src/pages/Login.tsx`

```typescript
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../lib/firebase';
import toast from 'react-hot-toast';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Authentification via Firebase Auth
      await signInWithEmailAndPassword(auth, email, password);
      toast.success('Connexion réussie');
      navigate('/');
    } catch {
      toast.error('Email ou mot de passe incorrect');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-800 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800">GAMI</h1>
          <p className="text-slate-500 mt-2 text-sm">Gestion du Magasin Informatique — ITS</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="votre@email.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
```

### `src/pages/Dashboard.tsx`

```typescript
import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthContext } from '../context/AuthContext';
import KPICard from '../components/UI/KPICard';
import { Package, ClipboardList, AlertTriangle, CheckCircle } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { userProfile } = useAuthContext();
  const [stats, setStats] = useState({
    total: 0, available: 0, pendingRequests: 0, assigned: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      // Récupère tous les équipements pour calculer les KPIs
      const equipmentSnap = await getDocs(collection(db, 'equipment'));
      const total = equipmentSnap.size;
      const available = equipmentSnap.docs.filter(d => d.data().status === 'available').length;
      const assigned = equipmentSnap.docs.filter(d => d.data().status === 'assigned').length;

      // Compte les demandes en attente de validation
      const requestQ = query(collection(db, 'requests'), where('status', '==', 'pending'));
      const requestSnap = await getDocs(requestQ);

      setStats({ total, available, pendingRequests: requestSnap.size, assigned });
    };
    fetchStats();
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">
          Bonjour, {userProfile?.firstName} 👋
        </h2>
        <p className="text-slate-500 mt-1 text-sm">Voici un aperçu du magasin informatique</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total matériels"      value={stats.total}           icon={Package}       color="blue"   />
        <KPICard title="Disponibles"          value={stats.available}       icon={CheckCircle}   color="green"  />
        <KPICard title="Affectés"             value={stats.assigned}        icon={Package}       color="orange" />
        <KPICard title="Demandes en attente"  value={stats.pendingRequests} icon={ClipboardList} color="red"    />
      </div>
    </div>
  );
};

export default Dashboard;
```

### `src/pages/Requests.tsx` — Vue selon le rôle

```typescript
import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthContext } from '../context/AuthContext';
import { Request } from '../types';
import Badge from '../components/UI/Badge';
import Modal from '../components/UI/Modal';
import RequestForm from '../components/Requests/RequestForm';
import { approveRequest, rejectRequest, deliverEquipment, getAvailableEquipment } from '../lib/firestore';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';

const Requests: React.FC = () => {
  const { userProfile } = useAuthContext();
  const [requests, setRequests] = useState<Request[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Charge les demandes selon le rôle de l'utilisateur connecté
  const fetchRequests = async () => {
    setLoading(true);
    let q;
    if (userProfile?.role === 'user') {
      // L'utilisateur ne voit que ses propres demandes
      q = query(collection(db, 'requests'), where('userId', '==', userProfile.uid));
    } else if (userProfile?.role === 'service_manager') {
      // Le chef de service voit les demandes de son département
      q = query(collection(db, 'requests'), where('departmentId', '==', userProfile.department));
    } else {
      // Le magasinier voit toutes les demandes
      q = query(collection(db, 'requests'));
    }
    const snap = await getDocs(q);
    setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Request)));
    setLoading(false);
  };

  useEffect(() => { fetchRequests(); }, [userProfile]);

  // Validation d'une demande par le chef de service
  const handleApprove = async (request: Request) => {
    if (!userProfile) return;
    const available = await getAvailableEquipment(request.requestedCategory);
    await approveRequest(request.id, userProfile.uid);
    if (available.length > 0) {
      toast.success('Demande validée — stock disponible');
    } else {
      toast('Demande validée — stock insuffisant, commande nécessaire', { icon: '⚠️' });
    }
    fetchRequests();
  };

  // Livraison du matériel par le magasinier
  const handleDeliver = async (request: Request) => {
    if (!userProfile) return;
    const available = await getAvailableEquipment(request.requestedCategory);
    if (available.length === 0) {
      toast.error('Aucun matériel disponible — créez une commande fournisseur');
      return;
    }
    // Affecte le premier équipement disponible de la catégorie correspondante
    await deliverEquipment(request, available[0], userProfile.staffId);
    toast.success('Matériel livré et affecté avec succès');
    fetchRequests();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Demandes de matériel</h2>
        {/* Seul l'utilisateur peut créer une nouvelle demande */}
        {userProfile?.role === 'user' && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            Nouvelle demande
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-slate-500">Chargement...</p>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Demandeur</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Matériel</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Service</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Date</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Statut</th>
                <th className="text-left px-4 py-3 text-slate-600 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-slate-800">{r.userName}</td>
                  <td className="px-4 py-3 text-slate-600">{r.requestedDesignation}</td>
                  <td className="px-4 py-3 text-slate-600">{r.departmentName}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(r.createdAt).toLocaleDateString('fr-FR')}</td>
                  <td className="px-4 py-3"><Badge value={r.status} /></td>
                  <td className="px-4 py-3">
                    {/* Actions du chef de service sur les demandes en attente */}
                    {userProfile?.role === 'service_manager' && r.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(r)}
                          className="px-3 py-1 bg-green-100 text-green-700 rounded-md text-xs hover:bg-green-200"
                        >Valider</button>
                        <button
                          onClick={() => rejectRequest(r.id, 'Rejeté').then(fetchRequests)}
                          className="px-3 py-1 bg-red-100 text-red-700 rounded-md text-xs hover:bg-red-200"
                        >Rejeter</button>
                      </div>
                    )}
                    {/* Action du magasinier sur les demandes approuvées */}
                    {userProfile?.role === 'storekeeper' && r.status === 'approved' && (
                      <button
                        onClick={() => handleDeliver(r)}
                        className="px-3 py-1 bg-blue-100 text-blue-700 rounded-md text-xs hover:bg-blue-200"
                      >Livrer</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {requests.length === 0 && (
            <p className="text-center py-10 text-slate-400">Aucune demande pour le moment</p>
          )}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nouvelle demande">
        <RequestForm onSuccess={() => { setIsModalOpen(false); fetchRequests(); }} />
      </Modal>
    </div>
  );
};

export default Requests;
```

### `src/components/Requests/RequestForm.tsx`

```typescript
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
```

---

## 🗃️ Firestore — Structure des collections

```
firestore/
│
├── users/{uid}                         ← Profils utilisateurs
│   ├── lastName: string
│   ├── firstName: string
│   ├── staffId: string
│   ├── role: 'storekeeper' | 'service_manager' | 'user'
│   ├── department: string
│   ├── office?: string
│   └── phone?: string
│
├── equipment/{id}                      ← Équipements informatiques
│   ├── serialNumber: string
│   ├── designation: string
│   ├── status: EquipmentStatus
│   ├── category: string
│   ├── type: string
│   ├── brand?: string
│   ├── model?: string
│   ├── entryDate: string (ISO)
│   ├── warrantyEnd?: string (ISO)
│   └── storekeeperId: string
│
├── requests/{id}                       ← Demandes de matériel
│   ├── userId: string
│   ├── userName: string
│   ├── departmentId: string
│   ├── requestedDesignation: string
│   ├── requestedCategory: string
│   ├── quantity: number
│   ├── reason: string
│   ├── status: RequestStatus
│   ├── createdAt: string (ISO)
│   ├── approvedAt?: string
│   ├── approverId?: string
│   ├── rejectionComment?: string
│   └── assignedEquipmentId?: string
│
├── assignments/{id}                    ← Fiches d'affectation
│   ├── equipmentId: string
│   ├── serialNumber: string
│   ├── designation: string
│   ├── userStaffId: string
│   ├── userName: string
│   ├── departmentId: string
│   ├── date: string
│   ├── time: string
│   ├── requestId: string
│   └── storekeeperId: string
│
├── orders/{id}                         ← Bons de commande fournisseur
│   ├── supplierId: string
│   ├── supplierName: string
│   ├── orderedItems: { designation, category, quantity }[]
│   ├── status: OrderStatus
│   ├── createdAt: string
│   ├── receivedAt?: string
│   └── managerId: string
│
└── suppliers/{id}                      ← Fournisseurs
    ├── name: string
    ├── phone: string
    └── email?: string
```

---

## 📦 Dépendances à installer

```bash
npm create vite@latest gami -- --template react-ts
cd gami
npm install

# Firebase — authentification et base de données temps réel
npm install firebase

# Routeur client-side
npm install react-router-dom

# Notifications toast
npm install react-hot-toast

# Bibliothèque d'icônes
npm install lucide-react

# Tailwind CSS — framework utilitaire CSS
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### `tailwind.config.js`

```js
/** @type {import('tailwindcss').Config} */
export default {
  // Chemins à scanner pour purger les classes inutilisées en production
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
      },
    },
  },
  plugins: [],
};
```

### `src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    @apply text-slate-800 antialiased;
  }
}
```

---

## ✅ Checklist de développement (3h)

### Phase 1 — Setup (0:00 → 0:20)
- [ ] `npm create vite`, installation des dépendances, configuration Tailwind
- [ ] Créer le projet Firebase, activer Auth + Firestore
- [ ] Créer le fichier `.env` avec les clés Firebase
- [ ] Copier `firebase.ts`, `types/index.ts`, `AuthContext.tsx`

### Phase 2 — Auth + Layout (0:20 → 0:45)
- [ ] `Login.tsx` + `ProtectedRoute.tsx`
- [ ] `Sidebar.tsx` + `Header.tsx`
- [ ] `App.tsx` avec toutes les routes

### Phase 3 — Équipements (0:45 → 1:15)
- [ ] `EquipmentForm.tsx` (ajout de matériel)
- [ ] `Equipment.tsx` (liste + badge de statut + mise à jour état)

### Phase 4 — Demandes / Workflow (1:15 → 2:00)
- [ ] `RequestForm.tsx`
- [ ] `Requests.tsx` avec logique conditionnelle par rôle
- [ ] Intégrer `deliverEquipment` dans le flux magasinier

### Phase 5 — Stock + Commandes (2:00 → 2:30)
- [ ] `Inventory.tsx` (KPIs + liste filtrée des équipements)
- [ ] `Orders.tsx` (création + liste + réception de commande)

### Phase 6 — États + Finitions (2:30 → 3:00)
- [ ] `Reports.tsx` (3 tableaux : stock, affectations, utilisateurs)
- [ ] Vérifier les toasts, les états vides, le responsive
- [ ] Créer 3 comptes de test dans Firebase Console (1 par rôle)

---

## 🔑 Données de test à créer manuellement dans Firebase Console

### Collection `users` — créer 3 documents avec l'UID de chaque compte Auth

```json
// Magasinier
{
  "lastName": "Foussa",
  "firstName": "Bérénice",
  "staffId": "MAG001",
  "role": "storekeeper",
  "department": "DIT",
  "email": "storekeeper@its.cm"
}

// Chef de Service
{
  "lastName": "Zeh",
  "firstName": "Camille",
  "staffId": "CS001",
  "role": "service_manager",
  "department": "DIT",
  "email": "manager@its.cm"
}

// Utilisateur standard
{
  "lastName": "Dupont",
  "firstName": "Paul",
  "staffId": "USR001",
  "role": "user",
  "department": "DIT",
  "email": "user@its.cm"
}
```
