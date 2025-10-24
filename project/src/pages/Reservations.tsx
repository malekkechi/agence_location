import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Car as CarIcon, Clock, MapPin } from 'lucide-react';
import { supabase, Reservation, Car } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

type ReservationWithCar = Reservation & { car: Car };

export default function Reservations() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [reservations, setReservations] = useState<ReservationWithCar[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchReservations();
  }, [user]);

  const fetchReservations = async () => {
    if (!profile?.id) return;

    try {
      const { data, error } = await supabase
        .from('reservations')
        .select(`
          *,
          car:cars(*)
        `)
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReservations(data as any || []);
    } catch (error) {
      console.error('Error fetching reservations:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (statut: string) => {
    switch (statut) {
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-500';
      case 'confirmed':
        return 'bg-green-500/20 text-green-500';
      case 'completed':
        return 'bg-blue-500/20 text-blue-500';
      case 'cancelled':
        return 'bg-red-500/20 text-red-500';
      default:
        return 'bg-gray-500/20 text-gray-500';
    }
  };

  const getStatusText = (statut: string) => {
    switch (statut) {
      case 'pending':
        return 'En attente';
      case 'confirmed':
        return 'Confirmée';
      case 'completed':
        return 'Terminée';
      case 'cancelled':
        return 'Annulée';
      default:
        return statut;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900 py-20">
      <div className="max-w-7xl mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="text-4xl font-bold text-white mb-4">Mes Réservations</h1>
          <p className="text-gray-400">Gérez vos réservations de véhicules</p>
        </motion.div>

        {reservations.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20"
          >
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-12 max-w-md mx-auto">
              <Calendar className="h-16 w-16 text-gray-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">Aucune réservation</h2>
              <p className="text-gray-400 mb-6">Vous n'avez pas encore effectué de réservation</p>
              <Link
                to="/cars"
                className="inline-block px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg font-semibold hover:shadow-lg hover:shadow-blue-500/50 transition-all"
              >
                Découvrir nos véhicules
              </Link>
            </div>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {reservations.map((reservation, index) => (
              <motion.div
                key={reservation.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 overflow-hidden hover:border-blue-500 transition-all"
              >
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 p-6">
                  <div className="md:col-span-1">
                    <img
                      src={reservation.car.image_url}
                      alt={`${reservation.car.marque} ${reservation.car.modele}`}
                      className="w-full h-40 object-cover rounded-xl"
                    />
                  </div>

                  <div className="md:col-span-3 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-2xl font-bold text-white mb-1">
                          {reservation.car.marque} {reservation.car.modele}
                        </h3>
                        <div className="flex items-center space-x-2 text-gray-400 text-sm">
                          <CarIcon className="h-4 w-4" />
                          <span>{reservation.car.type}</span>
                        </div>
                      </div>
                      <div className={`px-4 py-2 rounded-lg ${getStatusColor(reservation.statut)}`}>
                        {getStatusText(reservation.statut)}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="flex items-center space-x-3">
                        <div className="bg-blue-500/20 p-2 rounded-lg">
                          <Calendar className="h-5 w-5 text-blue-500" />
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs">Du</p>
                          <p className="text-white font-semibold">
                            {new Date(reservation.date_debut).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="bg-blue-500/20 p-2 rounded-lg">
                          <Clock className="h-5 w-5 text-blue-500" />
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs">Au</p>
                          <p className="text-white font-semibold">
                            {new Date(reservation.date_fin).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="bg-blue-500/20 p-2 rounded-lg">
                          <MapPin className="h-5 w-5 text-blue-500" />
                        </div>
                        <div>
                          <p className="text-gray-400 text-xs">Total</p>
                          <p className="text-white font-semibold">{reservation.total} DT</p>
                        </div>
                      </div>
                    </div>

                    {reservation.options && Object.values(reservation.options).some(Boolean) && (
                      <div className="bg-gray-900/50 rounded-lg p-4">
                        <p className="text-gray-400 text-sm mb-2">Options:</p>
                        <div className="flex flex-wrap gap-2">
                          {reservation.options.gps && (
                            <span className="px-3 py-1 bg-blue-500/20 text-blue-500 rounded-full text-xs">
                              GPS
                            </span>
                          )}
                          {reservation.options.chauffeur && (
                            <span className="px-3 py-1 bg-blue-500/20 text-blue-500 rounded-full text-xs">
                              Chauffeur
                            </span>
                          )}
                          {reservation.options.siege_bebe && (
                            <span className="px-3 py-1 bg-blue-500/20 text-blue-500 rounded-full text-xs">
                              Siège bébé
                            </span>
                          )}
                          {reservation.options.assurance && (
                            <span className="px-3 py-1 bg-blue-500/20 text-blue-500 rounded-full text-xs">
                              Assurance
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
