import sys
from pathlib import Path

import pytest

AI_SERVICE_DIR = Path(__file__).resolve().parents[1] / "ai-service"
sys.path.insert(0, str(AI_SERVICE_DIR))

import ai_service


@pytest.fixture(autouse=True)
def use_deterministic_ollama_stub(monkeypatch):
    def evaluate_with_existing_rules(cv_text, offer_text, rubric):
        decisions = []
        for category in ai_service.CATEGORY_MAX:
            rules = rubric[category]
            if category == "competences":
                _, _, _, details = ai_service.evaluate_skills(cv_text, rules)
            else:
                _, details = ai_service.evaluate_category(
                    cv_text,
                    category,
                    rules,
                )
            decisions.extend(
                ai_service.SemanticCriterionDecision(
                    category=category,
                    criterion_index=index,
                    matched=detail.awarded_points > 0,
                    evidence=detail.evidence[:1],
                )
                for index, detail in enumerate(details)
            )
        return ai_service.SemanticAssessment(criteria=decisions)

    monkeypatch.setattr(
        ai_service,
        "request_ollama_semantic_analysis",
        evaluate_with_existing_rules,
    )
