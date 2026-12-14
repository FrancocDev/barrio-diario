#!/usr/bin/env python3
"""Filter Overture extracts into the small static files the app ships."""

from __future__ import annotations

import json
import math
from collections import defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "public" / "data"

# Daily-life buckets for someone choosing where to rent.
BUCKETS: dict[str, set[str]] = {
    "grocery": {
        "grocery_store",
        "supermarket",
        "convenience_store",
        "food_and_beverage_store",
        "bakery",
        "butcher_shop",
        "fruit_and_vegetable_store",
        "market",
        "organic_grocery",
    },
    "pharmacy": {"pharmacy", "drugstore"},
    "cafe": {"coffee_shop", "cafe", "tea_room", "bakery"},
    "park": {
        "park",
        "playground",
        "plaza",
        "garden",
        "dog_park",
        "picnic_area",
        "sports_club",
        "public_plaza",
        "recreation_center",
        "athletic_field",
    },
    "school": {
        "school",
        "education",
        "elementary_school",
        "middle_school",
        "high_school",
        "preschool",
        "kindergarten",
        "place_of_learning",
        "college_university",
    },
    "healthcare": {
        "hospital",
        "doctors_office",
        "clinic",
        "health_care",
        "urgent_care",
        "medical_center",
        "outpatient_care_facility",
        "dental_clinic",
    },
}

# Score weights when the user leaves priorities at defaults.
DEFAULT_WEIGHTS = {
    "grocery": 1.25,
    "pharmacy": 1.15,
    "cafe": 0.85,
    "park": 1.0,
    "school": 0.9,
    "healthcare": 1.05,
}

MACROHOOD_ALLOWLIST = {
    "Palermo",
    "Recoleta",
    "Belgrano",
    "Villa Crespo",
    "Colegiales",
    "Chacarita",
    "Almagro",
    "Balvanera",
    "Retiro",
    "San Nicolás",
    "Núñez",
    "La Paternal",
}


def place_name(props: dict[str, Any]) -> str:
    names = props.get("names") or {}
    if isinstance(names, dict) and names.get("primary"):
        return str(names["primary"])
    return "Unnamed place"


def place_tokens(props: dict[str, Any]) -> set[str]:
    tokens: set[str] = set()
    basic = props.get("basic_category")
    if isinstance(basic, str):
        tokens.add(basic)
    taxonomy = props.get("taxonomy") or {}
    if isinstance(taxonomy, dict):
        primary = taxonomy.get("primary")
        if isinstance(primary, str):
            tokens.add(primary)
        hierarchy = taxonomy.get("hierarchy") or []
        if isinstance(hierarchy, list):
            tokens.update(str(item) for item in hierarchy if item)
    return tokens


def classify_place(props: dict[str, Any]) -> list[str]:
    tokens = place_tokens(props)
    return [bucket for bucket, cats in BUCKETS.items() if tokens & cats]


def point_in_ring(lon: float, lat: float, ring: list[list[float]]) -> bool:
    # Ray casting; ring is [[lon, lat], ...]
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        intersects = ((yi > lat) != (yj > lat)) and (
            lon < (xj - xi) * (lat - yi) / ((yj - yi) or 1e-15) + xi
        )
        if intersects:
            inside = not inside
        j = i
    return inside


def point_in_polygon(lon: float, lat: float, geom: dict[str, Any]) -> bool:
    if geom["type"] == "Polygon":
        rings = geom["coordinates"]
        if not rings or not point_in_ring(lon, lat, rings[0]):
            return False
        for hole in rings[1:]:
            if point_in_ring(lon, lat, hole):
                return False
        return True
    if geom["type"] == "MultiPolygon":
        return any(
            point_in_polygon(lon, lat, {"type": "Polygon", "coordinates": poly})
            for poly in geom["coordinates"]
        )
    return False


def simplify_ring(ring: list[list[float]], step: int = 2) -> list[list[float]]:
    if len(ring) <= 8 or step <= 1:
        return ring
    simplified = ring[::step]
    if simplified[-1] != ring[-1]:
        simplified.append(ring[-1])
    if simplified[0] != simplified[-1]:
        simplified.append(simplified[0])
    return simplified


def simplify_geometry(geom: dict[str, Any], step: int = 2) -> dict[str, Any]:
    if geom["type"] == "Polygon":
        return {
            "type": "Polygon",
            "coordinates": [simplify_ring(ring, step) for ring in geom["coordinates"]],
        }
    if geom["type"] == "MultiPolygon":
        return {
            "type": "MultiPolygon",
            "coordinates": [
                [simplify_ring(ring, step) for ring in poly]
                for poly in geom["coordinates"]
            ],
        }
    return geom


def soft_score(count: int, target: float) -> float:
    """Map a raw amenity count to 0–100 with diminishing returns."""
    if count <= 0:
        return 0.0
    return round(100.0 * (1.0 - math.exp(-count / target)), 1)


# Target density: amenities per km² that maps to a strong (~63) score.
TARGETS_PER_KM2 = {
    "grocery": 25.0,
    "pharmacy": 6.0,
    "cafe": 30.0,
    "park": 4.0,
    "school": 12.0,
    "healthcare": 20.0,
}


def polygon_area_km2(geom: dict[str, Any]) -> float:
    """Approximate geodesic area via equirectangular projection around BA."""
    lat0 = math.radians(-34.58)
    m_per_deg_lat = 111_320.0
    m_per_deg_lon = 111_320.0 * math.cos(lat0)

    def ring_area_m2(ring: list[list[float]]) -> float:
        if len(ring) < 3:
            return 0.0
        area = 0.0
        for i in range(len(ring) - 1):
            x1 = ring[i][0] * m_per_deg_lon
            y1 = ring[i][1] * m_per_deg_lat
            x2 = ring[i + 1][0] * m_per_deg_lon
            y2 = ring[i + 1][1] * m_per_deg_lat
            area += x1 * y2 - x2 * y1
        return abs(area) / 2.0

    def poly_area(coords: list[list[list[float]]]) -> float:
        if not coords:
            return 0.0
        area = ring_area_m2(coords[0])
        for hole in coords[1:]:
            area -= ring_area_m2(hole)
        return max(area, 0.0)

    if geom["type"] == "Polygon":
        return poly_area(geom["coordinates"]) / 1_000_000.0
    if geom["type"] == "MultiPolygon":
        return sum(poly_area(poly) for poly in geom["coordinates"]) / 1_000_000.0
    return 0.0


def composite(scores: dict[str, float], weights: dict[str, float]) -> float:
    total_w = sum(weights.values()) or 1.0
    return round(sum(scores[k] * weights[k] for k in scores) / total_w, 1)


def main() -> None:
    places_path = RAW / "places.geojson"
    divisions_path = RAW / "divisions.geojson"
    if not places_path.exists() or not divisions_path.exists():
        raise SystemExit(
            "Missing raw extracts. Run: python scripts/download_overture.py"
        )

    with places_path.open() as f:
        places = json.load(f)
    with divisions_path.open() as f:
        divisions = json.load(f)

    barrios: list[dict[str, Any]] = []
    for feat in divisions["features"]:
        props = feat.get("properties") or {}
        if props.get("country") != "AR":
            continue
        if props.get("subtype") != "macrohood":
            continue
        names = props.get("names") or {}
        name = names.get("primary") if isinstance(names, dict) else None
        if name not in MACROHOOD_ALLOWLIST:
            continue
        barrios.append(
            {
                "type": "Feature",
                "properties": {"id": name.lower().replace(" ", "-"), "name": name},
                "geometry": simplify_geometry(feat["geometry"], step=2),
            }
        )

    amenities: list[dict[str, Any]] = []
    for feat in places["features"]:
        props = feat.get("properties") or {}
        buckets = classify_place(props)
        if not buckets:
            continue
        confidence = props.get("confidence")
        if isinstance(confidence, (int, float)) and confidence < 0.35:
            continue
        geom = feat.get("geometry")
        if not geom or geom.get("type") != "Point":
            continue
        amenities.append(
            {
                "type": "Feature",
                "properties": {
                    "name": place_name(props),
                    "buckets": buckets,
                    "category": (props.get("taxonomy") or {}).get("primary")
                    or props.get("basic_category")
                    or "place",
                    "confidence": round(float(confidence or 0), 3),
                },
                "geometry": geom,
            }
        )

    # Assign amenities to barrios (point-in-polygon). Keep unassigned for pin mode.
    counts: dict[str, dict[str, int]] = {
        b["properties"]["id"]: defaultdict(int) for b in barrios
    }
    for amenity in amenities:
        lon, lat = amenity["geometry"]["coordinates"][:2]
        matched = None
        for barrio in barrios:
            if point_in_polygon(lon, lat, barrio["geometry"]):
                matched = barrio["properties"]["id"]
                break
        amenity["properties"]["barrioId"] = matched
        if matched:
            for bucket in amenity["properties"]["buckets"]:
                counts[matched][bucket] += 1

    scored_barrios: list[dict[str, Any]] = []
    for barrio in barrios:
        bid = barrio["properties"]["id"]
        area_km2 = max(polygon_area_km2(barrio["geometry"]), 0.15)
        bucket_counts = {k: int(counts[bid][k]) for k in BUCKETS}
        densities = {k: bucket_counts[k] / area_km2 for k in BUCKETS}
        bucket_scores = {
            k: soft_score(densities[k], TARGETS_PER_KM2[k]) for k in BUCKETS
        }
        overall = composite(bucket_scores, DEFAULT_WEIGHTS)
        barrio["properties"].update(
            {
                "areaKm2": round(area_km2, 2),
                "counts": bucket_counts,
                "density": {k: round(densities[k], 2) for k in BUCKETS},
                "scores": bucket_scores,
                "overall": overall,
            }
        )
        scored_barrios.append(barrio)

    scored_barrios.sort(key=lambda f: f["properties"]["overall"], reverse=True)

    OUT.mkdir(parents=True, exist_ok=True)
    barrios_fc = {
        "type": "FeatureCollection",
        "features": scored_barrios,
        "meta": {
            "city": "Buenos Aires",
            "source": "Overture Maps places + division_area",
            "bbox": [-58.460, -34.600, -58.390, -34.555],
            "buckets": list(BUCKETS.keys()),
            "defaultWeights": DEFAULT_WEIGHTS,
            "targetsPerKm2": TARGETS_PER_KM2,
        },
    }
    amenities_fc = {"type": "FeatureCollection", "features": amenities}

    (OUT / "barrios.geojson").write_text(json.dumps(barrios_fc, ensure_ascii=False))
    (OUT / "amenities.geojson").write_text(
        json.dumps(amenities_fc, ensure_ascii=False)
    )

    print(f"barrios: {len(scored_barrios)}")
    print(f"amenities: {len(amenities)}")
    print(f"wrote {OUT / 'barrios.geojson'} ({(OUT / 'barrios.geojson').stat().st_size // 1024} KB)")
    print(
        f"wrote {OUT / 'amenities.geojson'} ({(OUT / 'amenities.geojson').stat().st_size // 1024} KB)"
    )
    for b in scored_barrios[:5]:
        p = b["properties"]
        print(f"  {p['overall']:5.1f}  {p['name']}  {p['counts']}")


if __name__ == "__main__":
    main()
