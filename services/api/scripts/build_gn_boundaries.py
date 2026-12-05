"""Build app/modules/geography/data/gn_boundaries.json from a GN boundary GeoJSON.

Source: the Northern Province GN division polygons of the Survey Department's National Spatial Data
Infrastructure (NSDI), as exported by the owner's northern-province-gis project (web/villages/gn.geojson,
properties "gn" and "ds" names). Each polygon is matched to the registry's GN code by its DS and GN
English names in server/migrations/0000_geo_reference.sql, simplified to about 5 m and rounded to
five decimals. Run again when the boundaries or the registry change:

    python scripts/build_gn_boundaries.py <gn.geojson>
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SEED = ROOT / "server" / "migrations" / "0000_geo_reference.sql"
OUT = Path(__file__).resolve().parents[1] / "app" / "modules" / "geography" / "data" / "gn_boundaries.json"
TOLERANCE = 0.00005  # degrees, about 5 m

ROW = re.compile(r"\(\s*'([^']*)',\s*'([^']*)',\s*'((?:[^']|'')*)'")


def _rows(sql: str, table: str) -> list[tuple[str, str, str]]:
    rows: list[tuple[str, str, str]] = []
    for block in re.findall(rf"insert into {re.escape(table)} \([^)]*\) values(.*?);", sql, flags=re.S):
        rows.extend((a, b, c.replace("''", "'")) for a, b, c in ROW.findall(block))
    return rows


def _key(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())


def _simplify(points: list[list[float]]) -> list[list[float]]:
    """Douglas-Peucker on one ring; the ring stays closed and keeps at least four points."""
    if len(points) <= 4:
        return points

    def distance(p: list[float], a: list[float], b: list[float]) -> float:
        dx, dy = b[0] - a[0], b[1] - a[1]
        if dx == 0 and dy == 0:
            return ((p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2) ** 0.5
        return abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / (dx * dx + dy * dy) ** 0.5

    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        start, end = stack.pop()
        far, index = 0.0, -1
        for i in range(start + 1, end):
            d = distance(points[i], points[start], points[end])
            if d > far:
                far, index = d, i
        if index >= 0 and far > TOLERANCE:
            keep[index] = True
            stack.extend([(start, index), (index, end)])
    kept = [p for p, k in zip(points, keep) if k]
    return kept if len(kept) >= 4 else points


def main(source: str) -> None:
    sql = SEED.read_text(encoding="utf-8")
    ds_by_name = {_key(name): code for code, _district, name in _rows(sql, "geo.ds_division")}
    district_of_ds = {code: district for code, district, _name in _rows(sql, "geo.ds_division")}
    gn_by_names = {(ds, _key(name)): code for code, ds, name in _rows(sql, "geo.gn_division")}

    features = json.loads(Path(source).read_text(encoding="utf-8"))["features"]
    out: dict[str, dict] = {}
    missing: list[str] = []
    for feature in features:
        props = feature["properties"]
        ds = ds_by_name.get(_key(props["ds"]))
        gn = gn_by_names.get((ds, _key(props["gn"]))) if ds else None
        if gn is None:
            missing.append(f"{props['ds']} / {props['gn']}")
            continue
        geometry = feature["geometry"]
        polygons = geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]
        # Outer rings only: GN divisions have no holes that matter for "which division is this point in".
        rings = [[[round(x, 5), round(y, 5)] for x, y in _simplify(polygon[0])] for polygon in polygons]
        xs = [p[0] for ring in rings for p in ring]
        ys = [p[1] for ring in rings for p in ring]
        out[gn] = {"ds": ds, "district": district_of_ds[ds], "bbox": [min(xs), min(ys), max(xs), max(ys)], "rings": rings}

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, separators=(",", ":"), sort_keys=True), encoding="utf-8")
    print(f"{len(out)} GN divisions written to {OUT}; {len(missing)} not matched")
    for name in missing:
        print("  not matched:", name)


if __name__ == "__main__":
    main(sys.argv[1])
