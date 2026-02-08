import { useState, useEffect } from 'react';
import { getColleges, createCollege, updateCollege, deleteCollege } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiGlobe } from 'react-icons/fi';

export default function Colleges() {
  const [colleges, setColleges] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nom: '', site_web: '' });
  const { hasRole } = useAuth();

  const load = async () => {
    try {
      const res = await getColleges();
      setColleges(res.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateCollege(editing.id, form);
        toast.success('Collège modifié');
      } else {
        await createCollege(form);
        toast.success('Collège créé');
      }
      setForm({ nom: '', site_web: '' });
      setEditing(null);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleEdit = (college) => {
    setForm({ nom: college.nom, site_web: college.site_web || '' });
    setEditing(college);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce collège ?')) return;
    try {
      await deleteCollege(id);
      toast.success('Collège supprimé');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title">Gestion des Collèges</h2>
        {hasRole('administrateur', 'administration') && (
          <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditing(null); setForm({ nom: '', site_web: '' }); }}>
            <FiPlus /> Nouveau collège
          </button>
        )}
      </div>

      {showForm && (
        <form className="form-card" onSubmit={handleSubmit}>
          <h3>{editing ? 'Modifier' : 'Nouveau'} Collège</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Nom *</label>
              <input value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Site Web</label>
              <input value={form.site_web} onChange={e => setForm({ ...form, site_web: e.target.value })} placeholder="https://..." />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">{editing ? 'Modifier' : 'Créer'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setEditing(null); }}>Annuler</button>
          </div>
        </form>
      )}

      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nom</th>
              <th>Site Web</th>
              <th>Départements</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {colleges.map(c => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td><strong>{c.nom}</strong></td>
                <td>{c.site_web ? <a href={c.site_web} target="_blank" rel="noreferrer"><FiGlobe /> {c.site_web}</a> : '-'}</td>
                <td>{c.nb_departements}</td>
                <td className="actions">
                  {hasRole('administrateur', 'administration') && (
                    <button className="btn-icon" onClick={() => handleEdit(c)} title="Modifier"><FiEdit2 /></button>
                  )}
                  {hasRole('administrateur') && (
                    <button className="btn-icon danger" onClick={() => handleDelete(c.id)} title="Supprimer"><FiTrash2 /></button>
                  )}
                </td>
              </tr>
            ))}
            {colleges.length === 0 && <tr><td colSpan="5" className="empty">Aucun collège</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
