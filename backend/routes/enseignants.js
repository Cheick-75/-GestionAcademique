const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/enseignants
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.*,
        d.nom as departement_nom,
        m.nom as matiere_nom,
        u.username
      FROM enseignants e
      LEFT JOIN departements d ON e.departement_id = d.id
      LEFT JOIN matieres m ON e.matiere_id = m.id
      LEFT JOIN utilisateurs u ON e.user_id = u.id
      ORDER BY e.nom, e.prenom
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/enseignants/me - Profil de l'enseignant connecté
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.*, m.nom as matiere_nom, d.nom as departement_nom
      FROM enseignants e
      LEFT JOIN matieres m ON e.matiere_id = m.id
      LEFT JOIN departements d ON e.departement_id = d.id
      WHERE e.user_id = $1
    `, [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Profil enseignant non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/enseignants/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.*,
        d.nom as departement_nom,
        m.nom as matiere_nom,
        u.username
      FROM enseignants e
      LEFT JOIN departements d ON e.departement_id = d.id
      LEFT JOIN matieres m ON e.matiere_id = m.id
      LEFT JOIN utilisateurs u ON e.user_id = u.id
      WHERE e.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Enseignant non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/enseignants/:id/fiche - Fiche signalétique
router.get('/:id/fiche', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.prenom, e.nom, e.telephone, e.email,
        d.nom as departement_nom, m.nom as matiere_nom
      FROM enseignants e
      LEFT JOIN departements d ON e.departement_id = d.id
      LEFT JOIN matieres m ON e.matiere_id = m.id
      WHERE e.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Enseignant non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/enseignants
router.post('/', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, prenom, telephone, email, date_prise_fonction, indice, departement_id, matiere_id } = req.body;
    if (!nom || !prenom) {
      return res.status(400).json({ error: 'Le nom et le prénom sont requis' });
    }

    // Générer le username : prenom.nom en minuscules sans accents
    const removeAccents = (str) => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let baseUsername = removeAccents(`${prenom}.${nom}`).toLowerCase().replace(/\s+/g, '');
    let username = baseUsername;
    let suffix = 1;

    // Vérifier l'unicité du username
    let exists = await pool.query('SELECT id FROM utilisateurs WHERE username = $1', [username]);
    while (exists.rows.length > 0) {
      suffix++;
      username = `${baseUsername}${suffix}`;
      exists = await pool.query('SELECT id FROM utilisateurs WHERE username = $1', [username]);
    }

    // Créer le compte utilisateur
    const defaultPassword = 'Passer123';
    const hash = await bcrypt.hash(defaultPassword, 10);
    const userResult = await pool.query(
      'INSERT INTO utilisateurs (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role',
      [username, hash, 'enseignant']
    );
    const userId = userResult.rows[0].id;

    // Créer l'enseignant lié au compte
    const result = await pool.query(
      `INSERT INTO enseignants (nom, prenom, telephone, email, date_prise_fonction, indice, departement_id, matiere_id, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [nom, prenom, telephone, email, date_prise_fonction || null, indice, departement_id || null, matiere_id || null, userId]
    );

    res.status(201).json({
      ...result.rows[0],
      credentials: { username, password: defaultPassword }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/enseignants/:id
router.put('/:id', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, prenom, telephone, email, date_prise_fonction, indice, departement_id, matiere_id } = req.body;
    const result = await pool.query(
      `UPDATE enseignants SET nom=$1, prenom=$2, telephone=$3, email=$4,
       date_prise_fonction=$5, indice=$6, departement_id=$7, matiere_id=$8
       WHERE id=$9 RETURNING *`,
      [nom, prenom, telephone, email, date_prise_fonction || null, indice, departement_id || null, matiere_id || null, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Enseignant non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/enseignants/:id
router.delete('/:id', authenticateToken, authorizeRoles('administrateur'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM enseignants WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Enseignant non trouvé' });
    }
    res.json({ message: 'Enseignant supprimé' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
