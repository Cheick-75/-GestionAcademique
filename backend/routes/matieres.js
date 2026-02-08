const express = require('express');
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/matieres
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*,
        s.nom as salle_nom, s.nombre_places,
        (SELECT COUNT(*) FROM enseignants e WHERE e.matiere_id = m.id) as nb_enseignants,
        (SELECT COUNT(*) FROM inscriptions i WHERE i.matiere_id = m.id) as nb_inscrits
      FROM matieres m
      LEFT JOIN salles s ON m.salle_id = s.id
      ORDER BY m.nom
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/matieres/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*, s.nom as salle_nom, s.nombre_places
      FROM matieres m
      LEFT JOIN salles s ON m.salle_id = s.id
      WHERE m.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Matière non trouvée' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/matieres/:id/moyenne - Moyenne par matière
router.get('/:id/moyenne', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        m.nom as matiere,
        ROUND(AVG(n.note), 2) as moyenne_matiere,
        ROUND(MIN(n.note), 2) as note_min,
        ROUND(MAX(n.note), 2) as note_max,
        COUNT(n.id) as nb_notes
      FROM matieres m
      LEFT JOIN notes n ON n.matiere_id = m.id
      WHERE m.id = $1
      GROUP BY m.id, m.nom
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.json({ matiere: '', moyenne_matiere: null });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/matieres
router.post('/', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, salle_id } = req.body;
    if (!nom) {
      return res.status(400).json({ error: 'Le nom est requis' });
    }
    const result = await pool.query(
      'INSERT INTO matieres (nom, salle_id) VALUES ($1, $2) RETURNING *',
      [nom, salle_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/matieres/:id
router.put('/:id', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, salle_id } = req.body;
    const result = await pool.query(
      'UPDATE matieres SET nom = $1, salle_id = $2 WHERE id = $3 RETURNING *',
      [nom, salle_id || null, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Matière non trouvée' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/matieres/:id
router.delete('/:id', authenticateToken, authorizeRoles('administrateur'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM matieres WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Matière non trouvée' });
    }
    res.json({ message: 'Matière supprimée' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
