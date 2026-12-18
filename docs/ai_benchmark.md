# Benchmark IA StageFlow

## Périmètre et méthode

Benchmark local du moteur sémantique Ollama avec citations vérifiées. Les six CV du dépôt sont fictifs; aucune donnée de candidat réel n'est utilisée.
Chaque mesure correspond à une analyse dans le processus courant. La latence inclut l'inférence locale et doit rester sous le délai Ollama de 240 secondes. Elle dépend fortement du matériel et du chargement initial du modèle.
Le seul score de référence fourni par le dossier pédagogique est celui de Yassine (74/100); les cinq autres scores sont des sorties de grille, pas des vérités terrain.

## Résultats

| Candidat | Offre / grille | Score /100 | Similarité TF-IDF | Latence (ms) | Validation Pydantic |
|---|---|---:|---:|---:|---|
| Yassine Ben Ali | Stage développeur Java | 74 | 0.4226 | 81397.16 | Valide |
| Mariem Jlassi | Stage développeur Java | 78 | 0.4640 | 101802.75 | Valide |
| Omar Trabelsi | Stage développeur React | 80 | 0.3642 | 59032.08 | Valide |
| Ines Mansouri | Stage Data Python | 95 | 0.4696 | 74502.83 | Valide |
| Karim Dridi | Stage développeur Java | 77 | 0.3544 | 125085.81 | Valide |
| Nour Benyoussef | Stage développeur Java | 23 | 0.2404 | 106487.37 | Valide |

## Mesures et contrôle qualité

- Échantillons exécutés : 6/6.
- Résultats validés par le schéma Pydantic : 6/6.
- Correspondance avec le score de référence disponible : 1/1 (Yassine : 74/100).
- Score moyen calculé : 71.17/100.
- Latence moyenne / médiane / maximale : 91384.67 / 91599.95 / 125085.81 ms.
- Similarité TF-IDF : proximité textuelle, pas une probabilité ni une mesure de précision.
- Aucun score de précision statistique n'est revendiqué : cinq cas ne disposent pas de vérité terrain validée.
- Le critère de durée de la grille Java reste non attribué tant que l'entreprise n'a pas défini de seuil.

## Cas limites

- CV PDF vide : Erreur contrôlée; l'API renvoie HTTP 422.
- CV hors sujet : score indicatif 0/100 sur la grille Data, résultat validé par Pydantic.
- Ces résultats ne prennent aucune décision de recrutement; la vérification humaine reste nécessaire.
