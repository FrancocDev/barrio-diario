#!/usr/bin/env python3
"""Download Overture Maps places + division areas for the Barrio Diario bbox."""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

# Central Buenos Aires: Palermo / Recoleta / Belgrano / Villa Crespo / surrounds
DEFAULT_BBOX = "-58.460,-34.600,-58.390,-34.555"
ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"


def run_download(feature_type: str, output: Path, bbox: str) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        sys.executable,
        "-m",
        "overturemaps",
        "download",
        "--bbox",
        bbox,
        "-f",
        "geojson",
        "--type",
        feature_type,
        "-o",
        str(output),
    ]
    print(" ".join(cmd), flush=True)
    subprocess.run(cmd, check=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--bbox",
        default=DEFAULT_BBOX,
        help="west,south,east,north (default: central Buenos Aires)",
    )
    args = parser.parse_args()

    run_download("place", RAW / "places.geojson", args.bbox)
    run_download("division_area", RAW / "divisions.geojson", args.bbox)
    print(f"Raw data written under {RAW}")


if __name__ == "__main__":
    main()
