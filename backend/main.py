"""Dev Toolbench local Python backend (network tools, XSD/XSLT, printers)."""

from __future__ import annotations

import socket
import ssl
import subprocess
import sys
import time
import urllib.parse
from pathlib import Path
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from backend.safety import is_own_origin

app = FastAPI(title="Dev Toolbench Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:8001",
        "http://localhost:8001",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def origin_guard(request: Request, call_next: Any) -> Any:
    origin = request.headers.get("origin")
    host = request.headers.get("host")
    if not is_own_origin(origin, host):
        return JSONResponse(status_code=403, content={"detail": "Forbidden origin."})
    return await call_next(request)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


class ApiRequestPayload(BaseModel):
    method: str = "GET"
    url: str
    headers: dict[str, str] = {}
    body: str | None = None
    timeout_sec: float = 15.0


@app.post("/api/network/request")
async def proxy_api_request(payload: ApiRequestPayload) -> dict[str, Any]:
    parts = urllib.parse.urlsplit(payload.url)
    if parts.scheme not in ("http", "https") or not parts.hostname:
        raise HTTPException(status_code=400, detail="Enter a valid http or https URL.")
    started = time.perf_counter()
    try:
        async with httpx.AsyncClient(timeout=payload.timeout_sec, follow_redirects=True) as client:
            resp = await client.request(
                method=payload.method.upper(),
                url=payload.url,
                headers=payload.headers,
                content=payload.body.encode("utf-8") if payload.body else None,
            )
        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
        return {
            "status": resp.status_code,
            "reason": resp.reason_phrase,
            "headers": dict(resp.headers),
            "body": resp.text,
            "elapsed_ms": elapsed_ms,
            "final_url": str(resp.url),
        }
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Request failed: {exc}") from exc


class DnsPayload(BaseModel):
    host: str
    record_type: str = "A"


@app.post("/api/network/dns")
def dns_lookup(payload: DnsPayload) -> dict[str, Any]:
    host = payload.host.strip()
    if not host:
        raise HTTPException(status_code=400, detail="Hostname is required.")
    rtype = payload.record_type.upper()
    records: list[str] = []

    if rtype in ("A", "AAAA"):
        family = socket.AF_INET6 if rtype == "AAAA" else socket.AF_INET
        try:
            infos = socket.getaddrinfo(host, None, family=family, type=socket.SOCK_STREAM)
            records = sorted({info[4][0] for info in infos})
        except OSError as exc:
            return {"host": host, "record_type": rtype, "records": [], "error": str(exc)}
    else:
        try:
            proc = subprocess.run(
                ["nslookup", f"-type={rtype}", host],
                capture_output=True,
                text=True,
                timeout=8,
                check=False,
            )
            records = [line.strip() for line in proc.stdout.splitlines() if line.strip()]
        except Exception as exc:
            return {"host": host, "record_type": rtype, "records": [], "error": str(exc)}

    return {"host": host, "record_type": rtype, "records": records}


class PortPayload(BaseModel):
    host: str
    port: int
    timeout_sec: float = 3.0


@app.post("/api/network/port")
def check_port(payload: PortPayload) -> dict[str, Any]:
    if payload.port < 1 or payload.port > 65535:
        raise HTTPException(status_code=400, detail="Port must be between 1 and 65535.")
    started = time.perf_counter()
    try:
        with socket.create_connection((payload.host.strip(), payload.port), timeout=payload.timeout_sec):
            elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
            return {"host": payload.host, "port": payload.port, "open": True, "latency_ms": elapsed_ms}
    except OSError as exc:
        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
        return {
            "host": payload.host,
            "port": payload.port,
            "open": False,
            "latency_ms": elapsed_ms,
            "reason": str(exc),
        }


class TlsPayload(BaseModel):
    host: str
    port: int = 443


@app.post("/api/network/tls")
def inspect_tls(payload: TlsPayload) -> dict[str, Any]:
    host = payload.host.strip()
    if host.startswith(("http://", "https://")):
        host = urllib.parse.urlsplit(host).hostname or host
    if not host:
        raise HTTPException(status_code=400, detail="Host or URL is required.")
    ctx = ssl.create_default_context()
    try:
        with socket.create_connection((host, payload.port), timeout=6) as sock:
            with ctx.wrap_socket(sock, server_hostname=host) as ssock:
                cert = ssock.getpeercert() or {}
                return {
                    "host": host,
                    "port": payload.port,
                    "protocol": ssock.version(),
                    "cipher": ssock.cipher(),
                    "subject": cert.get("subject", []),
                    "issuer": cert.get("issuer", []),
                    "notBefore": cert.get("notBefore"),
                    "notAfter": cert.get("notAfter"),
                    "serialNumber": cert.get("serialNumber"),
                    "subjectAltName": cert.get("subjectAltName", []),
                }
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"TLS inspection failed: {exc}") from exc


class HeaderCheckPayload(BaseModel):
    url: str


@app.post("/api/network/headers")
async def check_headers(payload: HeaderCheckPayload) -> dict[str, Any]:
    parts = urllib.parse.urlsplit(payload.url)
    if parts.scheme not in ("http", "https") or not parts.hostname:
        raise HTTPException(status_code=400, detail="Enter a valid http or https URL.")
    try:
        async with httpx.AsyncClient(timeout=10, follow_redirects=True) as client:
            resp = await client.head(payload.url)
            if resp.status_code == 405:
                resp = await client.get(payload.url)
        headers = {k.lower(): v for k, v in resp.headers.items()}
        security_checks = {
            "strict-transport-security": headers.get("strict-transport-security"),
            "content-security-policy": headers.get("content-security-policy"),
            "x-content-type-options": headers.get("x-content-type-options"),
            "x-frame-options": headers.get("x-frame-options"),
            "referrer-policy": headers.get("referrer-policy"),
            "permissions-policy": headers.get("permissions-policy"),
        }
        return {
            "url": str(resp.url),
            "status": resp.status_code,
            "headers": dict(resp.headers),
            "security_headers": security_checks,
        }
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Header check failed: {exc}") from exc


class XsdPayload(BaseModel):
    xml: str
    xsd: str


@app.post("/api/xml/validate-xsd")
def validate_xsd(payload: XsdPayload) -> dict[str, Any]:
    try:
        from lxml import etree  # type: ignore
    except ImportError as exc:
        raise HTTPException(status_code=500, detail="lxml is not installed in backend.") from exc

    parser = etree.XMLParser(resolve_entities=False, no_network=True)
    try:
        xsd_doc = etree.fromstring(payload.xsd.encode("utf-8"), parser=parser)
        schema = etree.XMLSchema(xsd_doc)
    except etree.XMLSyntaxError as exc:
        return {"valid": False, "errors": [{"line": exc.lineno, "message": f"Invalid XSD: {exc}"}]}
    except etree.XMLSchemaParseError as exc:
        return {"valid": False, "errors": [{"line": None, "message": f"XSD schema error: {exc}"}]}

    try:
        xml_doc = etree.fromstring(payload.xml.encode("utf-8"), parser=parser)
    except etree.XMLSyntaxError as exc:
        return {"valid": False, "errors": [{"line": exc.lineno, "message": f"Invalid XML: {exc}"}]}

    valid = schema.validate(xml_doc)
    errors = [{"line": e.line, "column": e.column, "message": e.message} for e in schema.error_log]
    return {"valid": valid, "errors": errors}


class XsltPayload(BaseModel):
    xml: str
    xslt: str


@app.post("/api/xml/transform-xslt")
def transform_xslt(payload: XsltPayload) -> dict[str, Any]:
    try:
        from lxml import etree  # type: ignore
    except ImportError as exc:
        raise HTTPException(status_code=500, detail="lxml is not installed in backend.") from exc

    parser = etree.XMLParser(resolve_entities=False, no_network=True)
    try:
        xml_doc = etree.fromstring(payload.xml.encode("utf-8"), parser=parser)
        xslt_doc = etree.fromstring(payload.xslt.encode("utf-8"), parser=parser)
        transform = etree.XSLT(xslt_doc)
        result = transform(xml_doc)
        return {"output": str(result)}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"XSLT transform failed: {exc}") from exc


@app.get("/api/printers")
def list_printers() -> dict[str, Any]:
    if sys.platform != "win32":
        return {"printers": []}
    try:
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-Command", "Get-Printer | Select-Object -ExpandProperty Name"],
            capture_output=True,
            text=True,
            timeout=6,
            check=False,
        )
        printers = [line.strip() for line in proc.stdout.splitlines() if line.strip()]
        return {"printers": printers}
    except Exception as exc:
        return {"printers": [], "error": str(exc)}


@app.get("/api/system/hosts")
def read_hosts() -> dict[str, Any]:
    hosts_path = (
        Path(r"C:\Windows\System32\drivers\etc\hosts")
        if sys.platform == "win32"
        else Path("/etc/hosts")
    )
    try:
        return {"path": str(hosts_path), "content": hosts_path.read_text(encoding="utf-8", errors="replace")}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not read hosts file: {exc}") from exc
