"""Stateless public API for the Pages client. No tracker, file or account routes."""
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from .matching import Comparison, Job, Requirements, Result, compare, extract

app = FastAPI(title="CareerLens matching", version="1.1.0")
ORIGIN = "https://pranavi2675.github.io"
MAX_BODY = 900_000


@app.middleware("http")
async def bounds(request: Request, call_next):
    if request.method == "POST":
        length = request.headers.get("content-length", "")
        if not length.isdecimal() or len(length) > 7 or int(length) > MAX_BODY:
            return JSONResponse({"detail": "Invalid or excessive body size"}, status_code=413)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


app.add_middleware(CORSMiddleware, allow_origins=[ORIGIN],
                   allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


@app.exception_handler(RequestValidationError)
async def invalid(request: Request, exc: RequestValidationError):
    return JSONResponse({"detail": "Check the posting and skill fields."}, status_code=422)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "careerlens-matching"}


@app.post("/api/jobs/analyze")
def analyze(job: Job) -> Requirements:
    return extract(job.description)


@app.post("/api/matches")
def match(job: Comparison) -> Result:
    return compare(job)
