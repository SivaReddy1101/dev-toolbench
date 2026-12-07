"""Dev Toolbench for Windows: runs the local backend and shows the app in its own window."""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.request
from pathlib import Path

PORTS = range(47421, 47431)
APP_NAME = "Dev Toolbench"


def data_dir() -> Path:
    base = Path(os.environ.get("LOCALAPPDATA") or Path.home() / "AppData" / "Local")
    folder = base / APP_NAME
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def is_toolbench(port: int) -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=1) as resp:
            return json.load(resp).get("status") == "ok"
    except Exception:
        return False


def is_free(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind(("127.0.0.1", port))
            return True
        except OSError:
            return False


def start_server(port: int):
    if not getattr(sys, "frozen", False):
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    import uvicorn
    from fastapi.staticfiles import StaticFiles
    from starlette.exceptions import HTTPException as StarletteHTTPException

    from backend.main import app

    class SpaStaticFiles(StaticFiles):
        """Tool addresses such as /json-formatter are pages of the app: serve index.html for them on reload."""

        async def get_response(self, path, scope):
            try:
                return await super().get_response(path, scope)
            except StarletteHTTPException as exc:
                if exc.status_code == 404 and "." not in Path(path).name:
                    return await super().get_response("index.html", scope)
                raise

    dist_dir = (
        Path(getattr(sys, "_MEIPASS", "")) / "frontend" / "dist"
        if getattr(sys, "frozen", False)
        else Path(__file__).resolve().parent.parent / "frontend" / "dist"
    )
    if dist_dir.exists():
        app.mount("/", SpaStaticFiles(directory=str(dist_dir), html=True), name="static")

    @app.middleware("http")
    async def cross_origin_isolation(request, call_next):
        # lets the XML workbench run libxslt (WebAssembly with threads) in the window; see frontend/vite.config.ts
        response = await call_next(request)
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin"
        response.headers["Cross-Origin-Embedder-Policy"] = "credentialless"
        return response

    server = uvicorn.Server(
        uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning", access_log=False)
    )
    thread = threading.Thread(target=server.run, daemon=True)
    thread.start()
    for _ in range(100):
        if is_toolbench(port):
            return server
        time.sleep(0.1)
    raise RuntimeError("The Dev Toolbench server did not start.")


def show_window(url: str) -> None:
    try:
        import webview
    except ImportError:
        edge = Path(os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")) / "Microsoft/Edge/Application/msedge.exe"
        profile = data_dir() / "edge"
        subprocess.run([str(edge), f"--app={url}", f"--user-data-dir={profile}", "--no-first-run"], check=False)
        return
    # pywebview blocks downloads unless told otherwise, which made every Save / Download button do nothing
    webview.settings["ALLOW_DOWNLOADS"] = True
    webview.create_window(APP_NAME, url, width=1440, height=900, min_size=(900, 600))
    webview.start(private_mode=False, storage_path=str(data_dir() / "webview"))


def main() -> None:
    running = next((p for p in PORTS if is_toolbench(p)), None)
    if running:
        show_window(f"http://127.0.0.1:{running}/")
        return
    port = next((p for p in PORTS if is_free(p)), None)
    if port is None:
        raise SystemExit("No free local port for Dev Toolbench (47421-47430 are all in use).")
    server = start_server(port)
    try:
        show_window(f"http://127.0.0.1:{port}/")
    finally:
        server.should_exit = True


if __name__ == "__main__":
    main()
