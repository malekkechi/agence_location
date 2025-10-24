import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle, ArrowLeft } from 'lucide-react';
import { supabase, Car } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function Reservation() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    dateDebut: '',
    dateFin: '',
    gps: false,
    chauffeur: false,
    siegeBebe: false,
    assurance: false,
  });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (id) {
      fetchCar(id);
    }
  }, [id, user]);

  const fetchCar = async (carId: string) => {
    try {
      const { data, error } = await supabase
        .from('cars')
        .select('*')
        .eq('id', carId)
        .maybeSingle();

      if (error) throw error;
      setCar(data);
    } catch (error) {
      console.error('Error fetching car:', error);
      setError('Erreur lors du chargement du véhicule');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotal = () => {
    if (!car || !formData.dateDebut || !formData.dateFin) return 0;

    const debut = new Date(formData.dateDebut);
    const fin = new Date(formData.dateFin);
    const jours = Math.ceil((fin.getTime() - debut.getTime()) / (1000 * 60 * 60 * 24));

    let total = jours * car.prix_par_jour;

    if (formData.gps) total += jours * 5;
    if (formData.chauffeur) total += jours * 50;
    if (formData.siegeBebe) total += jours * 3;
    if (formData.assurance) total += jours * 10;

    return total;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    if (!profile?.id || !car) {
      setError('Erreur de connexion');
      setSubmitting(false);
      return;
    }

    const debut = new Date(formData.dateDebut);
    const fin = new Date(formData.dateFin);

    if (fin <= debut) {
      setError('La date de fin doit être après la date de début');
      setSubmitting(false);
      return;
    }

    try {
      const { error: reservationError } = await supabase.from('reservations').insert({
        user_id: profile.id,
        car_id: car.id,
        date_debut: formData.dateDebut,
        date_fin: formData.dateFin,
        total: calculateTotal(),
        statut: 'pending',
        options: {
          gps: formData.gps,
          chauffeur: formData.chauffeur,
          siege_bebe: formData.siegeBebe,
          assurance: formData.assurance,
        },
      });

      if (reservationError) throw reservationError;

      setSuccess(true);
      setTimeout(() => {
        navigate('/reservations');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la réservation');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Chargement...</div>
      </div>
    );
  }

  if (!car) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Véhicule non trouvé</div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900 flex items-center justify-center px-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-12 text-center max-w-md"
        >
          <div className="bg-green-500 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-10 w-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">Réservation confirmée !</h2>
          <p className="text-gray-400">Votre demande de réservation a été envoyée avec succès.</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900 py-20">
      <div className="max-w-4xl mx-auto px-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-gray-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Retour</span>
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 overflow-hidden"
        >
          <div className="p-8 border-b border-gray-700">
            <h1 className="text-3xl font-bold text-white mb-2">Réserver un véhicule</h1>
            <p className="text-gray-400">
              {car.marque} {car.modele} - {car.prix_par_jour} DT/jour
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 p-8">
            <div>
              <img
                src={car.image_url}
                alt={`${car.marque} ${car.modele}`}
                className="w-full h-64 object-cover rounded-xl"
              />
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 bg-red-500/10 border border-red-500 rounded-lg text-red-500 text-sm">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Date de début
                </label>
                <input
                  type="date"
                  value={formData.dateDebut}
                  onChange={(e) => setFormData({ ...formData, dateDebut: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  required
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Date de fin
                </label>
                <input
                  type="date"
                  value={formData.dateFin}
                  onChange={(e) => setFormData({ ...formData, dateFin: e.target.value })}
                  min={formData.dateDebut || new Date().toISOString().split('T')[0]}
                  required
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Options supplémentaires
                </label>

                {[
                  { key: 'gps', label: 'GPS (+5 DT/jour)', value: 'gps' },
                  { key: 'chauffeur', label: 'Chauffeur (+50 DT/jour)', value: 'chauffeur' },
                  { key: 'siegeBebe', label: 'Siège bébé (+3 DT/jour)', value: 'siegeBebe' },
                  { key: 'assurance', label: 'Assurance tous risques (+10 DT/jour)', value: 'assurance' },
                ].map((option) => (
                  <label key={option.key} className="flex items-center space-x-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={formData[option.value as keyof typeof formData] as boolean}
                      onChange={(e) =>
                        setFormData({ ...formData, [option.value]: e.target.checked })
                      }
                      className="w-5 h-5 rounded border-gray-700 bg-gray-900 text-blue-500 focus:ring-blue-500"
                    />
                    <span className="text-gray-300 group-hover:text-white transition-colors">
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>

              {formData.dateDebut && formData.dateFin && (
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-400">Total</span>
                    <span className="text-2xl font-bold text-blue-500">{calculateTotal()} DT</span>
                  </div>
                  <p className="text-gray-500 text-sm">
                    {Math.ceil(
                      (new Date(formData.dateFin).getTime() -
                        new Date(formData.dateDebut).getTime()) /
                        (1000 * 60 * 60 * 24)
                    )}{' '}
                    jour(s) de location
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center space-x-2 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg font-semibold hover:shadow-lg hover:shadow-blue-500/50 transition-all disabled:opacity-50"
              >
                <Calendar className="h-5 w-5" />
                <span>{submitting ? 'Réservation en cours...' : 'Confirmer la réservation'}</span>
              </button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
