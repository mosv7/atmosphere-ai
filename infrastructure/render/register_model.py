"""Register the immutable LightGBM model shipped in the demo image."""
from datetime import datetime
from pathlib import Path

import joblib
from sqlalchemy import update
from sqlalchemy.dialects.postgresql import insert

from app.db.session import SessionLocal
from app.models import ModelRegistry


def register():
    path = Path(__file__).with_name("model.joblib").resolve()
    metadata = joblib.load(path)["metadata"]
    version = metadata["version"]
    values = {
        "model_name": metadata["model_name"],
        "training_date": datetime.fromisoformat(metadata["training_date"]),
        "feature_schema": metadata["feature_schema"],
        "evaluation_metrics": metadata["metrics"],
        "artifact_path": str(path),
        "metadata_json": metadata,
        "active": True,
    }
    with SessionLocal.begin() as db:
        db.execute(
            update(ModelRegistry)
            .where(ModelRegistry.version != version, ModelRegistry.active.is_(True))
            .values(active=False)
        )
        record = insert(ModelRegistry).values(version=version, **values)
        db.execute(record.on_conflict_do_update(index_elements=[ModelRegistry.version], set_=values))
    print(f"Registered {version}", flush=True)


if __name__ == "__main__":
    register()
