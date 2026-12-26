"""Requests for scripts/security/waf.sh, sent to the scan stack's web server from its network.

Attacks must get 403 from the WAF, the site's own requests must not, and nearest-city lookups
must share a rate limit (429) with path and query variants. Exits 1 if any check fails.
Usage: waf_probe.py NEAREST_LIMIT
"""

import http.client
import sys
import urllib.parse
from contextlib import closing

QUOTE = chr(39)


def status(path: str, agent: str = "Mozilla/5.0 (waf.sh)") -> int:
    with closing(http.client.HTTPConnection("web", timeout=10)) as conn:
        conn.request("GET", path, headers={"User-Agent": agent})
        with conn.getresponse() as response:
            return response.status


def search(text: str) -> str:
    return "/api/institutions?" + urllib.parse.urlencode({"q": text})


ATTACKS = {
    "SQL injection in the search": search(f"1{QUOTE} OR {QUOTE}1{QUOTE}={QUOTE}1"),
    "SQL injection with UNION": search(f"x{QUOTE} UNION SELECT password FROM users--"),
    "script in the search": search("<script>alert(document.cookie)</script>"),
    "path traversal in a parameter": "/api/regions?file=../../../../etc/passwd",
    "command injection": search("; cat /etc/passwd"),
}
ORDINARY = {
    "home page": "/",
    "search page": "/search?q=" + urllib.parse.quote("технический университет"),
    "search with quotes": search('колледж "Бугурусланский"'),
    "search with a number": search("колледж № 1"),
    "search with initials and a dash": search("им. Н. Э. Баумана Санкт-Петербург"),
    "search with an apostrophe": search(f"Д{QUOTE}Артаньян"),
    "regions": "/api/regions",
    "programmes by subjects": "/api/programs?subject=math&subject=russian&scope=all&limit=5",
}

COORDS = "lat=55.123456&lon=37.654321"
LOOKUPS = (
    ("nearest city", f"/api/cities/nearest?{COORDS}", 200),
    ("trailing slash", f"/api/cities/nearest/?{COORDS}", 404),
    ("case variant", f"/api/cities/Nearest?{COORDS}", 404),
    ("encoded slash", f"/api/cities%2Fnearest?{COORDS}", 404),
    ("duplicate slash", f"/api//cities/nearest?{COORDS}", 404),
    ("encoded query key on another path", "/api/regions?%6cat=55.123456", 404),
)


def check_lookup_limit(limit: int) -> bool:
    passed = True
    for i in range(limit):
        name, path, expected = LOOKUPS[i % len(LOOKUPS)]
        code = status(path)
        if code != expected:
            print(f"lookup   {code}  {name}, expected {expected}")
            passed = False
    for name, path, _ in LOOKUPS:
        code = status(path)
        print(f"limit    {code}  {name}")
        passed &= code == 429
    return passed


def main() -> int:
    nearest_limit = int(sys.argv[1])
    failed = False
    for name, path in ATTACKS.items():
        code = status(path)
        print(f"attack   {code}  {name}")
        failed |= code != 403
    code = status("/api/regions", agent="sqlmap/1.8")
    print(f"attack   {code}  scanner user agent")
    failed |= code != 403
    for name, path in ORDINARY.items():
        code = status(path)
        print(f"ordinary {code}  {name}")
        failed |= code == 403 or code >= 500
    failed |= not check_lookup_limit(nearest_limit)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
