# Benchmark IA StageFlow

## Périmètre et méthode

Benchmark local reproductible du moteur déterministe à règles et TF-IDF. Les six CV du dépôt sont fictifs; aucune donnée de candidat réel n'est utilisée.
Chaque mesure correspond à une analyse dans le processus courant. La latence est calculée par `AIService.analyze` et doit rester sous 5 secondes.
Le seul score de référence fourni par le dossier pédagogique est celui de Yassine (74/100); les cinq autres scores sont des sorties de grille, pas des vérités terrain.

## Résultats

| Candidat | Offre / grille | Score /100 | Similarité TF-IDF | Latence (ms) | Validation Pydantic |
|---|---|---:|---:|---:|---|
| Yassine Ben Ali | Stage développeur Java | 74 | 0.4226 | 62.04 | Valide |
| Mariem Jlassi | Stage développeur Java | 73 | 0.4640 | 28.96 | Valide |
| Omar Trabelsi | Stage développeur React | 80 | 0.3642 | 33.41 | Valide |
| Ines Mansouri | Stage Data Python | 75 | 0.4696 | 33.87 | Valide |
| Karim Dridi | Stage développeur Java | 73 | 0.3544 | 23.76 | Valide |
| Nour Benyoussef | Stage développeur Java | 23 | 0.2404 | 18.64 | Valide |

## Mesures et contrôle qualité

- Échantillons exécutés : 6/6.
- Résultats validés par le schéma Pydantic : 6/6.
- Correspondance avec le score de référence disponible : 1/1 (Yassine : 74/100).
- Score moyen calculé : 66.33/100.
- Latence moyenne / médiane / maximale : 33.45 / 31.18 / 62.04 ms.
- Similarité TF-IDF : proximité textuelle, pas une probabilité ni une mesure de précision.
- Aucun score de précision statistique n'est revendiqué : cinq cas ne disposent pas de vérité terrain validée.
- Le critère de durée de la grille Java reste non attribué tant que l'entreprise n'a pas défini de seuil.

## Cas limites

- CV PDF vide : Erreur contrôlée; l'API renvoie HTTP 422.
- CV hors sujet : score indicatif 0/100 sur la grille Data, résultat validé par Pydantic.
- Ces résultats ne prennent aucune décision de recrutement; la vérification humaine reste nécessaire.
