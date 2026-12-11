import sys
from pathlib import Path

AI_SERVICE_DIR = Path(__file__).resolve().parents[1] / "ai-service"
sys.path.insert(0, str(AI_SERVICE_DIR))
