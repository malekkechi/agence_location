import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Car = {
  id: string;
  marque: string;
  modele: string;
  type: string;
  prix_par_jour: number;
  image_url: string;
  model_3d_url?: string;
  description: string;
  puissance: string;
  consommation: string;
  carburant: string;
  boite: string;
  places: number;
  couleurs_disponibles: string[];
  disponible: boolean;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  nom: string;
  prenom: string;
  telephone?: string;
  role: 'client' | 'admin';
  created_at: string;
  updated_at: string;
};

export type Reservation = {
  id: string;
  user_id: string;
  car_id: string;
  date_debut: string;
  date_fin: string;
  total: number;
  statut: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  options: {
    gps?: boolean;
    chauffeur?: boolean;
    siege_bebe?: boolean;
    assurance?: boolean;
  };
  created_at: string;
  updated_at: string;
};
