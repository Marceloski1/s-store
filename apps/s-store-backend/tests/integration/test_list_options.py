import pytest
from fastapi.testclient import TestClient

from support.identity import PASSWORD, SUPER_ADMIN_EMAIL, login


@pytest.mark.parametrize("path", ["/brands", "/categories"])
def test_reference_search_sort_and_pagination(client: TestClient, path: str) -> None:
    for name, slug in [("Alpha", "trail-z"), ("Beta", "trail-a"), ("Gamma 100%", "city")]:
        assert client.post(path, json={"name": name, "slug": slug}).status_code == 201

    first = client.get(path, params={"q": "TRAIL", "sort": "SLUG", "size": 1}).json()
    assert (first["total"], first["pages"], first["items"][0]["name"]) == (2, 2, "Beta")
    reverse = client.get(path, params={"q": "trail", "sort": "SLUG", "descending": True}).json()
    assert [row["name"] for row in reverse["items"]] == ["Alpha", "Beta"]
    assert client.get(path, params={"q": "%"}).json()["total"] == 1
    assert client.get(path, params={"q": "_"}).json()["total"] == 0


def test_user_filters_combine_and_count_only_matches(http_client: TestClient) -> None:
    login(http_client, SUPER_ADMIN_EMAIL)
    for name in ("Alice", "Bob"):
        created = http_client.post(
            "/users", json={"name": name, "email": f"{name}@store.local", "password": PASSWORD}
        ).json()
        if name == "Bob":
            assert http_client.patch(f"/users/{created['id']}", json={"is_active": False}).status_code == 200
    params = {"q": "STORE.LOCAL", "role": "ADMIN", "sort": "EMAIL", "descending": True, "size": 1}
    first = http_client.get("/users", params=params).json()
    assert (first["total"], first["pages"], first["items"][0]["name"]) == (2, 2, "Bob")
    active = http_client.get("/users", params={**params, "is_active": True}).json()
    assert (active["total"], active["items"][0]["name"]) == (1, "Alice")
    inactive = http_client.get("/users", params={"is_active": False}).json()
    assert (inactive["total"], inactive["items"][0]["name"]) == (1, "Bob")
    owners = http_client.get("/users", params={"role": "SUPER_ADMIN"}).json()
    assert [row["email"] for row in owners["items"]] == [SUPER_ADMIN_EMAIL]
    assert http_client.get("/users", params={"role": "INVALID"}).status_code == 422


@pytest.mark.parametrize("path", ["/brands", "/categories", "/users"])
def test_invalid_listing_options_are_rejected(http_client: TestClient, path: str) -> None:
    login(http_client, SUPER_ADMIN_EMAIL)
    for invalid in ({"sort": "INVALID"}, {"q": "a" * 101}, {"page": 0}, {"size": 101}, {"descending": "unknown"}):
        assert http_client.get(path, params=invalid).status_code == 422
