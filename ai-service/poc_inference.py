
import argparse
import sys

from pathlib import Path

# Ajouter ai-service au chemin Python
ROOT = Path(__file__).resolve().parents[1]

AI_FOLDER = Path(__file__).resolve().parent

sys.path.insert(0, str(AI_FOLDER))

from ai_service import AIService, AnalysisError
from schemas.models import AnalysisInput


def main():

    parser = argparse.ArgumentParser(
        description="StageFlow AI - Analyse des CV"
    )

    parser.add_argument(
        "--cv",
        required=True,
        help="Chemin du CV PDF"
    )

    parser.add_argument(
        "--offer",
        required=True,
        help="Chemin de l'offre TXT"
    )

    parser.add_argument(
        "--rubric",
        required=True,
        help="Chemin de la grille JSON"
    )

    parser.add_argument(
        "--candidate",
        required=True
    )

    parser.add_argument(
        "--title",
        required=True
    )

    args = parser.parse_args()

    try:

        result = AIService().analyze(
            AnalysisInput(
                cv_path=ROOT / args.cv,
                offer_path=ROOT / args.offer,
                rubric_path=ROOT / args.rubric,
                candidate_name=args.candidate,
                offer_title=args.title,
            )
        )

        print("\n========== STAGEFLOW AI ==========")

        print("Candidat :", result.candidate_name)

        print("Offre :", result.offer_title)

        print("Grille :", result.rubric_name)

        print("\nCOMPETENCES PRESENTES")

        for item in result.competences_presentes:
            print("-", item)

        print("\nCOMPETENCES MANQUANTES")

        for item in result.competences_manquantes:
            print("-", item)

        print("\nNOTATION")

        print(
            "Competences :",
            result.score_competences,
            "/60"
        )

        print(
            "Experiences :",
            result.score_experiences,
            "/25"
        )

        print(
            "Projets :",
            result.score_projets,
            "/10"
        )

        print(
            "Formation :",
            result.score_formation,
            "/5"
        )

        print(
            "\nSCORE TOTAL :",
            result.score_total,
            "/100"
        )
        print(
            "Score indicatif : la décision finale reste humaine."
        )

        print(
            "Similarite TF-IDF :",
            result.similarity_score
        )

        print(
            "Temps d'analyse :",
            round(result.latency_ms, 2),
            "ms"
        )

        print("\nDETAIL DES CRITERES")

        for item in result.details:

            print(
                item.name,
                ":",
                item.awarded_points,
                "/",
                item.max_points
            )

        # Sauvegarder le résultat JSON
        output_folder = ROOT / "results"

        output_folder.mkdir(
            parents=True,
            exist_ok=True
        )

        output_file = (
            output_folder
            / f"resultat_{result.candidate_name.replace(' ', '_')}.json"
        )

        output_file.write_text(
            result.model_dump_json(indent=2),
            encoding="utf-8"
        )

        print(
            "\nResultat sauvegarde :",
            output_file
        )

    except AnalysisError as error:

        print(
            "\nERREUR D'ANALYSE :",
            error
        )

        sys.exit(1)


if __name__ == "__main__":
    main()
