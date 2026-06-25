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
  | 'partially_received'
  | 'cancelled';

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

// Représente un type d'équipement dans le stock (une entrée = un modèle, avec quantité)
export interface Equipment {
  id: string;
  serialNumber: string;   // numéro de série de référence / préfixe du lot
  designation: string;
  reference?: string;
  status: EquipmentStatus;
  category: string;       // ex: "Desktop PC", "Printer"
  type: string;           // ex: "Laser", "Inkjet"
  brand?: string;
  model?: string;
  quantity: number;       // nombre d'unités disponibles pour ce modèle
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