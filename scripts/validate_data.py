"""Validate generated Second Read synthetic data and print summary."""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "data"


def main() -> None:
    index_path = OUT_DIR / "visits.index.json"
    eval_path = OUT_DIR / "eval.json"
    assert index_path.exists(), "Missing visits.index.json"
    assert eval_path.exists(), "Missing eval.json"

    visits_index = json.loads(index_path.read_text(encoding="utf-8"))
    eval_data = json.loads(eval_path.read_text(encoding="utf-8"))

    assert len(visits_index) == 48, f"Expected 48 visits, got {len(visits_index)}"

    arch_counts = Counter(v["archetype"] for v in visits_index)
    triage_counts = Counter(v["triage"] for v in visits_index)

    for v in visits_index:
        detail_path = OUT_DIR / "visits" / f"{v['id']}.json"
        assert detail_path.exists(), f"Missing {detail_path}"
        detail = json.loads(detail_path.read_text(encoding="utf-8"))
        for key in ("id", "intake", "scan", "imageNote", "regions", "links", "attention", "reads", "triage", "conformal"):
            assert key in detail, f"Missing {key} in {v['id']}"
        assert len(detail["scan"]["frames"]) >= 4
        assert len(detail["attention"]) == len(detail["scan"]["frames"])
        for att in detail["attention"]:
            assert len(att["grid"]) == 16 and len(att["grid"][0]) == 16
        for f_meta in detail["scan"]["frames"]:
            rel = f_meta["src"].lstrip("/")
            assert (OUT_DIR.parent / rel).exists(), f"Missing image {rel}"

    total_bytes = sum(p.stat().st_size for p in OUT_DIR.rglob("*") if p.is_file())
    total_mb = total_bytes / (1024 * 1024)
    assert total_mb < 40.0, f"public/data too large: {total_mb:.2f} MB"

    print("=== Synthetic Data Summary ===")
    print(f"Total visits: {len(visits_index)} ({total_mb:.2f} MB)")
    print("Archetypes:", dict(sorted(arch_counts.items())))
    print("Triage distribution:", dict(sorted(triage_counts.items())))
    print(f"ECE: {eval_data['reliability']['ece']}")

    cov_map = {c["target"]: c["empirical"] for c in eval_data["coverage"]}
    print(f"Empirical coverage: 0.80 -> {cov_map.get(0.8)}, 0.90 -> {cov_map.get(0.9)}, 0.95 -> {cov_map.get(0.95)}")

    print("Ablation AUCs (mean [lo, hi]):")
    for row in eval_data.get("ablation", []):
        aucs = {k: f"{v['mean']} [{v['lo']}, {v['hi']}]" for k, v in row["auc"].items()}
        print(f"  {row['model']}: F1={row['f1']['mean']} | {aucs}")


if __name__ == "__main__":
    main()
