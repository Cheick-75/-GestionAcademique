import { useState, useEffect } from 'react';
import { getMatieres, createMatiere, updateMatiere, deleteMatiere, getSalles, createSalle, updateSalle, deleteSalle } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';

export default function Matieres() {
  const [matieres, setMatieres] = useState([]);
  const [salles, setSalles] = useState([]);
  const [tab, setTab] = useState('matieres');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formMat, setFormMat] = useState({ nom: '', salle_id: '' });
  const [formSalle, setFormSalle] = useState({ nom: '', nombre_places: 30 });
  const { hasRole } = useAuth();

  const load = async () => {
    try {
      const [m, s] = await Promise.all([getMatieres(), getSalles()]);
      setMatieres(m.data);
      setSalles(s.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmitMatiere = async (e) => {
    e.preventDefault();
    try {
      const data = { nom: formMat.nom, salle_id: formMat.salle_id ? Number(formMat.salle_id) : null };
      if (editing) {
        await updateMatiere(editing.id, data);
        toast.success('Matière modifiée');
      } else {
        await createMatiere(data);
        toast.success('Matière créée');
      }
      setFormMat({ nom: '', salle_id: '' });
      setEditing(null);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleSubmitSalle = async (e) => {
    e.preventDefault();
    try {
      const data = { nom: formSalle.nom, nombre_places: Number(formSalle.nombre_places) };
      if (editing) {
        await updateSalle(editing.id, data);
        toast.success('Salle modifiée');
      } else {
        await createSalle(data);
        toast.success('Salle créée');
      }
      setFormSalle({ nom: '', nombre_places: 30 });
      setEditing(null);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleEditMatiere = (m) => {
    setFormMat({ nom: m.nom, salle_id: m.salle_id?.toString() || '' });
    setEditing(m);
    setShowForm(true);
    setTab('matieres');
  };

  const handleEditSalle = (s) => {
    setFormSalle({ nom: s.nom, nombre_places: s.nombre_places });
    setEditing(s);
    setShowForm(true);
    setTab('salles');
  };

  const handleDeleteMatiere = async (id) => {
    if (!confirm('Supprimer cette matière ?')) return;
    try { await deleteMatiere(id); toast.success('Matière supprimée'); load(); }
    catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  const handleDeleteSalle = async (id) => {
    if (!confirm('Supprimer cette salle ?')) return;
    try { await deleteSalle(id); toast.success('Salle supprimée'); load(); }
    catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title">Gestion des Matières & Salles</h2>
        {hasRole('administrateur', 'administration') && (
          <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditing(null); setFormMat({ nom: '', salle_id: '' }); setFormSalle({ nom: '', nombre_places: 30 }); }}>
            <FiPlus /> Ajouter
          </button>
        )}
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'matieres' ? 'active' : ''}`} onClick={() => setTab('matieres')}>Matières</button>
        <button className={`tab ${tab === 'salles' ? 'active' : ''}`} onClick={() => setTab('salles')}>Salles</button>
      </div>

      {showForm && tab === 'matieres' && (
        <form className="form-card" onSubmit={handleSubmitMatiere}>
          <h3>{editing ? 'Modifier' : 'Nouvelle'} Matière</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Nom *</label>
              <input value={formMat.nom} onChange={e => setFormMat({ ...formMat, nom: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Salle de cours</label>
              <select value={formMat.salle_id} onChange={e => setFormMat({ ...formMat, salle_id: e.target.value })}>
                <option value="">-- Aucune --</option>
                {salles.map(s => <option key={s.id} value={s.id}>{s.nom} ({s.nombre_places} places)</option>)}
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">{editing ? 'Modifier' : 'Créer'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setEditing(null); }}>Annuler</button>
          </div>
        </form>
      )}

      {showForm && tab === 'salles' && (
        <form className="form-card" onSubmit={handleSubmitSalle}>
          <h3>{editing ? 'Modifier' : 'Nouvelle'} Salle</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Nom *</label>
              <input value={formSalle.nom} onChange={e => setFormSalle({ ...formSalle, nom: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Nombre de places</label>
              <input type="number" min="1" value={formSalle.nombre_places} onChange={e => setFormSalle({ ...formSalle, nombre_places: e.target.value })} />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary">{editing ? 'Modifier' : 'Créer'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setShowForm(false); setEditing(null); }}>Annuler</button>
          </div>
        </form>
      )}

      {tab === 'matieres' && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>ID</th><th>Nom</th><th>Salle</th><th>Places</th><th>Enseignants</th><th>Inscrits</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {matieres.map(m => (
                <tr key={m.id}>
                  <td>{m.id}</td>
                  <td><strong>{m.nom}</strong></td>
                  <td>{m.salle_nom || '-'}</td>
                  <td>{m.nombre_places || '-'}</td>
                  <td>{m.nb_enseignants}</td>
                  <td>{m.nb_inscrits}</td>
                  <td className="actions">
                    {hasRole('administrateur', 'administration') && <button className="btn-icon" onClick={() => handleEditMatiere(m)}><FiEdit2 /></button>}
                    {hasRole('administrateur') && <button className="btn-icon danger" onClick={() => handleDeleteMatiere(m.id)}><FiTrash2 /></button>}
                  </td>
                </tr>
              ))}
              {matieres.length === 0 && <tr><td colSpan="7" className="empty">Aucune matière</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'salles' && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>ID</th><th>Nom</th><th>Nombre de places</th><th>Matières</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {salles.map(s => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td><strong>{s.nom}</strong></td>
                  <td>{s.nombre_places}</td>
                  <td>{s.nb_matieres}</td>
                  <td className="actions">
                    {hasRole('administrateur', 'administration') && <button className="btn-icon" onClick={() => handleEditSalle(s)}><FiEdit2 /></button>}
                    {hasRole('administrateur') && <button className="btn-icon danger" onClick={() => handleDeleteSalle(s.id)}><FiTrash2 /></button>}
                  </td>
                </tr>
              ))}
              {salles.length === 0 && <tr><td colSpan="5" className="empty">Aucune salle</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
