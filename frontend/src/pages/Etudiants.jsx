import { useState, useEffect } from 'react';
import { getEtudiants, createEtudiant, updateEtudiant, deleteEtudiant, getColleges, getFicheEtudiant, getNotesEtudiant, getMatieres, inscrireEtudiant } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiPrinter, FiX, FiEye, FiBookOpen } from 'react-icons/fi';

export default function Etudiants() {
  const [etudiants, setEtudiants] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [matieres, setMatieres] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [fiche, setFiche] = useState(null);
  const [notesData, setNotesData] = useState(null);
  const [showInscrire, setShowInscrire] = useState(null);
  const [inscrMatiere, setInscrMatiere] = useState('');
  const [credentials, setCredentials] = useState(null);
  const [form, setForm] = useState({ nom: '', prenom: '', telephone: '', email: '', annee_entree: new Date().getFullYear(), college_id: '' });
  const { hasRole } = useAuth();

  const load = async () => {
    try {
      const [e, c, m] = await Promise.all([getEtudiants(), getColleges(), getMatieres()]);
      setEtudiants(e.data);
      setColleges(c.data);
      setMatieres(m.data);
    } catch (err) {
      toast.error('Erreur de chargement');
    }
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => ({ nom: '', prenom: '', telephone: '', email: '', annee_entree: new Date().getFullYear(), college_id: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = { ...form, annee_entree: Number(form.annee_entree), college_id: form.college_id ? Number(form.college_id) : null };
      if (editing) {
        await updateEtudiant(editing.id, data);
        toast.success('Étudiant modifié');
      } else {
        const res = await createEtudiant(data);
        toast.success('Étudiant créé');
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

  const handleEdit = (etu) => {
    setForm({
      nom: etu.nom, prenom: etu.prenom, telephone: etu.telephone || '',
      email: etu.email || '', annee_entree: etu.annee_entree,
      college_id: etu.college_id?.toString() || ''
    });
    setEditing(etu);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Supprimer cet étudiant ?')) return;
    try {
      await deleteEtudiant(id);
      toast.success('Étudiant supprimé');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  const handleFiche = async (id) => {
    try {
      const res = await getFicheEtudiant(id);
      setFiche(res.data);
    } catch (err) {
      toast.error('Erreur');
    }
  };

  const handleNotes = async (id) => {
    try {
      const res = await getNotesEtudiant(id);
      const etu = etudiants.find(e => e.id === id);
      setNotesData({ ...res.data, etudiant: etu });
    } catch (err) {
      toast.error('Erreur');
    }
  };

  const handleInscrire = async (e) => {
    e.preventDefault();
    try {
      await inscrireEtudiant(showInscrire, { matiere_id: Number(inscrMatiere) });
      toast.success('Inscription réussie');
      setShowInscrire(null);
      setInscrMatiere('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur');
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title">Gestion des Étudiants</h2>
        {hasRole('administrateur', 'administration') && (
          <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditing(null); setForm(resetForm()); }}>
            <FiPlus /> Nouvel étudiant
          </button>
        )}
      </div>

      {/* Fiche Signalétique Modal */}
      {fiche && (
        <div className="modal-overlay" onClick={() => setFiche(null)}>
          <div className="modal fiche-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Fiche Signalétique - Étudiant</h3>
              <button className="btn-icon" onClick={() => setFiche(null)}><FiX /></button>
            </div>
            <div className="fiche-content">
              <p><strong>Prénom :</strong> {fiche.prenom}</p>
              <p><strong>Nom :</strong> {fiche.nom}</p>
              <p><strong>Téléphone :</strong> {fiche.telephone || 'Non renseigné'}</p>
              <p><strong>Email :</strong> {fiche.email || 'Non renseigné'}</p>
              <p><strong>Collège :</strong> {fiche.college_nom || '-'}</p>
              <p><strong>Année d'entrée :</strong> {fiche.annee_entree}</p>
            </div>
            <button className="btn btn-primary" onClick={() => window.print()}>
              <FiPrinter /> Imprimer
            </button>
          </div>
        </div>
      )}

      {/* Notes Modal */}
      {notesData && (
        <div className="modal-overlay" onClick={() => setNotesData(null)}>
          <div className="modal notes-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Notes - {notesData.etudiant?.prenom} {notesData.etudiant?.nom}</h3>
              <button className="btn-icon" onClick={() => setNotesData(null)}><FiX /></button>
            </div>
            <div className="notes-content">
              <p className="moyenne-generale">
                Moyenne Générale : <strong>{notesData.moyenne_generale !== null ? `${notesData.moyenne_generale}/20` : 'Aucune note'}</strong>
              </p>
              {notesData.notes.length > 0 && (
                <table className="table">
                  <thead><tr><th>Matière</th><th>Note /20</th></tr></thead>
                  <tbody>
                    {notesData.notes.map(n => (
                      <tr key={n.id}><td>{n.matiere_nom}</td><td className={n.note < 10 ? 'note-faible' : 'note-ok'}>{n.note}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
              {notesData.matieres_non_notees.length > 0 && (
                <div className="non-notees">
                  <h4>Matières non notées :</h4>
                  <ul>{notesData.matieres_non_notees.map(m => <li key={m.id}>{m.nom}</li>)}</ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Inscription Modal */}
      {showInscrire && (
        <div className="modal-overlay" onClick={() => setShowInscrire(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Inscrire à une matière</h3>
              <button className="btn-icon" onClick={() => setShowInscrire(null)}><FiX /></button>
            </div>
            <form onSubmit={handleInscrire}>
              <div className="form-group">
                <label>Matière</label>
                <select value={inscrMatiere} onChange={e => setInscrMatiere(e.target.value)} required>
                  <option value="">-- Sélectionner --</option>
                  {matieres.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">Inscrire</button>
              </div>
            </form>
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
              <p>Les identifiants de connexion de l'étudiant :</p>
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
          <h3>{editing ? 'Modifier' : 'Nouvel'} Étudiant</h3>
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
              <label>Année d'entrée *</label>
              <input type="number" value={form.annee_entree} onChange={e => setForm({ ...form, annee_entree: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Collège</label>
              <select value={form.college_id} onChange={e => setForm({ ...form, college_id: e.target.value })}>
                <option value="">-- Sélectionner --</option>
                {colleges.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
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
              <th>Collège</th>
              <th>Année</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {etudiants.map(e => (
              <tr key={e.id}>
                <td>{e.id}</td>
                <td><strong>{e.nom}</strong></td>
                <td>{e.prenom}</td>
                <td>{e.email || '-'}</td>
                <td>{e.college_nom || '-'}</td>
                <td>{e.annee_entree}</td>
                <td className="actions">
                  <button className="btn-icon info" onClick={() => handleFiche(e.id)} title="Fiche"><FiPrinter /></button>
                  <button className="btn-icon success" onClick={() => handleNotes(e.id)} title="Notes"><FiEye /></button>
                  {hasRole('administrateur', 'administration') && (
                    <>
                      <button className="btn-icon" onClick={() => setShowInscrire(e.id)} title="Inscrire"><FiBookOpen /></button>
                      <button className="btn-icon" onClick={() => handleEdit(e)} title="Modifier"><FiEdit2 /></button>
                    </>
                  )}
                  {hasRole('administrateur') && (
                    <button className="btn-icon danger" onClick={() => handleDelete(e.id)} title="Supprimer"><FiTrash2 /></button>
                  )}
                </td>
              </tr>
            ))}
            {etudiants.length === 0 && <tr><td colSpan="7" className="empty">Aucun étudiant</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
