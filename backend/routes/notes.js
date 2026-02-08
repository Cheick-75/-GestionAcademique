const express = require('express');
const pool = require('../config/database');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// GET /api/notes - Notes filtrées selon le rôle
router.get('/', authenticateToken, async (req, res) => {
  try {
    if (req.user.role === 'enseignant') {
      // L'enseignant ne voit que les notes de sa matière
      const ens = await pool.query('SELECT matiere_id FROM enseignants WHERE user_id = $1', [req.user.id]);
      if (ens.rows.length === 0 || !ens.rows[0].matiere_id) {
        return res.json([]);
      }
      const result = await pool.query(`
        SELECT n.*,
          et.nom as etudiant_nom, et.prenom as etudiant_prenom,
          m.nom as matiere_nom
        FROM notes n
        JOIN etudiants et ON n.etudiant_id = et.id
        JOIN matieres m ON n.matiere_id = m.id
        WHERE n.matiere_id = $1
        ORDER BY et.nom, et.prenom
      `, [ens.rows[0].matiere_id]);
      return res.json(result.rows);
    }

    if (req.user.role === 'etudiant') {
      // L'étudiant ne voit que ses propres notes
      const etu = await pool.query('SELECT id FROM etudiants WHERE user_id = $1', [req.user.id]);
      if (etu.rows.length === 0) {
        return res.json([]);
      }
      const result = await pool.query(`
        SELECT n.*,
          et.nom as etudiant_nom, et.prenom as etudiant_prenom,
          m.nom as matiere_nom
        FROM notes n
        JOIN etudiants et ON n.etudiant_id = et.id
        JOIN matieres m ON n.matiere_id = m.id
        WHERE n.etudiant_id = $1
        ORDER BY m.nom
      `, [etu.rows[0].id]);
      return res.json(result.rows);
    }

    // Admin / administration : toutes les notes
    const result = await pool.query(`
      SELECT n.*,
        et.nom as etudiant_nom, et.prenom as etudiant_prenom,
        m.nom as matiere_nom
      FROM notes n
      JOIN etudiants et ON n.etudiant_id = et.id
      JOIN matieres m ON n.matiere_id = m.id
      ORDER BY et.nom, et.prenom, m.nom
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/notes
router.post('/', authenticateToken, authorizeRoles('administrateur', 'enseignant', 'administration'), async (req, res) => {
  try {
    const { etudiant_id, matiere_id, note } = req.body;
    if (!etudiant_id || !matiere_id || note === undefined) {
      return res.status(400).json({ error: 'Étudiant, matière et note sont requis' });
    }
    if (note < 0 || note > 20) {
      return res.status(400).json({ error: 'La note doit être entre 0 et 20' });
    }

    // Vérifier que l'enseignant n'ajoute que dans sa matière
    if (req.user.role === 'enseignant') {
      const ens = await pool.query('SELECT matiere_id FROM enseignants WHERE user_id = $1', [req.user.id]);
      if (ens.rows.length === 0 || ens.rows[0].matiere_id !== matiere_id) {
        return res.status(403).json({ error: 'Vous ne pouvez ajouter des notes que pour votre matière' });
      }
    }

    const result = await pool.query(
      'INSERT INTO notes (etudiant_id, matiere_id, note) VALUES ($1, $2, $3) RETURNING *',
      [etudiant_id, matiere_id, note]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Une note existe déjà pour cet étudiant dans cette matière' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/notes/:id
router.put('/:id', authenticateToken, authorizeRoles('administrateur', 'enseignant', 'administration'), async (req, res) => {
  try {
    const { note } = req.body;
    if (note === undefined || note < 0 || note > 20) {
      return res.status(400).json({ error: 'La note doit être entre 0 et 20' });
    }

    // Vérifier que l'enseignant ne modifie que les notes de sa matière
    if (req.user.role === 'enseignant') {
      const ens = await pool.query('SELECT matiere_id FROM enseignants WHERE user_id = $1', [req.user.id]);
      const noteData = await pool.query('SELECT matiere_id FROM notes WHERE id = $1', [req.params.id]);
      if (ens.rows.length === 0 || noteData.rows.length === 0 || ens.rows[0].matiere_id !== noteData.rows[0].matiere_id) {
        return res.status(403).json({ error: 'Vous ne pouvez modifier que les notes de votre matière' });
      }
    }

    const result = await pool.query(
      'UPDATE notes SET note = $1 WHERE id = $2 RETURNING *',
      [note, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Note non trouvée' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/notes/:id
router.delete('/:id', authenticateToken, authorizeRoles('administrateur', 'enseignant'), async (req, res) => {
  try {
    // Vérifier que l'enseignant ne supprime que les notes de sa matière
    if (req.user.role === 'enseignant') {
      const ens = await pool.query('SELECT matiere_id FROM enseignants WHERE user_id = $1', [req.user.id]);
      const noteData = await pool.query('SELECT matiere_id FROM notes WHERE id = $1', [req.params.id]);
      if (ens.rows.length === 0 || noteData.rows.length === 0 || ens.rows[0].matiere_id !== noteData.rows[0].matiere_id) {
        return res.status(403).json({ error: 'Vous ne pouvez supprimer que les notes de votre matière' });
      }
    }

    const result = await pool.query('DELETE FROM notes WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Note non trouvée' });
    }
    res.json({ message: 'Note supprimée' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/notes/moyennes/matieres - Moyennes par matière
router.get('/moyennes/matieres', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        m.id, m.nom as matiere,
        ROUND(AVG(n.note), 2) as moyenne,
        ROUND(MIN(n.note), 2) as note_min,
        ROUND(MAX(n.note), 2) as note_max,
        COUNT(n.id) as nb_notes
      FROM matieres m
      LEFT JOIN notes n ON n.matiere_id = m.id
      GROUP BY m.id, m.nom
      ORDER BY m.nom
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/notes/moyennes/departements - Moyennes par département
router.get('/moyennes/departements', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        d.id, d.nom as departement,
        ROUND(AVG(n.note), 2) as moyenne,
        COUNT(DISTINCT n.etudiant_id) as nb_etudiants,
        COUNT(n.id) as nb_notes
      FROM departements d
      JOIN enseignants e ON e.departement_id = d.id
      JOIN matieres m ON e.matiere_id = m.id
      JOIN notes n ON n.matiere_id = m.id
      GROUP BY d.id, d.nom
      ORDER BY d.nom
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/notes/moyennes/etudiants - Moyennes générales par étudiant
router.get('/moyennes/etudiants', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        et.id, et.nom, et.prenom,
        ROUND(AVG(n.note), 2) as moyenne_generale,
        COUNT(n.id) as nb_notes
      FROM etudiants et
      LEFT JOIN notes n ON n.etudiant_id = et.id
      GROUP BY et.id, et.nom, et.prenom
      ORDER BY moyenne_generale DESC NULLS LAST
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
