import { useState, useEffect } from 'react';
import { getDepartements, createDepartement, updateDepartement, deleteDepartement, getColleges, getEnseignants } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';

export default function Departements() {
  const [departements, setDepartements] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [enseignants, setEnseignants] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nom: '', college_id: '', responsable_id: '' });
  const { hasRole } = useAuth();

  const load = async () => {
    try {
      const [d, c, e] = await Promise.all([getDepartements(), getColleges(), getEnseignants()]);
      setDepartements(d.data);
      setColleges(c.data);
      setEnseignants(e.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = { ...form, college_id: Number(form.college_id), responsable_id: form.responsable_id ? Number(form.responsable_id) : null };
      if (editing) {
        await updateDepartement(editing.id, data);
        toast.success('Département modifié');
      } else {
        await createDepartement(data);
        toast.success('Département créé');
      }
      setForm({ nom: '', college_id: '', responsable_id: '' });
      setEditing(null);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleEdit = (dept) => {
    setForm({ nom: dept.nom, college_id: dept.college_id?.toString() || '', responsable_id: dept.responsable_id?.toString() || '' });
    setEditing(dept);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Supprimer ce département ?')) return;
    try {
      await deleteDepartement(id);
      toast.success('Département supprimé');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title">Gestion des Départements</h2>
        {hasRole('administrateur', 'administration') && (
          <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditing(null); setForm({ nom: '', college_id: '', responsable_id: '' }); }}>
            <FiPlus /> Nouveau département
          </button>
        )}
      </div>

      {showForm && (
        <form className="form-card" onSubmit={handleSubmit}>
          <h3>{editing ? 'Modifier' : 'Nouveau'} Département</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Nom *</label>
              <input value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Collège *</label>
              <select value={form.college_id} onChange={e => setForm({ ...form, college_id: e.target.value })} required>
                <option value="">-- Sélectionner --</option>
                {colleges.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Responsable</label>
              <select value={form.responsable_id} onChange={e => setForm({ ...form, responsable_id: e.target.value })}>
                <option value="">-- Aucun --</option>
                {enseignants.map(e => <option key={e.id} value={e.id}>{e.prenom} {e.nom}</option>)}
              </select>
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
              <th>Collège</th>
              <th>Responsable</th>
              <th>Enseignants</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {departements.map(d => (
              <tr key={d.id}>
                <td>{d.id}</td>
                <td><strong>{d.nom}</strong></td>
                <td>{d.college_nom}</td>
                <td>{d.responsable_prenom ? `${d.responsable_prenom} ${d.responsable_nom}` : '-'}</td>
                <td>{d.nb_enseignants}</td>
                <td className="actions">
                  {hasRole('administrateur', 'administration') && (
                    <button className="btn-icon" onClick={() => handleEdit(d)} title="Modifier"><FiEdit2 /></button>
                  )}
                  {hasRole('administrateur') && (
                    <button className="btn-icon danger" onClick={() => handleDelete(d.id)} title="Supprimer"><FiTrash2 /></button>
                  )}
                </td>
              </tr>
            ))}
            {departements.length === 0 && <tr><td colSpan="6" className="empty">Aucun département</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
