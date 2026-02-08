const pool = require('../config/database');
const bcrypt = require('bcryptjs');

async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Table des utilisateurs
    await client.query(`
      CREATE TABLE IF NOT EXISTS utilisateurs (
        id SERIAL PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('administrateur', 'enseignant', 'etudiant', 'administration')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Table des collèges
    await client.query(`
      CREATE TABLE IF NOT EXISTS colleges (
        id SERIAL PRIMARY KEY,
        nom VARCHAR(200) NOT NULL,
        site_web VARCHAR(300),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Table des salles
    await client.query(`
      CREATE TABLE IF NOT EXISTS salles (
        id SERIAL PRIMARY KEY,
        nom VARCHAR(100) NOT NULL,
        nombre_places INTEGER NOT NULL DEFAULT 30,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Table des matières
    await client.query(`
      CREATE TABLE IF NOT EXISTS matieres (
        id SERIAL PRIMARY KEY,
        nom VARCHAR(200) NOT NULL,
        salle_id INTEGER REFERENCES salles(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Table des départements
    await client.query(`
      CREATE TABLE IF NOT EXISTS departements (
        id SERIAL PRIMARY KEY,
        nom VARCHAR(200) NOT NULL,
        college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
        responsable_id INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Table des enseignants
    await client.query(`
      CREATE TABLE IF NOT EXISTS enseignants (
        id SERIAL PRIMARY KEY,
        nom VARCHAR(100) NOT NULL,
        prenom VARCHAR(100) NOT NULL,
        telephone VARCHAR(20),
        email VARCHAR(200),
        date_prise_fonction DATE,
        indice VARCHAR(50),
        departement_id INTEGER REFERENCES departements(id) ON DELETE SET NULL,
        matiere_id INTEGER REFERENCES matieres(id) ON DELETE SET NULL,
        user_id INTEGER UNIQUE REFERENCES utilisateurs(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Ajouter la clé étrangère pour responsable_id dans departements
    await client.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name = 'fk_departement_responsable'
        ) THEN
          ALTER TABLE departements
          ADD CONSTRAINT fk_departement_responsable
          FOREIGN KEY (responsable_id) REFERENCES enseignants(id) ON DELETE SET NULL;
        END IF;
      END $$
    `);

    // Table des étudiants
    await client.query(`
      CREATE TABLE IF NOT EXISTS etudiants (
        id SERIAL PRIMARY KEY,
        nom VARCHAR(100) NOT NULL,
        prenom VARCHAR(100) NOT NULL,
        telephone VARCHAR(20),
        email VARCHAR(200),
        annee_entree INTEGER NOT NULL,
        college_id INTEGER REFERENCES colleges(id) ON DELETE SET NULL,
        user_id INTEGER UNIQUE REFERENCES utilisateurs(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Table d'inscription (étudiants <-> matières)
    await client.query(`
      CREATE TABLE IF NOT EXISTS inscriptions (
        id SERIAL PRIMARY KEY,
        etudiant_id INTEGER NOT NULL REFERENCES etudiants(id) ON DELETE CASCADE,
        matiere_id INTEGER NOT NULL REFERENCES matieres(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(etudiant_id, matiere_id)
      )
    `);

    // Table des notes
    await client.query(`
      CREATE TABLE IF NOT EXISTS notes (
        id SERIAL PRIMARY KEY,
        etudiant_id INTEGER NOT NULL REFERENCES etudiants(id) ON DELETE CASCADE,
        matiere_id INTEGER NOT NULL REFERENCES matieres(id) ON DELETE CASCADE,
        note DECIMAL(5,2) NOT NULL CHECK (note >= 0 AND note <= 20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(etudiant_id, matiere_id)
      )
    `);

    // Créer l'utilisateur administrateur par défaut
    const adminExists = await client.query(
      "SELECT id FROM utilisateurs WHERE username = 'admin'"
    );
    if (adminExists.rows.length === 0) {
      const hash = await bcrypt.hash('admin123', 10);
      await client.query(
        "INSERT INTO utilisateurs (username, password_hash, role) VALUES ('admin', $1, 'administrateur')",
        [hash]
      );
      console.log('Utilisateur admin créé (login: admin / mot de passe: admin123)');
    }

    await client.query('COMMIT');
    console.log('Base de données initialisée avec succès !');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Erreur lors de l\'initialisation:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

// Exécuter si appelé directement
if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = initDatabase;
