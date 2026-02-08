import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiLogOut, FiMenu, FiX } from 'react-icons/fi';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout, hasRole } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (path) => location.pathname.startsWith(path) ? 'nav-link active' : 'nav-link';

  const links = [
    { path: '/dashboard', label: 'Tableau de bord', roles: null },
    { path: '/colleges', label: 'Collèges', roles: ['administrateur', 'administration', 'etudiant'] },
    { path: '/departements', label: 'Départements', roles: ['administrateur', 'administration', 'enseignant'] },
    { path: '/enseignants', label: 'Enseignants', roles: ['administrateur', 'administration', 'enseignant'] },
    { path: '/etudiants', label: 'Étudiants', roles: ['administrateur', 'administration', 'enseignant', 'etudiant'] },
    { path: '/matieres', label: 'Matières & Salles', roles: ['administrateur', 'administration', 'etudiant', 'enseignant'] },
    { path: '/notes', label: 'Notes', roles: ['administrateur', 'administration', 'enseignant', 'etudiant'] },
    { path: '/moyennes', label: 'Moyennes', roles: null },
  ];

  const visibleLinks = links.filter(l => !l.roles || hasRole(...l.roles));

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/dashboard" className="navbar-logo">Gestion Académique</Link>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
        </button>
      </div>
      <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
        {visibleLinks.map(l => (
          <Link key={l.path} to={l.path} className={isActive(l.path)} onClick={() => setMenuOpen(false)}>
            {l.label}
          </Link>
        ))}
      </div>
      <div className="navbar-user">
        <span className="user-info">{user?.username} ({user?.role})</span>
        <button className="btn-logout" onClick={logout} title="Déconnexion">
          <FiLogOut size={18} /> Déconnexion
        </button>
      </div>
    </nav>
  );
}
