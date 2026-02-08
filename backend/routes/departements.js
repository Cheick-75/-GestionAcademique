const express = require('express');
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/departements
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT d.*,
        c.nom as college_nom,
        e.nom as responsable_nom, e.prenom as responsable_prenom,
        (SELECT COUNT(*) FROM enseignants en WHERE en.departement_id = d.id) as nb_enseignants
      FROM departements d
      LEFT JOIN colleges c ON d.college_id = c.id
      LEFT JOIN enseignants e ON d.responsable_id = e.id
      ORDER BY d.nom
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/departements/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT d.*,
        c.nom as college_nom,
        e.nom as responsable_nom, e.prenom as responsable_prenom
      FROM departements d
      LEFT JOIN colleges c ON d.college_id = c.id
      LEFT JOIN enseignants e ON d.responsable_id = e.id
      WHERE d.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Département non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/departements/college/:collegeId
router.get('/college/:collegeId', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM departements WHERE college_id = $1 ORDER BY nom',
      [req.params.collegeId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/departements
router.post('/', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, college_id, responsable_id } = req.body;
    if (!nom || !college_id) {
      return res.status(400).json({ error: 'Le nom et le collège sont requis' });
    }
    const result = await pool.query(
      'INSERT INTO departements (nom, college_id, responsable_id) VALUES ($1, $2, $3) RETURNING *',
      [nom, college_id, responsable_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/departements/:id
router.put('/:id', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, college_id, responsable_id } = req.body;
    const result = await pool.query(
      'UPDATE departements SET nom = $1, college_id = $2, responsable_id = $3 WHERE id = $4 RETURNING *',
      [nom, college_id, responsable_id || null, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Département non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/departements/:id
router.delete('/:id', authenticateToken, authorizeRoles('administrateur'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM departements WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Département non trouvé' });
    }
    res.json({ message: 'Département supprimé' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/departements/:id/moyenne - Moyenne par département
router.get('/:id/moyenne', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        d.nom as departement,
        ROUND(AVG(n.note), 2) as moyenne_departement,
        COUNT(DISTINCT n.etudiant_id) as nb_etudiants_notes,
        COUNT(n.id) as nb_notes
      FROM departements d
      JOIN enseignants e ON e.departement_id = d.id
      JOIN matieres m ON e.matiere_id = m.id
      JOIN notes n ON n.matiere_id = m.id
      WHERE d.id = $1
      GROUP BY d.id, d.nom
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.json({ departement: '', moyenne_departement: null, nb_etudiants_notes: 0, nb_notes: 0 });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
