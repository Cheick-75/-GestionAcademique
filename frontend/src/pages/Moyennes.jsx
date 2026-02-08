import { useState, useEffect } from 'react';
import { getMoyennesMatieres, getMoyennesDepartements, getMoyennesEtudiants } from '../services/api';
import { toast } from 'react-toastify';

export default function Moyennes() {
  const [tab, setTab] = useState('matieres');
  const [moyMatieres, setMoyMatieres] = useState([]);
  const [moyDepartements, setMoyDepartements] = useState([]);
  const [moyEtudiants, setMoyEtudiants] = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        const [m, d, e] = await Promise.all([
          getMoyennesMatieres(), getMoyennesDepartements(), getMoyennesEtudiants()
        ]);
        setMoyMatieres(m.data);
        setMoyDepartements(d.data);
        setMoyEtudiants(e.data);
      } catch (err) {
        toast.error('Erreur de chargement des moyennes');
      }
    };
    load();
  }, []);

  return (
    <div className="page">
      <h2 className="page-title">Calculs Automatiques - Moyennes</h2>

      <div className="tabs">
        <button className={`tab ${tab === 'matieres' ? 'active' : ''}`} onClick={() => setTab('matieres')}>Par Matière</button>
        <button className={`tab ${tab === 'departements' ? 'active' : ''}`} onClick={() => setTab('departements')}>Par Département</button>
        <button className={`tab ${tab === 'etudiants' ? 'active' : ''}`} onClick={() => setTab('etudiants')}>Par Étudiant</button>
      </div>

      {tab === 'matieres' && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Matière</th><th>Moyenne</th><th>Note Min</th><th>Note Max</th><th>Nb Notes</th></tr>
            </thead>
            <tbody>
              {moyMatieres.map(m => (
                <tr key={m.id}>
                  <td><strong>{m.matiere}</strong></td>
                  <td className={m.moyenne && m.moyenne < 10 ? 'note-faible' : 'note-ok'}>
                    <strong>{m.moyenne !== null ? `${m.moyenne}/20` : '-'}</strong>
                  </td>
                  <td>{m.note_min ?? '-'}</td>
                  <td>{m.note_max ?? '-'}</td>
                  <td>{m.nb_notes}</td>
                </tr>
              ))}
              {moyMatieres.length === 0 && <tr><td colSpan="5" className="empty">Aucune donnée</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'departements' && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Département</th><th>Moyenne</th><th>Étudiants notés</th><th>Nb Notes</th></tr>
            </thead>
            <tbody>
              {moyDepartements.map(d => (
                <tr key={d.id}>
                  <td><strong>{d.departement}</strong></td>
                  <td className={d.moyenne && d.moyenne < 10 ? 'note-faible' : 'note-ok'}>
                    <strong>{d.moyenne !== null ? `${d.moyenne}/20` : '-'}</strong>
                  </td>
                  <td>{d.nb_etudiants}</td>
                  <td>{d.nb_notes}</td>
                </tr>
              ))}
              {moyDepartements.length === 0 && <tr><td colSpan="4" className="empty">Aucune donnée</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'etudiants' && (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Rang</th><th>Étudiant</th><th>Moyenne Générale</th><th>Nb Notes</th></tr>
            </thead>
            <tbody>
              {moyEtudiants.map((e, i) => (
                <tr key={e.id}>
                  <td>{e.moyenne_generale !== null ? i + 1 : '-'}</td>
                  <td><strong>{e.prenom} {e.nom}</strong></td>
                  <td className={e.moyenne_generale && e.moyenne_generale < 10 ? 'note-faible' : 'note-ok'}>
                    <strong>{e.moyenne_generale !== null ? `${e.moyenne_generale}/20` : 'Aucune note'}</strong>
                  </td>
                  <td>{e.nb_notes}</td>
                </tr>
              ))}
              {moyEtudiants.length === 0 && <tr><td colSpan="4" className="empty">Aucune donnée</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
