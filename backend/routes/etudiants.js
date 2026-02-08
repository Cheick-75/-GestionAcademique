const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/etudiants
router.get('/', authenticateToken, async (req, res) => {
  try {
    // L'étudiant ne voit que ses propres informations
    if (req.user.role === 'etudiant') {
      const result = await pool.query(`
        SELECT et.*,
          c.nom as college_nom,
          u.username
        FROM etudiants et
        LEFT JOIN colleges c ON et.college_id = c.id
        LEFT JOIN utilisateurs u ON et.user_id = u.id
        WHERE et.user_id = $1
      `, [req.user.id]);
      return res.json(result.rows);
    }

    const result = await pool.query(`
      SELECT et.*,
        c.nom as college_nom,
        u.username
      FROM etudiants et
      LEFT JOIN colleges c ON et.college_id = c.id
      LEFT JOIN utilisateurs u ON et.user_id = u.id
      ORDER BY et.nom, et.prenom
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/etudiants/:id
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    // L'étudiant ne peut voir que sa propre fiche
    if (req.user.role === 'etudiant') {
      const own = await pool.query('SELECT id FROM etudiants WHERE user_id = $1 AND id = $2', [req.user.id, req.params.id]);
      if (own.rows.length === 0) {
        return res.status(403).json({ error: 'Accès non autorisé' });
      }
    }

    const result = await pool.query(`
      SELECT et.*,
        c.nom as college_nom,
        u.username
      FROM etudiants et
      LEFT JOIN colleges c ON et.college_id = c.id
      LEFT JOIN utilisateurs u ON et.user_id = u.id
      WHERE et.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Étudiant non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/etudiants/:id/fiche - Fiche signalétique
router.get('/:id/fiche', authenticateToken, async (req, res) => {
  try {
    if (req.user.role === 'etudiant') {
      const own = await pool.query('SELECT id FROM etudiants WHERE user_id = $1 AND id = $2', [req.user.id, req.params.id]);
      if (own.rows.length === 0) {
        return res.status(403).json({ error: 'Accès non autorisé' });
      }
    }

    const result = await pool.query(`
      SELECT et.prenom, et.nom, et.telephone, et.email,
        c.nom as college_nom, et.annee_entree
      FROM etudiants et
      LEFT JOIN colleges c ON et.college_id = c.id
      WHERE et.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Étudiant non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/etudiants/:id/notes - Notes et moyenne d'un étudiant
router.get('/:id/notes', authenticateToken, async (req, res) => {
  try {
    if (req.user.role === 'etudiant') {
      const own = await pool.query('SELECT id FROM etudiants WHERE user_id = $1 AND id = $2', [req.user.id, req.params.id]);
      if (own.rows.length === 0) {
        return res.status(403).json({ error: 'Accès non autorisé' });
      }
    }

    // Notes existantes
    const notes = await pool.query(`
      SELECT n.id, n.note, n.matiere_id,
        m.nom as matiere_nom
      FROM notes n
      JOIN matieres m ON n.matiere_id = m.id
      WHERE n.etudiant_id = $1
      ORDER BY m.nom
    `, [req.params.id]);

    // Moyenne générale
    const moyenne = await pool.query(`
      SELECT ROUND(AVG(note), 2) as moyenne_generale
      FROM notes WHERE etudiant_id = $1
    `, [req.params.id]);

    // Matières inscrites mais non notées
    const nonNotees = await pool.query(`
      SELECT m.id, m.nom
      FROM inscriptions i
      JOIN matieres m ON i.matiere_id = m.id
      WHERE i.etudiant_id = $1
        AND m.id NOT IN (SELECT matiere_id FROM notes WHERE etudiant_id = $1)
      ORDER BY m.nom
    `, [req.params.id]);

    res.json({
      notes: notes.rows,
      moyenne_generale: moyenne.rows[0]?.moyenne_generale || null,
      matieres_non_notees: nonNotees.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/etudiants/:id/inscriptions
router.get('/:id/inscriptions', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT i.id, i.matiere_id, m.nom as matiere_nom
      FROM inscriptions i
      JOIN matieres m ON i.matiere_id = m.id
      WHERE i.etudiant_id = $1
      ORDER BY m.nom
    `, [req.params.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/etudiants/:id/inscriptions
router.post('/:id/inscriptions', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { matiere_id } = req.body;
    const result = await pool.query(
      'INSERT INTO inscriptions (etudiant_id, matiere_id) VALUES ($1, $2) RETURNING *',
      [req.params.id, matiere_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'L\'étudiant est déjà inscrit à cette matière' });
    }
    res.status(500).json({ error: err.message });
  }
});

// POST /api/etudiants
router.post('/', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, prenom, telephone, email, annee_entree, college_id } = req.body;
    if (!nom || !prenom || !annee_entree) {
      return res.status(400).json({ error: 'Nom, prénom et année d\'entrée requis' });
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
      [username, hash, 'etudiant']
    );
    const userId = userResult.rows[0].id;

    // Créer l'étudiant lié au compte
    const result = await pool.query(
      `INSERT INTO etudiants (nom, prenom, telephone, email, annee_entree, college_id, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [nom, prenom, telephone, email, annee_entree, college_id || null, userId]
    );

    res.status(201).json({
      ...result.rows[0],
      credentials: { username, password: defaultPassword }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/etudiants/:id
router.put('/:id', authenticateToken, authorizeRoles('administrateur', 'administration'), async (req, res) => {
  try {
    const { nom, prenom, telephone, email, annee_entree, college_id } = req.body;
    const result = await pool.query(
      `UPDATE etudiants SET nom=$1, prenom=$2, telephone=$3, email=$4, annee_entree=$5, college_id=$6
       WHERE id=$7 RETURNING *`,
      [nom, prenom, telephone, email, annee_entree, college_id || null, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Étudiant non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/etudiants/:id
router.delete('/:id', authenticateToken, authorizeRoles('administrateur'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM etudiants WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Étudiant non trouvé' });
    }
    res.json({ message: 'Étudiant supprimé' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
