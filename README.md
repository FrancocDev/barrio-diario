# Barrio Diario

**Pitch:** Compare Buenos Aires barrios by the daily-life amenities that matter when you’re choosing where to rent.

## Why this idea

I briefly considered three product directions on Overture data:

1. **Emergency reach** — nearest hospitals/pharmacies from a pin (useful, but sparse decision support and easy to turn into a generic “nearby POI” demo).
2. **Remote-work café map** — café density for laptop workers (fun, niche, weaker “would someone actually use this to decide?”).
3. **Neighborhood daily-life score for renters** — groceries, pharmacies, cafés, parks, schools, healthcare density by barrio (**chosen**).

Renters in BA already debate Palermo vs Colegiales vs Villa Crespo in exactly these terms. Overture’s places + macrohood boundaries let you answer that without inventing a new dataset. Scoping to central Buenos Aires keeps the shipped GeoJSON small and the product focused.

## Stack

- Vite + React + TypeScript
- MapLibre GL
- Overture Maps via `overturemaps` Python CLI → filtered GeoJSON in `public/data/`

## Run locally

```bash
npm install
npm run dev
```

```bash
npm test
npm run build
```

## Refresh the data

```bash
pip install -r scripts/requirements.txt
python scripts/download_overture.py   # writes data/raw/ (gitignored)
python scripts/build_dataset.py       # writes public/data/*.geojson
```

Default bbox (west,south,east,north): `-58.460,-34.600,-58.390,-34.555`.

## How scoring works

- Amenities are classified into six buckets from Overture `taxonomy` / `basic_category`.
- Each barrio score is **density per km²** with diminishing returns, then a weighted composite.
- Priority sliders re-weight the composite live; the map colors and ranking update with them.

## Trade-offs and cuts

- **One city slice, not the planet.** Central BA only, so the app stays a product instead of a data dump.
- **Macrohood polygons, not every micro-neighborhood.** Clearer UX; skips noisy tiny division areas.
- **Density, not travel-time isochrones.** Walk-shed routing would be richer but needs a road graph and more engineering than this take-home should swallow.
- **Overture places are imperfect.** Categories and coverage vary; confidence filtering helps but duplicates remain.
- **No account, no listings, no prices.** Intentionally not a full housing search — just the amenity question renters ask before opening ZonaProp.

## Live app

- Repo: https://github.com/FrancocDev/barrio-diario
- GitHub Pages (after enabling Pages → Deploy from branch `gh-pages`): https://francocdev.github.io/barrio-diario/

## Repo layout

- `src/` — React app (map, priorities, ranking, compare)
- `public/data/` — shipped GeoJSON used at runtime
- `scripts/` — Overture download + dataset build pipeline
