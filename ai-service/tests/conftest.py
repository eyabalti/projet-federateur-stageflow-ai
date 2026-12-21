
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Ajouter le dossier du service IA au chemin Python.
AI_SERVICE_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(AI_SERVICE_DIR))

# Importer l'application FastAPI.
# À ADAPTER si ton fichier ou ta variable portent un autre nom.
from main import app

from database import get_db


class StubSession:
    def add(self, record):
        pass

    def commit(self):
        pass

    def refresh(self, record):
        pass

    def rollback(self):
        pass


def override_get_db():
    yield StubSession()


@pytest.fixture
def client():
    """Créer un client HTTP pour tester l'application."""
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
