import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Intercepteur pour ajouter le token JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercepteur pour gérer les erreurs d'authentification
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = (data) => api.post('/auth/login', data);
export const register = (data) => api.post('/auth/register', data);
export const getMe = () => api.get('/auth/me');

// Collèges
export const getColleges = () => api.get('/colleges');
export const getCollege = (id) => api.get(`/colleges/${id}`);
export const createCollege = (data) => api.post('/colleges', data);
export const updateCollege = (id, data) => api.put(`/colleges/${id}`, data);
export const deleteCollege = (id) => api.delete(`/colleges/${id}`);

// Départements
export const getDepartements = () => api.get('/departements');
export const getDepartement = (id) => api.get(`/departements/${id}`);
export const createDepartement = (data) => api.post('/departements', data);
export const updateDepartement = (id, data) => api.put(`/departements/${id}`, data);
export const deleteDepartement = (id) => api.delete(`/departements/${id}`);
export const getMoyenneDepartement = (id) => api.get(`/departements/${id}/moyenne`);

// Enseignants
export const getEnseignants = () => api.get('/enseignants');
export const getEnseignant = (id) => api.get(`/enseignants/${id}`);
export const getEnseignantMe = () => api.get('/enseignants/me');
export const getFicheEnseignant = (id) => api.get(`/enseignants/${id}/fiche`);
export const createEnseignant = (data) => api.post('/enseignants', data);
export const updateEnseignant = (id, data) => api.put(`/enseignants/${id}`, data);
export const deleteEnseignant = (id) => api.delete(`/enseignants/${id}`);

// Étudiants
export const getEtudiants = () => api.get('/etudiants');
export const getEtudiant = (id) => api.get(`/etudiants/${id}`);
export const getFicheEtudiant = (id) => api.get(`/etudiants/${id}/fiche`);
export const getNotesEtudiant = (id) => api.get(`/etudiants/${id}/notes`);
export const getInscriptions = (id) => api.get(`/etudiants/${id}/inscriptions`);
export const inscrireEtudiant = (id, data) => api.post(`/etudiants/${id}/inscriptions`, data);
export const createEtudiant = (data) => api.post('/etudiants', data);
export const updateEtudiant = (id, data) => api.put(`/etudiants/${id}`, data);
export const deleteEtudiant = (id) => api.delete(`/etudiants/${id}`);

// Matières
export const getMatieres = () => api.get('/matieres');
export const getMatiere = (id) => api.get(`/matieres/${id}`);
export const getMoyenneMatiere = (id) => api.get(`/matieres/${id}/moyenne`);
export const createMatiere = (data) => api.post('/matieres', data);
export const updateMatiere = (id, data) => api.put(`/matieres/${id}`, data);
export const deleteMatiere = (id) => api.delete(`/matieres/${id}`);

// Salles
export const getSalles = () => api.get('/salles');
export const getSalle = (id) => api.get(`/salles/${id}`);
export const createSalle = (data) => api.post('/salles', data);
export const updateSalle = (id, data) => api.put(`/salles/${id}`, data);
export const deleteSalle = (id) => api.delete(`/salles/${id}`);

// Notes
export const getNotes = () => api.get('/notes');
export const createNote = (data) => api.post('/notes', data);
export const updateNote = (id, data) => api.put(`/notes/${id}`, data);
export const deleteNote = (id) => api.delete(`/notes/${id}`);
export const getMoyennesMatieres = () => api.get('/notes/moyennes/matieres');
export const getMoyennesDepartements = () => api.get('/notes/moyennes/departements');
export const getMoyennesEtudiants = () => api.get('/notes/moyennes/etudiants');

export default api;
