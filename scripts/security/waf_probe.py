"""Requests for scripts/security/waf.sh, sent to the scan stack's web server from its network.

Attacks must get 403 from the WAF, the site's own requests must not, and a burst of nearest-city
lookups must hit the rate limit (429). Exits 1 when any of that does not hold.
Usage: waf_probe.py NEAREST_LIMIT
"""

import sys
import urllib.error
import urllib.parse
import urllib.request

SITE = "http://web"
QUOTE = chr(39)  # an apostrophe, spelled out so no shell or editor ever has to escape it


def status(path: str, agent: str = "Mozilla/5.0 (waf.sh)") -> int:
    request = urllib.request.Request(SITE + path, headers={"User-Agent": agent})
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            return int(response.status)
    except urllib.error.HTTPError as error:
        return error.code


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
    "nearest city": "/api/cities/nearest?lat=55.75&lon=37.61",
}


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
    codes = [status("/api/cities/nearest?lat=55.75&lon=37.61") for _ in range(nearest_limit + 5)]
    print(f"burst    {codes.count(429)} of {len(codes)} nearest-city lookups got 429")
    failed |= 429 not in codes
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
