const express = require('express');
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/salles
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT s.*,
        (SELECT COUNT(*) FROM matieres m WHERE m.salle_id = s.id) as nb_matieres
      FROM salles s ORDER BY s.nom
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/salles/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM salles WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Salle non trouvée' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/salles
router.post('/', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, nombre_places } = req.body;
    if (!nom) {
      return res.status(400).json({ error: 'Le nom est requis' });
    }
    const result = await pool.query(
      'INSERT INTO salles (nom, nombre_places) VALUES ($1, $2) RETURNING *',
      [nom, nombre_places || 30]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/salles/:id
router.put('/:id', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, nombre_places } = req.body;
    const result = await pool.query(
      'UPDATE salles SET nom = $1, nombre_places = $2 WHERE id = $3 RETURNING *',
      [nom, nombre_places, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Salle non trouvée' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/salles/:id
router.delete('/:id', authenticateToken, authorizeRoles('administrateur'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM salles WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Salle non trouvée' });
    }
    res.json({ message: 'Salle supprimée' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
