from fastapi.testclient import TestClient

from backend.main import app
from backend.safety import is_own_origin

client = TestClient(app)


def test_is_own_origin():
    assert is_own_origin(None, "127.0.0.1:8001") is True
    assert is_own_origin("http://127.0.0.1:5173", "127.0.0.1:8001") is True
    assert is_own_origin("http://evil.example.com", "127.0.0.1:8001") is False


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_forbidden_origin():
    res = client.get("/api/health", headers={"Origin": "https://evil.example.com", "Host": "127.0.0.1:8001"})
    assert res.status_code == 403


def test_port_check_invalid():
    res = client.post("/api/network/port", json={"host": "127.0.0.1", "port": 99999})
    assert res.status_code == 400
