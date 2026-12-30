"""Check the pinned Auth image in CI or the running Uncloud service on a host."""
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path


def docker(*args):
    return subprocess.check_output(["docker", *args], text=True, timeout=30).strip()


def version(tag):
    if not re.fullmatch(r"v26\.\d+\.\d+", tag):
        sys.exit("Expected a Node 26 LTS release")
    return tuple(map(int, tag[1:].split(".")))


pin = Path(__file__).with_name("auth-image").read_text().strip()
if not re.fullmatch(r"ghcr.io/markustripp/mstack-auth@sha256:[a-f0-9]{64}", pin):
    sys.exit("Expected an immutable mstack-auth image digest")

if len(sys.argv) == 2:
    service = sys.argv[1]
    ids = docker("ps", "-q", "--filter", "label=uncloud.service.name=" + service).split()
    if len(ids) != 1:
        sys.exit(f"Expected one running {service} container, found {len(ids)}")
    actual = docker("inspect", "-f", "{{.Image}}", ids[0])
    if actual != docker("image", "inspect", "-f", "{{.Id}}", pin):
        sys.exit(f"::error::{service} runs {actual}, expected {pin}")
    current = docker("exec", ids[0], "/proc/1/exe", "--version")
else:
    current = docker("run", "--rm", "--pull=never", "--network=none", "--read-only",
                     "--cap-drop=ALL", "--entrypoint=node", pin, "--version")

print(f"{pin} runs Node {current}")
if version(current) < (26, 15, 1):
    sys.exit("::error::Update Node immediately for CVE-2026-143945")

# Some security fixes have security=false in the distribution index.
with urllib.request.urlopen("https://nodejs.org/dist/index.json", timeout=20) as response:
    latest = max((r["version"] for r in json.load(response)
                  if r["version"].startswith("v26.") and r["lts"]), key=version)
if version(current) < version(latest):
    sys.exit(f"::error::Auth runs Node {current}. Review and deploy {latest}.")
print(f"Current Node 26 LTS release: {latest}")
