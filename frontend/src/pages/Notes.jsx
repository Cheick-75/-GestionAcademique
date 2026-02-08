import { useState, useEffect } from 'react';
import { getNotes, createNote, updateNote, deleteNote, getEtudiants, getMatieres, getEnseignantMe } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiX } from 'react-icons/fi';

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [etudiants, setEtudiants] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ etudiant_id: '', matiere_id: '', note: '' });
  const [enseignantMatiere, setEnseignantMatiere] = useState(null);
  const { hasRole, user } = useAuth();

  const isEnseignant = user?.role === 'enseignant';
  const isEtudiant = user?.role === 'etudiant';

  const load = async () => {
    try {
      const [n, e, m] = await Promise.all([getNotes(), getEtudiants(), getMatieres()]);
      setNotes(n.data);
      setEtudiants(e.data);
      setMatieres(m.data);

      // Récupérer la matière de l'enseignant connecté
      if (isEnseignant) {
        try {
          const res = await getEnseignantMe();
          setEnseignantMatiere(res.data);
        } catch (err) {
          console.error('Erreur profil enseignant', err);
        }
      }
    } catch (err) {
      toast.error('Erreur de chargement');
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const matiereId = isEnseignant && enseignantMatiere ? enseignantMatiere.matiere_id : Number(form.matiere_id);
      if (editing) {
        await updateNote(editing.id, { note: Number(form.note) });
        toast.success('Note modifiée');
      } else {
        await createNote({
          etudiant_id: Number(form.etudiant_id),
          matiere_id: matiereId,
          note: Number(form.note)
        });
        toast.success('Note ajoutée');
      }
      setForm({ etudiant_id: '', matiere_id: '', note: '' });
      setEditing(null);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleEdit = (note) => {
    setForm({ etudiant_id: note.etudiant_id.toString(), matiere_id: note.matiere_id.toString(), note: note.note.toString() });
    setEditing(note);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Supprimer cette note ?')) return;
    try { await deleteNote(id); toast.success('Note supprimée'); load(); }
    catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title">
          {isEtudiant ? 'Mes Notes' : isEnseignant && enseignantMatiere ? `Notes - ${enseignantMatiere.matiere_nom}` : 'Gestion des Notes'}
        </h2>
        {hasRole('administrateur', 'enseignant', 'administration') && (
          <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditing(null); setForm({ etudiant_id: '', matiere_id: '', note: '' }); }}>
            <FiPlus /> Nouvelle note
          </button>
        )}
      </div>

      {showForm && (
        <form className="form-card" onSubmit={handleSubmit}>
          <h3>{editing ? 'Modifier la' : 'Nouvelle'} Note</h3>
          <div className="form-row">
            {!editing && (
              <>
                <div className="form-group">
                  <label>Étudiant *</label>
                  <select value={form.etudiant_id} onChange={e => setForm({ ...form, etudiant_id: e.target.value })} required>
                    <option value="">-- Sélectionner --</option>
                    {etudiants.map(e => <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>)}
                  </select>
                </div>
                {isEnseignant && enseignantMatiere ? (
                  <div className="form-group">
                    <label>Matière</label>
                    <input value={enseignantMatiere.matiere_nom} disabled />
                  </div>
                ) : (
                  <div className="form-group">
                    <label>Matière *</label>
                    <select value={form.matiere_id} onChange={e => setForm({ ...form, matiere_id: e.target.value })} required>
                      <option value="">-- Sélectionner --</option>
                      {matieres.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
                    </select>
                  </div>
                )}
              </>
            )}
            <div className="form-group">
              <label>Note /20 *</label>
              <input type="number" min="0" max="20" step="0.25" value={form.note}
                onChange={e => setForm({ ...form, note: e.target.value })} required placeholder="0 - 20" />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">{editing ? 'Modifier' : 'Ajouter'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setEditing(null); }}>Annuler</button>
          </div>
        </form>
      )}

      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Étudiant</th>
              <th>Matière</th>
              <th>Note /20</th>
              {!isEtudiant && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {notes.map(n => (
              <tr key={n.id}>
                <td>{n.id}</td>
                <td><strong>{n.etudiant_prenom} {n.etudiant_nom}</strong></td>
                <td>{n.matiere_nom}</td>
                <td className={n.note < 10 ? 'note-faible' : 'note-ok'}><strong>{n.note}</strong></td>
                {!isEtudiant && (
                  <td className="actions">
                    {hasRole('administrateur', 'enseignant', 'administration') && (
                      <button className="btn-icon" onClick={() => handleEdit(n)} title="Modifier"><FiEdit2 /></button>
                    )}
                    {hasRole('administrateur', 'enseignant') && (
                      <button className="btn-icon danger" onClick={() => handleDelete(n.id)} title="Supprimer"><FiTrash2 /></button>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {notes.length === 0 && <tr><td colSpan={isEtudiant ? "4" : "5"} className="empty">Aucune note</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
