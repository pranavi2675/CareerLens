"""Export the same terminology and exercises to the static build."""
import json
from pathlib import Path
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS
from app.skills import GROUPS
from app.learning import CATALOG

target = Path(__file__).resolve().parents[1] / "frontend/src/catalog.json"
target.write_text(json.dumps(dict(groups=GROUPS, activities=CATALOG,
                                 stop=sorted(ENGLISH_STOP_WORDS)), indent=2) + "\n", encoding="utf8")
