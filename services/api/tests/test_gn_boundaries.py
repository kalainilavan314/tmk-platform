"""The NSDI GN boundaries behind A14 "Suggest from my location" (no database needed)."""

import json
from pathlib import Path

from app.modules.geography import boundaries

SEED = Path(__file__).resolve().parents[3] / "server" / "migrations" / "0000_geo_reference.sql"


def test_a_point_in_jaffna_town_is_in_a_jaffna_gn_division():
    found = boundaries.locate(9.6615, 80.0255)
    assert found is not None
    assert (found.district_code, found.ds_code) == ("LK41", "LK4136")
    assert found.gn_code.startswith("LK4136")


def test_points_in_each_northern_district_are_found():
    for (latitude, longitude), district in {
        (9.3961, 80.3982): "LK45",  # Kilinochchi
        (8.7514, 80.4971): "LK43",  # Vavuniya
        (8.9810, 79.9044): "LK42",  # Mannar
        (9.2671, 80.8142): "LK44",  # Mullaitivu
    }.items():
        found = boundaries.locate(latitude, longitude)
        assert found is not None and found.district_code == district, (latitude, longitude)


def test_a_point_outside_the_province_gets_no_suggestion():
    assert boundaries.locate(6.9271, 79.8612) is None  # Colombo
    assert boundaries.locate(9.5, 81.5) is None  # the open sea


def test_every_registry_gn_division_has_an_outline():
    registry = set()
    for line in SEED.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line.startswith("('LK") and len(line.split("'")[1]) == 9:
            registry.add(line.split("'")[1])
    data = json.loads((Path(boundaries.__file__).parent / "data" / "gn_boundaries.json").read_text(encoding="utf-8"))
    assert registry == set(data)
    for code, item in data.items():
        assert code.startswith(item["ds"]) and item["ds"].startswith(item["district"])


def test_neighbours_share_the_ds_division():
    chosen = boundaries.division("LK4136080")
    assert chosen is not None
    others = boundaries.neighbours(chosen)
    assert others and all(d.ds_code == "LK4136" and d.gn_code != "LK4136080" for d in others)
