import React, { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuthContext } from '../context/AuthContext';
import Badge from '../components/UI/Badge';
import Modal from '../components/UI/Modal';
import RequestForm from '../components/Requests/RequestForm';
import { approveRequest, rejectRequest, deliverEquipment, getAvailableEquipment } from '../lib/firestore';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import type { Request } from '../types';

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
    setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() as any } as Request)));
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