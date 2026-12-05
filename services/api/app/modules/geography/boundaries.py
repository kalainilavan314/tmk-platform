"""Which GN division a point lies in, and the outline of a GN division for A14's small map.

The polygons are the Survey Department's NSDI GN boundaries for the Northern Province, matched to the
registry's GN codes (scripts/build_gn_boundaries.py). They are read once, on first use. A point is
used only to answer the request: it is never stored, logged or audited (location is optional and
purpose-specific; docs/security/security-rules.md).
"""

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

_DATA = Path(__file__).resolve().parent / "data" / "gn_boundaries.json"

Ring = list[list[float]]  # [[longitude, latitude], ...], closed

# [ASSUMPTION] A point just outside every division (a beach, a GPS reading a few metres off the coast)
# still gets the nearest division within about 1 km; further out it gets none.
NEAREST_LIMIT_DEGREES = 0.01


@dataclass(frozen=True)
class Division:
    gn_code: str
    ds_code: str
    district_code: str
    bbox: tuple[float, float, float, float]  # west, south, east, north
    rings: list[Ring]


@lru_cache(maxsize=1)
def _divisions() -> dict[str, Division]:
    raw = json.loads(_DATA.read_text(encoding="utf-8"))
    return {
        code: Division(code, item["ds"], item["district"], tuple(item["bbox"]), item["rings"])  # type: ignore[arg-type]
        for code, item in raw.items()
    }


def _inside(lng: float, lat: float, ring: Ring) -> bool:
    """Ray casting: count the edges a line from the point to the east crosses."""
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > lat) != (yj > lat) and lng < (xj - xi) * (lat - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def _distance_to_ring(lng: float, lat: float, ring: Ring) -> float:
    """Shortest distance in degrees from the point to the ring's edges (close enough at this size)."""
    best = float("inf")
    for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
        dx, dy = x2 - x1, y2 - y1
        length = dx * dx + dy * dy
        t = 0.0 if length == 0 else max(0.0, min(1.0, ((lng - x1) * dx + (lat - y1) * dy) / length))
        px, py = x1 + t * dx, y1 + t * dy
        best = min(best, ((lng - px) ** 2 + (lat - py) ** 2) ** 0.5)
    return best


def locate(latitude: float, longitude: float) -> Division | None:
    """The division containing the point, else the nearest within about 1 km, else None."""
    divisions = _divisions().values()
    for division in divisions:
        west, south, east, north = division.bbox
        if west <= longitude <= east and south <= latitude <= north:
            if any(_inside(longitude, latitude, ring) for ring in division.rings):
                return division
    nearest: tuple[float, Division] | None = None
    for division in divisions:
        west, south, east, north = division.bbox
        lim = NEAREST_LIMIT_DEGREES
        if west - lim <= longitude <= east + lim and south - lim <= latitude <= north + lim:
            d = min(_distance_to_ring(longitude, latitude, ring) for ring in division.rings)
            if d <= lim and (nearest is None or d < nearest[0]):
                nearest = (d, division)
    return nearest[1] if nearest else None


def division(gn_code: str) -> Division | None:
    return _divisions().get(gn_code)


def neighbours(target: Division) -> list[Division]:
    """The other divisions of the same DS division, drawn around the chosen one on the map."""
    return [d for d in _divisions().values() if d.ds_code == target.ds_code and d.gn_code != target.gn_code]
