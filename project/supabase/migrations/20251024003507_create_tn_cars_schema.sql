/*
  # TN Cars - Base de données complète

  ## Objectif
  Création de la structure complète pour la plateforme de location de voitures TN Cars,
  incluant la gestion des véhicules, utilisateurs, réservations et options.

  ## 1. Tables créées

  ### `cars` - Catalogue des véhicules
    - `id` (uuid, primary key) - Identifiant unique du véhicule
    - `marque` (text) - Marque du véhicule (ex: Mercedes, BMW)
    - `modele` (text) - Modèle du véhicule
    - `type` (text) - Type de véhicule (SUV, berline, sportive, etc.)
    - `prix_par_jour` (numeric) - Prix de location journalier
    - `image_url` (text) - URL de l'image principale
    - `model_3d_url` (text) - URL du modèle 3D (optionnel)
    - `description` (text) - Description détaillée
    - `puissance` (text) - Puissance du moteur
    - `consommation` (text) - Consommation de carburant
    - `carburant` (text) - Type de carburant
    - `boite` (text) - Type de boîte de vitesse
    - `places` (integer) - Nombre de places
    - `couleurs_disponibles` (jsonb) - Couleurs disponibles en JSON
    - `disponible` (boolean) - Disponibilité du véhicule
    - `created_at` (timestamptz) - Date de création
    - `updated_at` (timestamptz) - Date de modification

  ### `profiles` - Profils utilisateurs étendus
    - `id` (uuid, primary key, foreign key to auth.users)
    - `nom` (text) - Nom de famille
    - `prenom` (text) - Prénom
    - `telephone` (text) - Numéro de téléphone
    - `role` (text) - Rôle (client, admin)
    - `created_at` (timestamptz) - Date de création
    - `updated_at` (timestamptz) - Date de modification

  ### `reservations` - Réservations de véhicules
    - `id` (uuid, primary key) - Identifiant unique
    - `user_id` (uuid, foreign key) - Référence au profil utilisateur
    - `car_id` (uuid, foreign key) - Référence au véhicule
    - `date_debut` (date) - Date de début de location
    - `date_fin` (date) - Date de fin de location
    - `total` (numeric) - Montant total
    - `statut` (text) - Statut (pending, confirmed, completed, cancelled)
    - `options` (jsonb) - Options supplémentaires (GPS, chauffeur, etc.)
    - `created_at` (timestamptz) - Date de création
    - `updated_at` (timestamptz) - Date de modification

  ## 2. Sécurité (RLS - Row Level Security)
  
  ### Politiques pour `cars`
    - Tout le monde peut voir les voitures disponibles (SELECT)
    - Seuls les administrateurs peuvent créer/modifier/supprimer (INSERT/UPDATE/DELETE)

  ### Politiques pour `profiles`
    - Les utilisateurs peuvent voir leur propre profil (SELECT)
    - Les utilisateurs peuvent mettre à jour leur propre profil (UPDATE)
    - Les administrateurs peuvent tout voir et modifier

  ### Politiques pour `reservations`
    - Les utilisateurs peuvent voir leurs propres réservations (SELECT)
    - Les utilisateurs authentifiés peuvent créer des réservations (INSERT)
    - Les utilisateurs peuvent modifier leurs réservations en attente (UPDATE)
    - Les administrateurs ont accès complet

  ## 3. Fonctions et Triggers
    - Trigger pour mettre à jour automatiquement `updated_at`
    - Fonction pour créer automatiquement un profil lors de l'inscription
*/

-- Extension pour générer des UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Table des véhicules
CREATE TABLE IF NOT EXISTS cars (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  marque text NOT NULL,
  modele text NOT NULL,
  type text NOT NULL,
  prix_par_jour numeric(10,2) NOT NULL,
  image_url text NOT NULL,
  model_3d_url text,
  description text NOT NULL,
  puissance text NOT NULL,
  consommation text NOT NULL,
  carburant text NOT NULL,
  boite text NOT NULL,
  places integer NOT NULL DEFAULT 5,
  couleurs_disponibles jsonb DEFAULT '[]'::jsonb,
  disponible boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table des profils utilisateurs
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nom text NOT NULL,
  prenom text NOT NULL,
  telephone text,
  role text DEFAULT 'client' CHECK (role IN ('client', 'admin')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table des réservations
CREATE TABLE IF NOT EXISTS reservations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  car_id uuid NOT NULL REFERENCES cars(id) ON DELETE RESTRICT,
  date_debut date NOT NULL,
  date_fin date NOT NULL,
  total numeric(10,2) NOT NULL,
  statut text DEFAULT 'pending' CHECK (statut IN ('pending', 'confirmed', 'completed', 'cancelled')),
  options jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_dates CHECK (date_fin >= date_debut)
);

-- Triggers pour updated_at
CREATE TRIGGER update_cars_updated_at
  BEFORE UPDATE ON cars
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reservations_updated_at
  BEFORE UPDATE ON reservations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_cars_type ON cars(type);
CREATE INDEX IF NOT EXISTS idx_cars_disponible ON cars(disponible);
CREATE INDEX IF NOT EXISTS idx_reservations_user_id ON reservations(user_id);
CREATE INDEX IF NOT EXISTS idx_reservations_car_id ON reservations(car_id);
CREATE INDEX IF NOT EXISTS idx_reservations_dates ON reservations(date_debut, date_fin);

-- Activer RLS sur toutes les tables
ALTER TABLE cars ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour cars
CREATE POLICY "Anyone can view available cars"
  ON cars FOR SELECT
  USING (disponible = true OR auth.jwt()->>'role' = 'admin');

CREATE POLICY "Admins can insert cars"
  ON cars FOR INSERT
  TO authenticated
  WITH CHECK (auth.jwt()->>'role' = 'admin');

CREATE POLICY "Admins can update cars"
  ON cars FOR UPDATE
  TO authenticated
  USING (auth.jwt()->>'role' = 'admin')
  WITH CHECK (auth.jwt()->>'role' = 'admin');

CREATE POLICY "Admins can delete cars"
  ON cars FOR DELETE
  TO authenticated
  USING (auth.jwt()->>'role' = 'admin');

-- Politiques RLS pour profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR auth.jwt()->>'role' = 'admin');

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.jwt()->>'role' = 'admin');

-- Politiques RLS pour reservations
CREATE POLICY "Users can view own reservations"
  ON reservations FOR SELECT
  TO authenticated
  USING (user_id IN (SELECT id FROM profiles WHERE id = auth.uid()) OR auth.jwt()->>'role' = 'admin');

CREATE POLICY "Authenticated users can create reservations"
  ON reservations FOR INSERT
  TO authenticated
  WITH CHECK (user_id IN (SELECT id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can update own pending reservations"
  ON reservations FOR UPDATE
  TO authenticated
  USING (user_id IN (SELECT id FROM profiles WHERE id = auth.uid()) AND statut = 'pending')
  WITH CHECK (user_id IN (SELECT id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Admins can manage all reservations"
  ON reservations FOR ALL
  TO authenticated
  USING (auth.jwt()->>'role' = 'admin')
  WITH CHECK (auth.jwt()->>'role' = 'admin');

-- Fonction pour créer automatiquement un profil lors de l'inscription
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, nom, prenom, telephone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nom', ''),
    COALESCE(NEW.raw_user_meta_data->>'prenom', ''),
    COALESCE(NEW.raw_user_meta_data->>'telephone', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'client')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour créer automatiquement un profil
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Insérer des données de démonstration pour les voitures
INSERT INTO cars (marque, modele, type, prix_par_jour, image_url, description, puissance, consommation, carburant, boite, places, couleurs_disponibles, disponible) VALUES
  ('Mercedes', 'Classe C', 'Berline', 120.00, 'https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg', 'Berline élégante et confortable, parfaite pour les voyages d''affaires ou en famille.', '184 ch', '5.8 L/100km', 'Essence', 'Automatique', 5, '["Noir", "Blanc", "Gris", "Bleu"]', true),
  ('BMW', 'X5', 'SUV', 150.00, 'https://images.pexels.com/photos/244206/pexels-photo-244206.jpeg', 'SUV luxueux offrant espace, confort et performances exceptionnelles.', '265 ch', '7.2 L/100km', 'Diesel', 'Automatique', 7, '["Noir", "Blanc", "Gris"]', true),
  ('Audi', 'A4', 'Berline', 110.00, 'https://images.pexels.com/photos/1719648/pexels-photo-1719648.jpeg', 'Berline sportive alliant technologie avancée et design raffiné.', '190 ch', '5.5 L/100km', 'Essence', 'Automatique', 5, '["Noir", "Blanc", "Rouge", "Gris"]', true),
  ('Porsche', '911', 'Sportive', 300.00, 'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg', 'Voiture de sport emblématique offrant des sensations de conduite uniques.', '385 ch', '9.0 L/100km', 'Essence', 'Automatique', 4, '["Rouge", "Noir", "Blanc", "Jaune"]', true),
  ('Range Rover', 'Evoque', 'SUV', 140.00, 'https://images.pexels.com/photos/193991/pexels-photo-193991.jpeg', 'SUV compact au design moderne, idéal pour la ville et les escapades.', '150 ch', '6.5 L/100km', 'Diesel', 'Automatique', 5, '["Noir", "Blanc", "Gris", "Bleu"]', true),
  ('Tesla', 'Model 3', 'Berline', 130.00, 'https://images.pexels.com/photos/2402235/pexels-photo-2402235.jpeg', 'Berline électrique innovante avec autopilot et performances impressionnantes.', '450 ch', '15 kWh/100km', 'Électrique', 'Automatique', 5, '["Blanc", "Noir", "Bleu", "Rouge"]', true);