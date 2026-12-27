"""End-to-end training & evaluation pipeline for JalRakshak AI.

Run from backend/:
    python -m app.ml.train_pipeline

Trains:
1. XGBoost + Random Forest tabular flood-risk classifiers (saves artifacts/risk_models.joblib)
2. Evaluates SAR flood-extent segmentation across all 6 basins (IoU, F1, Precision, Recall, FAR)
Saves consolidated evaluation JSON to backend/artifacts/evaluation_metrics.json.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone

import numpy as np

from app.config import ARTIFACTS_DIR
from app.data.historical_events import list_events
from app.services.risk_model import METRICS_PATH, train_and_save_risk_models
from app.services.satellite import run_basin_segmentation


def main() -> None:
    print("[1/2] Training XGBoost & Random Forest flood-risk classifiers...")
    metrics = train_and_save_risk_models()
    rm = metrics["risk_models"]
    for name in ("xgboost", "random_forest", "ensemble"):
        m = rm[name]
        print(
            f"  - {name:14s} | Acc={m['accuracy']:.3f} Prec={m['precision']:.3f} "
            f"Rec={m['recall']:.3f} F1={m['f1_score']:.3f} AUC={m['roc_auc']:.3f} FAR={m['false_alarm_rate']:.3f}"
        )

    print("[2/2] Benchmarking SAR flood-extent segmentation across historical events...")
    seg_results = []
    for ev in list_events():
        out = run_basin_segmentation(basin_id=ev["basin_id"], event_id=ev["id"], severity_factor=0.92, architecture="unet")
        sm = out["metrics"]
        seg_results.append(
            {
                "event_id": ev["id"],
                "basin_id": ev["basin_id"],
                "title": ev["title"],
                "iou": sm["iou"],
                "f1_score": sm["f1_score"],
                "precision": sm["precision"],
                "recall": sm["recall"],
                "false_alarm_rate": sm["false_alarm_rate"],
            }
        )
        print(
            f"  - {ev['id']:24s} | IoU={sm['iou']:.3f} F1={sm['f1_score']:.3f} "
            f"Prec={sm['precision']:.3f} Rec={sm['recall']:.3f} FAR={sm['false_alarm_rate']:.3f}"
        )

    metrics["segmentation_benchmark"] = {
        "evaluated_at_utc": datetime.now(timezone.utc).isoformat(),
        "dataset_note": "Synthetic Sen1Floods11-format Sentinel-1 VV/VH evaluation chips across 6 Indian river basins",
        "mean_iou": round(float(np.mean([r["iou"] for r in seg_results])), 4),
        "mean_f1": round(float(np.mean([r["f1_score"] for r in seg_results])), 4),
        "mean_precision": round(float(np.mean([r["precision"] for r in seg_results])), 4),
        "mean_recall": round(float(np.mean([r["recall"] for r in seg_results])), 4),
        "mean_false_alarm_rate": round(float(np.mean([r["false_alarm_rate"] for r in seg_results])), 4),
        "per_event": seg_results,
    }
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"Saved consolidated evaluation metrics to {METRICS_PATH}")


if __name__ == "__main__":
    main()
