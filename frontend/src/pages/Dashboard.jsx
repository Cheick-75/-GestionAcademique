import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getColleges, getDepartements, getEnseignants, getEtudiants, getMatieres } from '../services/api';
import { FiHome, FiBook, FiUsers, FiLayers, FiGrid } from 'react-icons/fi';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    colleges: 0, departements: 0, enseignants: 0, etudiants: 0, matieres: 0
  });

  useEffect(() => {
    const load = async () => {
      try {
        const [c, d, en, et, m] = await Promise.all([
          getColleges(), getDepartements(), getEnseignants(), getEtudiants(), getMatieres()
        ]);
        setStats({
          colleges: c.data.length,
          departements: d.data.length,
          enseignants: en.data.length,
          etudiants: et.data.length,
          matieres: m.data.length
        });
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, []);

  const cards = [
    { icon: <FiHome />, label: 'Collèges', count: stats.colleges, path: '/colleges', color: '#3498db' },
    { icon: <FiLayers />, label: 'Départements', count: stats.departements, path: '/departements', color: '#2ecc71' },
    { icon: <FiUsers />, label: 'Enseignants', count: stats.enseignants, path: '/enseignants', color: '#e67e22' },
    { icon: <FiUsers />, label: 'Étudiants', count: stats.etudiants, path: '/etudiants', color: '#9b59b6' },
    { icon: <FiBook />, label: 'Matières', count: stats.matieres, path: '/matieres', color: '#e74c3c' },
    { icon: <FiGrid />, label: 'Moyennes', count: '---', path: '/moyennes', color: '#1abc9c' },
  ];

  return (
    <div className="page">
      <h2 className="page-title">Tableau de bord</h2>
      <p className="welcome">Bienvenue, <strong>{user?.username}</strong> ! Rôle : <span className="badge">{user?.role}</span></p>
      <div className="stats-grid">
        {cards.map(c => (
          <Link to={c.path} key={c.label} className="stat-card" style={{ borderTopColor: c.color }}>
            <div className="stat-icon" style={{ color: c.color }}>{c.icon}</div>
            <div className="stat-count">{c.count}</div>
            <div className="stat-label">{c.label}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
