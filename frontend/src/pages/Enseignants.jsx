import { useState, useEffect } from 'react';
import { getEnseignants, createEnseignant, updateEnseignant, deleteEnseignant, getDepartements, getMatieres, getFicheEnseignant } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiPrinter, FiX } from 'react-icons/fi';

export default function Enseignants() {
  const [enseignants, setEnseignants] = useState([]);
  const [departements, setDepartements] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [fiche, setFiche] = useState(null);
  const [credentials, setCredentials] = useState(null);
  const [form, setForm] = useState({
    nom: '', prenom: '', telephone: '', email: '', date_prise_fonction: '', indice: '', departement_id: '', matiere_id: ''
  });
  const { hasRole } = useAuth();

  const load = async () => {
    try {
      const [e, d, m] = await Promise.all([getEnseignants(), getDepartements(), getMatieres()]);
      setEnseignants(e.data);
      setDepartements(d.data);
      setMatieres(m.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    }
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => ({
    nom: '', prenom: '', telephone: '', email: '', date_prise_fonction: '', indice: '', departement_id: '', matiere_id: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...form,
        departement_id: form.departement_id ? Number(form.departement_id) : null,
        matiere_id: form.matiere_id ? Number(form.matiere_id) : null
      };
      if (editing) {
        await updateEnseignant(editing.id, data);
        toast.success('Enseignant modifié');
      } else {
        const res = await createEnseignant(data);
        toast.success('Enseignant créé');
        if (res.data.credentials) {
          setCredentials(res.data.credentials);
        }
      }
      setForm(resetForm());
      setEditing(null);
      setShowForm(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleEdit = (ens) => {
    setForm({
      nom: ens.nom, prenom: ens.prenom, telephone: ens.telephone || '',
      email: ens.email || '', date_prise_fonction: ens.date_prise_fonction?.split('T')[0] || '',
      indice: ens.indice || '', departement_id: ens.departement_id?.toString() || '',
      matiere_id: ens.matiere_id?.toString() || ''
    });
    setEditing(ens);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Supprimer cet enseignant ?')) return;
    try {
      await deleteEnseignant(id);
      toast.success('Enseignant supprimé');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleFiche = async (id) => {
    try {
      const res = await getFicheEnseignant(id);
      setFiche(res.data);
    } catch (err) {
      toast.error('Erreur');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title">Gestion des Enseignants</h2>
        {hasRole('administrateur', 'administration') && (
          <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditing(null); setForm(resetForm()); }}>
            <FiPlus /> Nouvel enseignant
          </button>
        )}
      </div>

      {fiche && (
        <div className="modal-overlay" onClick={() => setFiche(null)}>
          <div className="modal fiche-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Fiche Signalétique - Enseignant</h3>
              <button className="btn-icon" onClick={() => setFiche(null)}><FiX /></button>
            </div>
            <div className="fiche-content">
              <p><strong>Prénom :</strong> {fiche.prenom}</p>
              <p><strong>Nom :</strong> {fiche.nom}</p>
              <p><strong>Téléphone :</strong> {fiche.telephone || 'Non renseigné'}</p>
              <p><strong>Email :</strong> {fiche.email || 'Non renseigné'}</p>
              <p><strong>Département :</strong> {fiche.departement_nom || '-'}</p>
              <p><strong>Matière :</strong> {fiche.matiere_nom || '-'}</p>
            </div>
            <button className="btn btn-primary" onClick={() => window.print()}>
              <FiPrinter /> Imprimer
            </button>
          </div>
        </div>
      )}

      {credentials && (
        <div className="modal-overlay" onClick={() => setCredentials(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Compte créé avec succès</h3>
              <button className="btn-icon" onClick={() => setCredentials(null)}><FiX /></button>
            </div>
            <div className="fiche-content">
              <p>Les identifiants de connexion de l'enseignant :</p>
              <p><strong>Nom d'utilisateur :</strong> {credentials.username}</p>
              <p><strong>Mot de passe :</strong> {credentials.password}</p>
              <p style={{ marginTop: '1rem', color: '#e67e22', fontSize: '0.9rem' }}>
                Veuillez noter ces identifiants. Le mot de passe ne sera plus visible après la fermeture de cette fenêtre.
              </p>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={() => setCredentials(null)}>Fermer</button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <form className="form-card" onSubmit={handleSubmit}>
          <h3>{editing ? 'Modifier' : 'Nouvel'} Enseignant</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Nom *</label>
              <input value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Prénom *</label>
              <input value={form.prenom} onChange={e => setForm({ ...form, prenom: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Téléphone</label>
              <input value={form.telephone} onChange={e => setForm({ ...form, telephone: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Date de prise de fonction</label>
              <input type="date" value={form.date_prise_fonction} onChange={e => setForm({ ...form, date_prise_fonction: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Indice</label>
              <input value={form.indice} onChange={e => setForm({ ...form, indice: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Département</label>
              <select value={form.departement_id} onChange={e => setForm({ ...form, departement_id: e.target.value })}>
                <option value="">-- Sélectionner --</option>
                {departements.map(d => <option key={d.id} value={d.id}>{d.nom}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Matière enseignée</label>
              <select value={form.matiere_id} onChange={e => setForm({ ...form, matiere_id: e.target.value })}>
                <option value="">-- Sélectionner --</option>
                {matieres.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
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
              <th>Prénom</th>
              <th>Email</th>
              <th>Département</th>
              <th>Matière</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {enseignants.map(e => (
              <tr key={e.id}>
                <td>{e.id}</td>
                <td><strong>{e.nom}</strong></td>
                <td>{e.prenom}</td>
                <td>{e.email || '-'}</td>
                <td>{e.departement_nom || '-'}</td>
                <td>{e.matiere_nom || '-'}</td>
                <td className="actions">
                  <button className="btn-icon info" onClick={() => handleFiche(e.id)} title="Fiche signalétique"><FiPrinter /></button>
                  {hasRole('administrateur', 'administration') && (
                    <button className="btn-icon" onClick={() => handleEdit(e)} title="Modifier"><FiEdit2 /></button>
                  )}
                  {hasRole('administrateur') && (
                    <button className="btn-icon danger" onClick={() => handleDelete(e.id)} title="Supprimer"><FiTrash2 /></button>
                  )}
                </td>
              </tr>
            ))}
            {enseignants.length === 0 && <tr><td colSpan="7" className="empty">Aucun enseignant</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
