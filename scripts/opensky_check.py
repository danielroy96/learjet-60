"""Did OpenSky track N722BD on 1 November 2026? Run this yourself; it signs in with your API client.

  python3 scripts/opensky_check.py [path to credentials.json]

Reads the client id and secret, uses them only with OpenSky, and never prints or saves them.
Saves the replies in .cache/opensky/, which git ignores.
"""
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

TOKEN = "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token"
API = "https://opensky-network.org/api/"
ICAO, HOUR = "a9ab17", 1793552400  # 1 November 2026, 17:00 UTC
DAY = 1793491200  # 1 November 2026, 00:00 UTC
# The aircraft on the day, a nearby airport as a control for coverage, and the aircraft in the 10 days before.
# Tracks are not asked for: OpenSky keeps them for 30 days only.
ASK = {
    "flights": ("flights/aircraft", {"icao24": ICAO, "begin": DAY, "end": DAY + 86399}),
    "airport": ("flights/departure", {"airport": "KPBI", "begin": HOUR - 3600, "end": HOUR + 7199}),
    **{f"before-{k}": ("flights/aircraft", {"icao24": ICAO, "begin": DAY - 2 * k * 86400, "end": DAY - 2 * (k - 1) * 86400 - 1}) for k in range(1, 6)},
}
MEANS = {200: "found", 404: "no flights found", 429: "daily allowance used up, try tomorrow"}


def fetch(url, data=None, headers=None):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data, headers or {}), timeout=60) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b""


def main():
    file = Path(sys.argv[1] if len(sys.argv) > 1 else "~/Downloads/credentials.json").expanduser()
    keys = json.loads(file.read_text())
    if not {"clientId", "clientSecret"} <= set(keys):
        sys.exit("This file has no clientId and clientSecret. Download it again from your OpenSky account page.")
    form = {"grant_type": "client_credentials", "client_id": keys["clientId"], "client_secret": keys["clientSecret"]}
    status, body = fetch(TOKEN, urllib.parse.urlencode(form).encode())
    if status != 200:
        sys.exit(f"Sign-in failed with status {status}.")
    head = {"Authorization": "Bearer " + json.loads(body)["access_token"]}
    out = Path(".cache/opensky")
    out.mkdir(parents=True, exist_ok=True)
    for name, (path, query) in ASK.items():
        status, body = fetch(API + path + "?" + urllib.parse.urlencode(query), headers=head)
        (out / f"{name}.json").write_text(json.dumps({"status": status, "reply": json.loads(body) if body else None}))
        print(f"{name}: {len(json.loads(body)) if body else 0} flights, {MEANS.get(status, f'status {status}')}")


if __name__ == "__main__":
    main()
