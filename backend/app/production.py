"""Serve the production bundle and protect the single-owner hosted workspace."""
import os
import secrets
from pathlib import Path

from fastapi import HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.security import HTTPBasic
from fastapi.staticfiles import StaticFiles

from fastapi import FastAPI
from .main import app as api

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

bundle = Path(__file__).resolve().parents[2] / "frontend" / "dist"
basic = HTTPBasic(auto_error=False)


@app.middleware("http")
async def owner_access(request: Request, call_next):
    # Only the explicit production entrypoint installs this middleware.
    if request.url.path != "/api/health":
        password = os.getenv("CAREERLENS_PASSWORD", "")
        if len(password) < 24:
            return Response("Owner access is not configured.", status_code=503)
        try:
            credentials = await basic(request)
        except HTTPException:
            credentials = None
        if not credentials or credentials.username != "owner" or not secrets.compare_digest(
            credentials.password.encode(), password.encode()
        ):
            return Response(status_code=401, headers={"WWW-Authenticate": 'Basic realm="CareerLens"'})
        if request.method not in {"GET", "HEAD"} and request.headers.get("sec-fetch-site") in {
            "cross-site", "same-site"
        }:
            return Response(status_code=403)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Cache-Control"] = "no-store"
    return response


app.mount("/assets", StaticFiles(directory=bundle / "assets", check_dir=False))


@app.get("/", include_in_schema=False)
@app.get("/resume", include_in_schema=False)
@app.get("/applications", include_in_schema=False)
@app.get("/profile", include_in_schema=False)
@app.get("/dashboard", include_in_schema=False)
def frontend():
    return FileResponse(bundle / "index.html")


app.mount("/", api)

