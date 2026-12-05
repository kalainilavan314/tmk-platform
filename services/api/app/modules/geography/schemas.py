from pydantic import Field

from app.core.schemas import CamelModel


class PlaceOut(CamelModel):
    code: str
    name_en: str | None
    name_ta: str | None
    name_si: str | None


class AreaNameOut(CamelModel):
    """An area key such as district:LK41 with its names. Tamil names leave out the level word
    (district, province), which screens add; a name missing in Tamil is null."""

    key: str
    level: str
    code: str
    name_en: str | None
    name_ta: str | None


class LocateIn(CamelModel):
    """A point from the phone's location, used only for this answer: never stored or logged."""

    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class LocatedOut(CamelModel):
    """The district, DS and GN division the point lies in (A14 "Suggest from my location")."""

    district_code: str
    ds_code: str
    gn_code: str


class OutlineOut(CamelModel):
    """A GN division's outline and those of the other divisions in its DS division, for A14's map.
    Rings are [longitude, latitude] pairs; bounds are west, south, east, north."""

    gn_code: str
    rings: list[list[list[float]]]
    neighbours: list[list[list[list[float]]]]
    bounds: list[float]
