"""Проверки контрактов из документа API и критериев приёмки US-01...US-05."""
from app.request_management import service as request_service
from tests.conftest import auth

GOOD_DESCRIPTION = "Помогу разобраться с основами Python в обмен на помощь с Figma."


def create_request(client, who="anna", **overrides):
    body = {"description": GOOD_DESCRIPTION, "skillIds": [1, 3]}
    body.update(overrides)
    return client.post("/api/v1/requests", headers=auth(who), json=body)


def respond(client, request_id, who="anna"):
    return client.post(f"/api/v1/requests/{request_id}/exchanges", headers=auth(who), json={})


def accept(client, exchange_id, who="ivan", body=None):
    return client.patch(f"/api/v1/exchanges/{exchange_id}", headers=auth(who), json={"status": "ACCEPTED"} if body is None else body)


# ---------------- справочник навыков ----------------
def test_skills_catalog(client):
    r = client.get("/api/v1/skills")
    assert r.status_code == 200
    skills = r.json()
    assert len(skills) == 8
    assert all(set(s) == {"id", "name"} for s in skills)


# ---------------- профиль ----------------
def test_users_me_requires_auth(client):
    assert client.get("/api/v1/users/me").status_code == 401
    assert client.get("/api/v1/users/me", headers={"Authorization": "Bearer wrong"}).status_code == 401


def test_users_me_returns_profile_fields(client):
    r = client.get("/api/v1/users/me", headers=auth("anna"))
    assert r.status_code == 200
    body = r.json()
    assert body["id"] == 2 and body["name"] == "Анна"
    assert {"email", "telegram", "completedCount", "skills"} <= body.keys()
    assert {s["name"] for s in body["skills"]["knows"]} == {"Английский язык", "Excel"}


def test_put_user_skills_is_idempotent(client):
    payload = {"knows": [1, 2], "learns": [3]}
    first = client.put("/api/v1/users/me/skills", headers=auth("anna"), json=payload)
    second = client.put("/api/v1/users/me/skills", headers=auth("anna"), json=payload)
    assert first.status_code == second.status_code == 200
    assert first.json() == second.json()
    assert {s["id"] for s in second.json()["skills"]["knows"]} == {1, 2}
    assert {s["id"] for s in second.json()["skills"]["learns"]} == {3}


def test_put_user_skills_errors(client):
    assert client.put("/api/v1/users/me/skills", json={"knows": [1]}).status_code == 401
    unknown = client.put("/api/v1/users/me/skills", headers=auth("anna"), json={"knows": [999]})
    assert unknown.status_code == 404
    both = client.put("/api/v1/users/me/skills", headers=auth("anna"), json={"knows": [1], "learns": [1]})
    assert both.status_code == 422
    bad = client.put("/api/v1/users/me/skills", headers=auth("anna"), json={"knows": "python"})
    assert bad.status_code == 400


def test_public_responses_have_no_private_data(client):
    text = client.get("/api/v1/requests").text
    assert "email" not in text and "token" not in text and "telegram" not in text


# ---------------- Контракт №1: создание запроса ----------------
def test_create_request_returns_contract_shape(client):
    r = create_request(client, who="anna")
    assert r.status_code == 201
    body = r.json()
    assert body["authorId"] == 2                       # автор берётся из токена
    assert body["description"] == GOOD_DESCRIPTION
    assert body["status"] == "OPEN"
    assert body["skills"] == [{"id": 1, "name": "Python"}, {"id": 3, "name": "Figma"}]
    assert body["id"] and body["createdAt"]


def test_create_request_requires_auth(client):
    r = client.post("/api/v1/requests", json={"description": GOOD_DESCRIPTION, "skillIds": [1]})
    assert r.status_code == 401


def test_create_request_validation_errors(client):
    assert client.post("/api/v1/requests", headers=auth("anna"), json={"skillIds": [1]}).status_code == 400
    assert create_request(client, description="   ").status_code == 400
    assert create_request(client, description=123).status_code == 400
    assert create_request(client, skillIds="python").status_code == 400
    assert create_request(client, description="коротко").status_code == 422
    assert create_request(client, skillIds=[]).status_code == 422
    assert create_request(client, skillIds=[1, 2, 3, 4, 5, 6]).status_code == 422


def test_create_request_unknown_skill_returns_404(client):
    assert create_request(client, skillIds=[1, 999]).status_code == 404


def test_created_request_appears_in_feed(client):
    new_id = create_request(client, who="petr").json()["id"]
    feed = client.get("/api/v1/requests").json()
    assert feed[0]["id"] == new_id                      # новые сверху


# ---------------- US-01: лента ----------------
def test_us01_feed_shows_only_published_with_required_fields(client):
    request_service.create_request(
        _db(client), 1, "Закрытый запрос, который не должен попасть в ленту", [1], status="CLOSED"
    )
    r = client.get("/api/v1/requests")
    assert r.status_code == 200
    items = r.json()
    assert {i["id"] for i in items} == {1, 2, 3}
    for item in items:
        assert {"id", "authorId", "author", "description", "status", "skills", "createdAt"} <= item.keys()
        assert item["status"] == "OPEN"
        assert set(item["author"]) == {"id", "name"}


def test_my_requests_requires_auth_and_includes_closed(client):
    assert client.get("/api/v1/requests?mine=true").status_code == 401
    request_service.create_request(_db(client), 1, "Закрытый запрос Ивана для проверки", [1], status="CLOSED")
    mine = client.get("/api/v1/requests?mine=true", headers=auth("ivan")).json()
    assert {r["authorId"] for r in mine} == {1}
    assert {r["status"] for r in mine} == {"OPEN", "CLOSED"}


# ---------------- US-02: карточка ----------------
def test_us02_card_shows_content_author_and_skills(client):
    r = client.get("/api/v1/requests/1")
    assert r.status_code == 200
    body = r.json()
    assert body["author"] == {"id": 1, "name": "Иван"}
    assert {s["name"] for s in body["skills"]} == {"SQL", "Figma"}


def test_us02_unknown_id_returns_404(client):
    r = client.get("/api/v1/requests/999")
    assert r.status_code == 404
    assert r.json()["error"]["code"] == "not_found"


def test_us02_closed_request_visible_only_to_author(client):
    closed = request_service.create_request(_db(client), 1, "Закрытый запрос Ивана для проверки", [1], status="CLOSED")
    assert client.get(f"/api/v1/requests/{closed.id}").status_code == 404
    assert client.get(f"/api/v1/requests/{closed.id}", headers=auth("anna")).status_code == 404
    assert client.get(f"/api/v1/requests/{closed.id}", headers=auth("ivan")).status_code == 200


def test_us02_invalid_id_returns_400_in_common_error_format(client):
    r = client.get("/api/v1/requests/abc")
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "validation_error"


# ---------------- Контракт №2 / US-03: отклик ----------------
def test_respond_creates_pending_exchange_with_contract_shape(client):
    r = respond(client, 1)
    assert r.status_code == 201
    body = r.json()
    assert body["requestId"] == 1
    assert body["responderId"] == 2
    assert body["status"] == "PENDING"
    assert body["completionConfirmed"] is False
    assert body["id"]


def test_respond_requires_authorization(client):
    assert client.post("/api/v1/requests/1/exchanges", json={}).status_code == 401
    r = client.post("/api/v1/requests/1/exchanges", headers={"Authorization": "Bearer wrong"}, json={})
    assert r.status_code == 401


def test_respond_to_own_request_is_forbidden(client):
    assert respond(client, 1, who="ivan").status_code == 403


def test_respond_duplicate_returns_409_and_creates_nothing(client):
    assert respond(client, 1).status_code == 201
    assert respond(client, 1).status_code == 409
    assert len(client.get("/api/v1/requests/1/exchanges", headers=auth("ivan")).json()) == 1


def test_several_users_can_respond_to_one_request(client):
    assert respond(client, 1, who="anna").status_code == 201
    assert respond(client, 1, who="petr").status_code == 201
    exchanges = client.get("/api/v1/requests/1/exchanges", headers=auth("ivan")).json()
    assert {e["responderId"] for e in exchanges} == {2, 3}


def test_respond_unknown_request_returns_404(client):
    assert respond(client, 999).status_code == 404


def test_respond_to_closed_request_of_someone_else_returns_404(client):
    closed = request_service.create_request(_db(client), 1, "Закрытый запрос Ивана для проверки", [1], status="CLOSED")
    assert respond(client, closed.id).status_code == 404


def test_responder_id_from_client_is_ignored(client):
    r = client.post("/api/v1/requests/1/exchanges", headers=auth("anna"), json={"responderId": 3})
    assert r.status_code == 201 and r.json()["responderId"] == 2


def test_invalid_request_id_in_respond_returns_400(client):
    r = client.post("/api/v1/requests/abc/exchanges", headers=auth("anna"), json={})
    assert r.status_code == 400


# ---------------- US-04: отклики автора ----------------
def test_us04_author_sees_exchanges_with_responder_and_status(client):
    respond(client, 1)
    r = client.get("/api/v1/requests/1/exchanges", headers=auth("ivan"))
    assert r.status_code == 200
    [e] = r.json()
    assert e["status"] == "PENDING"
    assert e["responder"] == {"id": 2, "name": "Анна"}
    assert [sk["name"] for sk in e["responderSkills"]] == ["Английский язык", "Excel"]


def test_us04_empty_list_when_no_exchanges(client):
    r = client.get("/api/v1/requests/1/exchanges", headers=auth("ivan"))
    assert r.status_code == 200 and r.json() == []


def test_us04_other_users_cannot_view_exchanges(client):
    respond(client, 1)
    assert client.get("/api/v1/requests/1/exchanges", headers=auth("petr")).status_code == 403
    assert client.get("/api/v1/requests/1/exchanges", headers=auth("anna")).status_code == 403
    assert client.get("/api/v1/requests/1/exchanges").status_code == 401
    assert client.get("/api/v1/requests/999/exchanges", headers=auth("ivan")).status_code == 404


# ---------------- US-05: принятие (PATCH) ----------------
def test_us05_author_accepts_pending_exchange(client):
    exchange_id = respond(client, 1).json()["id"]
    r = accept(client, exchange_id)
    assert r.status_code == 200
    assert r.json()["status"] == "ACCEPTED"
    [e] = client.get("/api/v1/requests/1/exchanges", headers=auth("ivan")).json()
    assert e["status"] == "ACCEPTED"               # сохранено в БД


def test_us05_outsider_and_responder_cannot_accept(client):
    exchange_id = respond(client, 1).json()["id"]
    assert accept(client, exchange_id, who="petr").status_code == 403
    assert accept(client, exchange_id, who="anna").status_code == 403
    assert client.patch(f"/api/v1/exchanges/{exchange_id}", json={"status": "ACCEPTED"}).status_code == 401
    [e] = client.get("/api/v1/requests/1/exchanges", headers=auth("ivan")).json()
    assert e["status"] == "PENDING"


def test_us05_repeated_accept_is_idempotent_and_creates_nothing(client):
    exchange_id = respond(client, 1).json()["id"]
    first = accept(client, exchange_id)
    again = accept(client, exchange_id)
    assert first.status_code == again.status_code == 200
    assert first.json() == again.json()
    assert len(client.get("/api/v1/requests/1/exchanges", headers=auth("ivan")).json()) == 1


def test_us05_unknown_exchange_returns_404(client):
    assert accept(client, 999).status_code == 404


def test_us05_rule_for_other_pending_exchanges(client):
    """Решение команды: остальные PENDING остаются PENDING, но принять второй отклик нельзя."""
    first = respond(client, 1, who="anna").json()["id"]
    second = respond(client, 1, who="petr").json()["id"]
    assert accept(client, first).status_code == 200

    statuses = {e["id"]: e["status"] for e in client.get("/api/v1/requests/1/exchanges", headers=auth("ivan")).json()}
    assert statuses == {first: "ACCEPTED", second: "PENDING"}

    blocked = accept(client, second)
    assert blocked.status_code == 409
    assert blocked.json()["error"]["code"] == "already_accepted"


def test_us05_unsupported_or_invalid_patch_bodies(client):
    exchange_id = respond(client, 1).json()["id"]
    assert accept(client, exchange_id, body={"status": "COMPLETED", "completionConfirmed": True}).status_code == 422
    assert accept(client, exchange_id, body={"status": "ACCEPTED", "completionConfirmed": True}).status_code == 422
    assert accept(client, exchange_id, body={"status": "WAITING_CONFIRMATION"}).status_code == 422
    assert accept(client, exchange_id, body={"status": "FOO"}).status_code == 400
    assert accept(client, exchange_id, body={}).status_code == 400
    assert accept(client, exchange_id, body={"status": 5}).status_code == 400
    [e] = client.get("/api/v1/requests/1/exchanges", headers=auth("ivan")).json()
    assert e["status"] == "PENDING"                 # ни один неверный запрос ничего не изменил


# ---------------- просмотр отклика и «мои отклики» ----------------
def test_get_exchange_available_to_author_and_responder_only(client):
    exchange_id = respond(client, 1).json()["id"]
    for who in ("ivan", "anna"):
        r = client.get(f"/api/v1/exchanges/{exchange_id}", headers=auth(who))
        assert r.status_code == 200
        assert r.json()["request"]["id"] == 1
    assert client.get(f"/api/v1/exchanges/{exchange_id}", headers=auth("petr")).status_code == 403
    assert client.get(f"/api/v1/exchanges/{exchange_id}").status_code == 401
    assert client.get("/api/v1/exchanges/999", headers=auth("ivan")).status_code == 404


def test_my_exchanges_lists_both_roles(client):
    respond(client, 1, who="anna")        # Анна откликнулась на запрос Ивана
    respond(client, 2, who="ivan")        # Иван откликнулся на запрос Анны
    assert len(client.get("/api/v1/exchanges", headers=auth("ivan")).json()) == 2
    assert len(client.get("/api/v1/exchanges", headers=auth("anna")).json()) == 2
    assert client.get("/api/v1/exchanges", headers=auth("petr")).json() == []
    assert client.get("/api/v1/exchanges").status_code == 401


# ---------------- сквозной сценарий ----------------
def test_full_scenario_request_to_accepted(client):
    """Путь из презентации: создать запрос -> лента -> отклик PENDING -> принятие -> ACCEPTED."""
    new_id = create_request(client, who="petr").json()["id"]
    assert any(r["id"] == new_id for r in client.get("/api/v1/requests").json())
    assert client.get(f"/api/v1/requests/{new_id}").status_code == 200
    exchange_id = respond(client, new_id, who="anna").json()["id"]
    pending = client.get(f"/api/v1/requests/{new_id}/exchanges", headers=auth("petr")).json()
    assert pending[0]["status"] == "PENDING"
    assert accept(client, exchange_id, who="petr").json()["status"] == "ACCEPTED"


def _db(client):
    return client.Session()
