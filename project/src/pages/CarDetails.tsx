import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Fuel, Gauge, Users, Settings, ArrowLeft, Calendar } from 'lucide-react';
import { supabase, Car } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import CarModel3D from '../components/CarModel3D';

export default function CarDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedColor, setSelectedColor] = useState('');

  useEffect(() => {
    if (id) {
      fetchCar(id);
    }
  }, [id]);

  const fetchCar = async (carId: string) => {
    try {
      const { data, error } = await supabase
        .from('cars')
        .select('*')
        .eq('id', carId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setCar(data);
        setSelectedColor(data.couleurs_disponibles[0] || '#000000');
      }
    } catch (error) {
      console.error('Error fetching car:', error);
    } finally {
      setLoading(false);
    }
  };

  const colorMap: Record<string, string> = {
    'Noir': '#000000',
    'Blanc': '#FFFFFF',
    'Gris': '#808080',
    'Bleu': '#0066CC',
    'Rouge': '#CC0000',
    'Jaune': '#FFD700',
  };

  const handleReservation = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    navigate(`/reservation/${id}`);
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-black to-gray-900 py-20">
      <div className="max-w-7xl mx-auto px-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-gray-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
          <span>Retour</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-8 h-96">
              <CarModel3D color={colorMap[selectedColor] || selectedColor} />
            </div>

            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6">
              <h3 className="text-white font-semibold mb-4">Couleurs disponibles</h3>
              <div className="flex space-x-3">
                {car.couleurs_disponibles.map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedColor(color)}
                    className={`w-12 h-12 rounded-full border-2 transition-all ${
                      selectedColor === color ? 'border-blue-500 scale-110' : 'border-gray-600'
                    }`}
                    style={{ backgroundColor: colorMap[color] || color }}
                    title={color}
                  />
                ))}
              </div>
            </div>

            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 overflow-hidden">
              <img
                src={car.image_url}
                alt={`${car.marque} ${car.modele}`}
                className="w-full h-64 object-cover"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div>
              <div className="inline-block bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-semibold mb-4">
                {car.type}
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">
                {car.marque} {car.modele}
              </h1>
              <p className="text-gray-400 text-lg">{car.description}</p>
            </div>

            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">Caractéristiques techniques</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-3">
                  <div className="bg-blue-500/20 p-3 rounded-lg">
                    <Gauge className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Puissance</p>
                    <p className="text-white font-semibold">{car.puissance}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="bg-blue-500/20 p-3 rounded-lg">
                    <Fuel className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Carburant</p>
                    <p className="text-white font-semibold">{car.carburant}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="bg-blue-500/20 p-3 rounded-lg">
                    <Settings className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Transmission</p>
                    <p className="text-white font-semibold">{car.boite}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="bg-blue-500/20 p-3 rounded-lg">
                    <Users className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Places</p>
                    <p className="text-white font-semibold">{car.places} personnes</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-gray-900/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Consommation</span>
                  <span className="text-white font-semibold">{car.consommation}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-gray-400 text-sm">Prix de location</p>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-4xl font-bold text-blue-500">{car.prix_par_jour}</span>
                    <span className="text-gray-400">DT/jour</span>
                  </div>
                </div>
                <div className={`px-4 py-2 rounded-lg ${car.disponible ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>
                  {car.disponible ? 'Disponible' : 'Non disponible'}
                </div>
              </div>

              <button
                onClick={handleReservation}
                disabled={!car.disponible}
                className="w-full flex items-center justify-center space-x-2 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg font-semibold hover:shadow-lg hover:shadow-blue-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Calendar className="h-5 w-5" />
                <span>{user ? 'Réserver maintenant' : 'Connectez-vous pour réserver'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
