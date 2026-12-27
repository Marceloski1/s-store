from dataclasses import dataclass
from enum import StrEnum


class ReferenceSort(StrEnum):
    NAME = "NAME"
    SLUG = "SLUG"


@dataclass(frozen=True, slots=True)
class ReferenceFilters:
    q: str | None = None
    sort: ReferenceSort = ReferenceSort.NAME
    descending: bool = False
