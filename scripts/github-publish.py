"""Publish the static build using an existing Git credential-manager login.

Credentials stay in memory and are never printed or written into this repository.
Usage: python scripts/github-publish.py inspect|enable|status
"""
import json
import os
import subprocess
import sys
import urllib.error
import urllib.request

REPO = "junweijayli-cell/speaking_studio"


def credential():
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GCM_INTERACTIVE="Never")
    result = subprocess.run(
        ["git", "credential", "fill"],
        input="protocol=https\nhost=github.com\n\n",
        capture_output=True, text=True, env=env,
    )
    if result.returncode:
        raise RuntimeError("No existing GitHub credential is available. Sign in to GitHub through Git Credential Manager first.")
    values = dict(line.split("=", 1) for line in result.stdout.splitlines() if "=" in line)
    if not values.get("password"):
        raise RuntimeError("The GitHub credential has no access token.")
    return values["password"]


def request(token, path, method="GET", data=None, optional=False):
    body = json.dumps(data).encode() if data is not None else None
    req = urllib.request.Request(
        "https://api.github.com" + path, data=body, method=method,
        headers={"Authorization": "Bearer " + token,
                 "Accept": "application/vnd.github+json",
                 "X-GitHub-Api-Version": "2022-11-28",
                 "Content-Type": "application/json",
                 "User-Agent": "Speaking-Studio-Publisher"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            content = response.read()
            return json.loads(content) if content else {}
    except urllib.error.HTTPError as error:
        if optional and error.code == 404:
            return None
        try:
            message = json.loads(error.read()).get("message", "Request rejected")
        except (ValueError, AttributeError):
            message = "Request rejected"
        raise RuntimeError(f"GitHub API {method} {path}: {error.code} {message}") from None


def main():
    action = sys.argv[1] if len(sys.argv) > 1 else "inspect"
    token = credential()
    base = "/repos/" + REPO
    if action == "inspect":
        user = request(token, "/user")
        repo = request(token, base)
        pages = request(token, base + "/pages", optional=True)
        print(json.dumps({"user": {k: user.get(k) for k in ["login", "id", "name"]},
                          "repository": {k: repo.get(k) for k in ["full_name", "private", "default_branch", "size", "permissions", "has_pages"]},
                          "pages": pages}, indent=2))
    elif action == "enable":
        pages = request(token, base + "/pages", optional=True)
        source = {"branch": "main", "path": "/docs"}
        if pages is None:
            pages = request(token, base + "/pages", method="POST", data={"source": source, "build_type": "legacy"})
        elif pages.get("source") != source or pages.get("build_type") != "legacy":
            pages = request(token, base + "/pages", method="PUT", data={"source": source, "build_type": "legacy"})
        print(json.dumps(pages, indent=2))
    elif action == "status":
        pages = request(token, base + "/pages", optional=True)
        build = request(token, base + "/pages/builds/latest", optional=True)
        print(json.dumps({"pages": pages, "latest_build": build}, indent=2))
    else:
        raise RuntimeError("Use inspect, enable, or status.")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, urllib.error.URLError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
