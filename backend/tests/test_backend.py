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


def test_hosts_write_needs_app_header():
    res = client.post("/api/system/hosts", json={"content": "127.0.0.1 localhost\n"})
    assert res.status_code == 403


def test_hosts_write_rejects_binary():
    res = client.post(
        "/api/system/hosts", json={"content": "a\x00b"}, headers={"X-Dev-Toolbench": "1"}
    )
    assert res.status_code == 400


def test_raw_print_needs_app_header():
    res = client.post("/api/print/raw", json={"printer": "x", "data": "^XA^XZ"})
    assert res.status_code == 403


def test_raw_print_unknown_printer():
    res = client.post(
        "/api/print/raw",
        json={"printer": "No Such Printer 123", "data": "^XA^XZ"},
        headers={"X-Dev-Toolbench": "1"},
    )
    assert res.status_code in (404, 501)


def test_network_print_needs_app_header():
    res = client.post("/api/print/network", json={"host": "127.0.0.1", "data": "^XA^XZ"})
    assert res.status_code == 403


def test_network_print_refuses_internet_hosts():
    res = client.post(
        "/api/print/network",
        json={"host": "8.8.8.8", "data": "^XA^XZ"},
        headers={"X-Dev-Toolbench": "1"},
    )
    assert res.status_code == 400
    assert "local network" in res.json()["detail"]


def test_network_print_sends_bytes_unchanged():
    import socket
    import threading

    server = socket.socket()
    server.bind(("127.0.0.1", 0))
    server.listen(1)
    port = server.getsockname()[1]
    received = bytearray()

    def accept():
        conn, _ = server.accept()
        with conn:
            while chunk := conn.recv(4096):
                received.extend(chunk)

    t = threading.Thread(target=accept)
    t.start()
    data = "^XA^FDé\xff^FS^XZ"
    res = client.post(
        "/api/print/network",
        json={"host": "127.0.0.1", "port": port, "data": data, "encoding": "latin-1"},
        headers={"X-Dev-Toolbench": "1"},
    )
    t.join(5)
    server.close()
    assert res.status_code == 200
    assert bytes(received) == data.encode("latin-1")
    assert res.json()["sent"] == len(data)
