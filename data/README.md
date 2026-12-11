# data/ — Échantillons pour le prototype IA (Séances 3 et 4)

Tous les CV et offres sont **fictifs**. Le jeu comprend 6 CV de profil (PDF),
2 CV de cas limite et 3 offres (texte).

| Fichier | Profil | Pour quelle offre ? |
|:---|:---|:---|
| cv_01_yassine_benali.pdf | Java, SQL, Git — manque Spring Boot | offre_01 → **74/100 attendu** : compétences 45 + expériences 15 + projets 9 + formation 5 |
| cv_02_mariem_jlassi.pdf | Java, SQL, Spring Boot — manque Git | offre_01 (aucun score de référence pédagogique distinct) |
| cv_03_omar_trabelsi.pdf | React, JavaScript, HTML/CSS, Git | offre_02 (bon match) / offre_01 (faible) |
| cv_04_ines_mansouri.pdf | Python, SQL, Pandas, Scikit-learn | offre_03 (bon match) / offre_01 (faible) |
| cv_05_karim_dridi.pdf | Java, Spring Boot, SQL, Git — pas de stage | offre_01 (bon match compétences, expériences faibles) |
| cv_06_nour_benyoussef.pdf | Débutante, 1ère année | cas limite (score très bas) |
| offre_01_java_abc_technologie.txt | Offre Java (document du projet) | |
| offre_02_web_react.txt | Offre React | |
| offre_03_data_python.txt | Offre Data | |

Utilité Séance 3 : tester l'extraction du texte PDF, l'extraction des compétences, le calcul du score
(60 / 25 / 10 / 5) et vérifier que les scores sont cohérents (bon match > faible match).
Utilité : vérifier l'extraction du texte PDF, les critères pondérés (60 / 25 / 10 / 5),
les scores de référence et le comportement des cas limites. Les CV de test sont fictifs;
ils ne constituent pas une validation sur des candidatures réelles.
