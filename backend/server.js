const express = require('express');
const cors = require('cors');
require('dotenv').config();

const initDatabase = require('./database/init');

const authRoutes = require('./routes/auth');
const collegesRoutes = require('./routes/colleges');
const departementsRoutes = require('./routes/departements');
const enseignantsRoutes = require('./routes/enseignants');
const etudiantsRoutes = require('./routes/etudiants');
const matieresRoutes = require('./routes/matieres');
const sallesRoutes = require('./routes/salles');
const notesRoutes = require('./routes/notes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes API
app.use('/api/auth', authRoutes);
app.use('/api/colleges', collegesRoutes);
app.use('/api/departements', departementsRoutes);
app.use('/api/enseignants', enseignantsRoutes);
app.use('/api/etudiants', etudiantsRoutes);
app.use('/api/matieres', matieresRoutes);
app.use('/api/salles', sallesRoutes);
app.use('/api/notes', notesRoutes);

// Route de test
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'API Gestion Académique opérationnelle' });
});

// Initialiser la base de données puis démarrer le serveur
initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Serveur démarré sur le port ${PORT}`);
      console.log(`API disponible sur http://localhost:${PORT}/api`);
    });
  })
  .catch((err) => {
    console.error('Impossible de démarrer le serveur:', err.message);
    process.exit(1);
  });
