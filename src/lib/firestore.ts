import {
  collection, addDoc, updateDoc, doc, getDocs,
  query, where
} from 'firebase/firestore';
import { db } from './firebase';
import type { Equipment, Request, Assignment, Order } from '../types';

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