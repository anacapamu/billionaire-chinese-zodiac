"""Download the latest billionaires list into raw/billionaires.csv.

Usage:  python3 scripts/fetch_billionaires.py

Source: https://github.com/komed3/rtb-api, a daily MIT-licensed mirror of Forbes'
real-time list. Only today's list and the profiles are downloaded, not the whole
repository. Run scripts/build_data.py afterwards.
"""

import csv
import json
import os
import subprocess
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = "https://github.com/komed3/rtb-api"


def git(*args, cwd=None):
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True).stdout


def main():
    with tempfile.TemporaryDirectory() as tmp:
        repo = os.path.join(tmp, "rtb")
        git("clone", "-q", "--depth", "1", "--filter=blob:none", "--no-checkout", REPO, repo)
        # Not list/rtb/latest: that file has been seen months out of date.
        day = git("show", "HEAD:api/latest", cwd=repo).strip()
        git("sparse-checkout", "set", "--no-cone",
            f"/api/list/rtb/{day}", "/api/profile/*/info", cwd=repo)
        git("checkout", "-q", "HEAD", cwd=repo)

        with open(os.path.join(repo, "api", "list", "rtb", day), encoding="utf-8") as fh:
            people = json.load(fh)["list"]

        rows = []
        for p in people:
            info = os.path.join(repo, "api", "profile", p["uri"], "info")
            birth = ""
            if os.path.exists(info):
                with open(info, encoding="utf-8") as fh:
                    birth = json.load(fh).get("birthDate") or ""
            rows.append([p["name"], p["networth"], birth, ", ".join(p.get("source") or []), day])

    out = os.path.join(ROOT, "raw", "billionaires.csv")
    with open(out, "w", encoding="utf-8", newline="") as fh:
        writer = csv.writer(fh, lineterminator="\n")
        writer.writerow(["name", "worth_musd", "birth_date", "source", "list_date"])
        writer.writerows(rows)
    print(f"wrote {out}: {len(rows)} people as of {day}")


if __name__ == "__main__":
    main()
