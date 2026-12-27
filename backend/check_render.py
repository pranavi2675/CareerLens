"""Check the controlled Render service before setting VITE_RENDER_API."""
import json
import re
import sys
from urllib.request import Request, urlopen

origin = "https://pranavi2675.github.io"
url = sys.argv[1].rstrip("/")
if not re.fullmatch(r"https://[a-z0-9-]+[.]onrender[.]com", url):
    raise ValueError("Expected an HTTPS Render service origin")


def probe(path, method, body=None, **headers):
    req = Request(url + path, method=method, headers={"Origin": origin, **headers},
                  data=json.dumps(body).encode() if body else None)
    with urlopen(req, timeout=100) as response:
        if response.url != url + path or response.headers.get("Access-Control-Allow-Origin") != origin:
            raise ValueError("Unexpected redirect or missing Pages origin")
        return None if method == "OPTIONS" else json.load(response)


if probe("/api/health", "GET").get("service") != "careerlens-matching":
    raise ValueError("Unexpected service")
probe("/api/matches", "OPTIONS", **{"Access-Control-Request-Method": "POST",
                                    "Access-Control-Request-Headers": "content-type"})
sample = dict(company="Example", title="Developer", description="Python SQL Docker",
              skills=["Python", "MySQL"], resume_text="Python MySQL")
if probe("/api/matches", "POST", sample, **{"Content-Type": "application/json"})["coverage"] != 50:
    raise ValueError("Unexpected skill coverage")
print("Pages origin and matching verified")
