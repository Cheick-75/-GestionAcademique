const express = require('express');
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/colleges
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*,
        (SELECT COUNT(*) FROM departements d WHERE d.college_id = c.id) as nb_departements
      FROM colleges c ORDER BY c.nom
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/colleges/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM colleges WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Collège non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/colleges
router.post('/', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, site_web } = req.body;
    if (!nom) {
      return res.status(400).json({ error: 'Le nom est requis' });
    }
    const result = await pool.query(
      'INSERT INTO colleges (nom, site_web) VALUES ($1, $2) RETURNING *',
      [nom, site_web]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/colleges/:id
router.put('/:id', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, site_web } = req.body;
    const result = await pool.query(
      'UPDATE colleges SET nom = $1, site_web = $2 WHERE id = $3 RETURNING *',
      [nom, site_web, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Collège non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/colleges/:id
router.delete('/:id', authenticateToken, authorizeRoles('administrateur'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM colleges WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Collège non trouvé' });
    }
    res.json({ message: 'Collège supprimé' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
