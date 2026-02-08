-- Colleges
INSERT INTO colleges (nom, site_web) VALUES
('Universite Felix Houphouet-Boigny', 'www.univ-fhb.edu.ci'),
('Institut National Polytechnique FHB', 'www.inphb.ci')
ON CONFLICT DO NOTHING;

-- Salles
INSERT INTO salles (nom, nombre_places) VALUES
('Amphi Kodjo', 150),
('Salle Bingerville A1', 40),
('Labo Info Cocody', 30)
ON CONFLICT DO NOTHING;

-- Matieres
INSERT INTO matieres (nom, salle_id) VALUES
('Algorithmique et Programmation', 3),
('Reseaux Informatiques', 2),
('Base de Donnees', 3),
('Mathematiques Appliquees', 1),
('Systemes d''Exploitation', 2)
ON CONFLICT DO NOTHING;

-- Departements
INSERT INTO departements (nom, college_id) VALUES
('Departement Informatique', 1),
('Departement Mathematiques', 1),
('Departement Genie Logiciel', 2)
ON CONFLICT DO NOTHING;

-- Enseignants
INSERT INTO enseignants (nom, prenom, telephone, email, date_prise_fonction, indice, departement_id, matiere_id) VALUES
('KOUASSI', 'Aya Emmanuelle', '+225 07 08 09 10 11', 'aya.kouassi@univ-fhb.ci', '2018-10-01', 'A3', 1, 1),
('KONE', 'Moussa', '+225 05 12 34 56 78', 'moussa.kone@univ-fhb.ci', '2015-03-15', 'A5', 1, 2),
('BAMBA', 'Seydou', '+225 01 23 45 67 89', 'seydou.bamba@inphb.ci', '2020-09-01', 'A2', 3, 3),
('TRA BI', 'Irie Sylvain', '+225 07 65 43 21 00', 'sylvain.trabi@univ-fhb.ci', '2012-01-10', 'A6', 2, 4),
('DIALLO', 'Fatoumata', '+225 05 98 76 54 32', 'fatoumata.diallo@inphb.ci', '2019-11-20', 'A3', 3, 5)
ON CONFLICT DO NOTHING;

-- Etudiants
INSERT INTO etudiants (nom, prenom, telephone, email, annee_entree, college_id) VALUES
('OUATTARA', 'Ismael', '+225 07 11 22 33 44', 'ismael.ouattara@etud.ci', 2023, 1),
('YAO', 'Akissi Marie-Claire', '+225 05 55 66 77 88', 'marie.yao@etud.ci', 2023, 1),
('TOURE', 'Abdoulaye', '+225 01 99 88 77 66', 'abdoulaye.toure@etud.ci', 2024, 2),
('GNAMBA', 'Adjoua Christelle', '+225 07 44 33 22 11', 'christelle.gnamba@etud.ci', 2024, 1),
('KONAN', 'Yves Brou', '+225 05 10 20 30 40', 'yves.konan@etud.ci', 2023, 2)
ON CONFLICT DO NOTHING;

-- Inscriptions
INSERT INTO inscriptions (etudiant_id, matiere_id) VALUES
(1, 1), (1, 2), (1, 4),
(2, 1), (2, 3),
(3, 2), (3, 5),
(4, 3), (4, 4),
(5, 1), (5, 5)
ON CONFLICT DO NOTHING;

-- Notes
INSERT INTO notes (etudiant_id, matiere_id, note) VALUES
(1, 1, 15.50), (1, 2, 12.00), (1, 4, 14.00),
(2, 1, 17.00), (2, 3, 13.50),
(3, 2, 11.00), (3, 5, 16.00),
(4, 3, 14.50), (4, 4, 10.00),
(5, 1, 18.00), (5, 5, 15.00)
ON CONFLICT DO NOTHING;
