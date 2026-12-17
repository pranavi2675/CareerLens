import asyncio
from concurrent.futures import ThreadPoolExecutor

from fastapi import FastAPI, HTTPException, Request, Response
from pydantic import BaseModel

from .resume import Analysis, analyze_pdf

app = FastAPI(title="CareerLens", version="0.2.0")
LIMIT = 5 * 1024 * 1024
# Keep PyMuPDF calls serial and off the asynchronous HTTP event loop.
parser = ThreadPoolExecutor(max_workers=1)


class Health(BaseModel):
    status: str


@app.get("/api/health")
def health() -> Health:
    return Health(status="ok")


@app.post("/api/resumes/analyze", openapi_extra={
    "requestBody": {"required": True, "content": {"application/pdf": {
        "schema": {"type": "string", "format": "binary"}
    }}}
})
async def analyze(request: Request, response: Response) -> Analysis:
    if request.headers.get("content-type", "").split(";")[0].lower() != "application/pdf":
        raise HTTPException(415, "Upload a PDF document.")
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > LIMIT:
            raise HTTPException(413, "The PDF exceeds 5 MiB.")
        data.extend(chunk)
    response.headers["Cache-Control"] = "no-store"
    return await asyncio.get_running_loop().run_in_executor(parser, analyze_pdf, bytes(data))
