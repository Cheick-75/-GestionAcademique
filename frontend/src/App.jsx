import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Colleges from './pages/Colleges';
import Departements from './pages/Departements';
import Enseignants from './pages/Enseignants';
import Etudiants from './pages/Etudiants';
import Matieres from './pages/Matieres';
import Notes from './pages/Notes';
import Moyennes from './pages/Moyennes';
import './App.css';

function AppLayout() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    );
  }

  return (
    <div className="app-layout">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/colleges" element={<ProtectedRoute roles={['administrateur', 'administration', 'etudiant']}><Colleges /></ProtectedRoute>} />
          <Route path="/departements" element={<ProtectedRoute roles={['administrateur', 'administration', 'enseignant']}><Departements /></ProtectedRoute>} />
          <Route path="/enseignants" element={<ProtectedRoute roles={['administrateur', 'administration', 'enseignant']}><Enseignants /></ProtectedRoute>} />
          <Route path="/etudiants" element={<ProtectedRoute roles={['administrateur', 'administration', 'enseignant', 'etudiant']}><Etudiants /></ProtectedRoute>} />
          <Route path="/matieres" element={<ProtectedRoute roles={['administrateur', 'administration', 'etudiant', 'enseignant']}><Matieres /></ProtectedRoute>} />
          <Route path="/notes" element={<ProtectedRoute roles={['administrateur', 'administration', 'enseignant', 'etudiant']}><Notes /></ProtectedRoute>} />
          <Route path="/moyennes" element={<ProtectedRoute><Moyennes /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppLayout />
        <ToastContainer position="top-right" autoClose={3000} />
      </AuthProvider>
    </Router>
  );
}

export default App;
