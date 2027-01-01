#!/usr/bin/env python3
"""Build exactly the resource versions explicitly approved for public release."""
import argparse
import importlib.util
import json
import os
import pathlib
import shutil
import subprocess
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
DIST = HERE / "distribution"
SOURCE = DIST / "private"
AUTH = DIST / "embedded-public-authorization.json"

def load(name, file):
    spec = importlib.util.spec_from_file_location(name, HERE / file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

wander = load("wander_distribution", "prepare_distribution.py")
wardrobe = load("wander_wardrobe", "private-casual-pack.py")
hashira = load("hashira_distribution", "hashira-avatar-ci.py")

def validate_authorization(path=AUTH, store=SOURCE):
    d = json.loads(path.read_text(encoding="utf-8"))
    if d.get("public_redistribution_authorized") is not True or not str(d.get("license_notice", "")).strip():
        raise ValueError("Explicit documented public redistribution authorization is required")
    if (d.get("city_sha256") != wardrobe.BASE_SHA256
            or d.get("casual_sha256") != wardrobe.CASUAL_SHA256
            or d.get("hashira_sha256") != hashira.PIN
            or type(d.get("city_parts")) is not int
            or not 1 <= d["city_parts"] <= 60):
        raise ValueError("Public authorization does not cover the current resource versions")
    if ((store / "pack.sha256").read_text().strip() != d["city_sha256"]
            or (store / "parts.count").read_text().strip() != str(d["city_parts"])):
        raise ValueError("Resource manifest differs from the authorized version")
    return d

def live_guard():
    subprocess.run(["bash", str(HERE / "release-mode.sh"), "public"], check=True)
    return validate_authorization()

def stage():
    d = live_guard()
    # Never coexist with an independently declared pack or a private staging environment.
    if any(os.environ.get(key) is not None for key in
            ("WANDER_AUTHORIZED_PRIVATE_PACK", "WANDER_AUTHORIZED_PRIVATE_SHA256")):
        raise ValueError("Private staging and public staging must not be mixed")
    pack, declaration = DIST / "pack.zip", DIST / "distribution.json"
    if pack.exists() or declaration.exists():
        raise ValueError("Ambiguous public resource source")
    expected = [SOURCE / f"part-{i:02d}" for i in range(d["city_parts"])]
    if sorted(SOURCE.glob("part-*")) != expected or any(not p.is_file() or p.is_symlink() for p in expected):
        raise ValueError("Incomplete or ambiguous city archive parts")
    with tempfile.TemporaryDirectory(dir=os.environ.get("RUNNER_TEMP")) as tmp:
        base = pathlib.Path(tmp) / "city.zip"
        with base.open("xb") as out:
            for p in expected:
                with p.open("rb") as src:
                    shutil.copyfileobj(src, out)
        with base.open("rb") as f:
            if wander.digest(f) != d["city_sha256"]:
                raise ValueError("Publicly authorized city hash mismatch")
        wardrobe.prepare(base, SOURCE / "casual.glb.gz", pack)
    # The fitted pack archive can vary in ZIP timestamps, but the source bytes and
    # wardrobe conversion were already pinned and checked before final validation.
    with pack.open("rb") as f:
        final_sha = wander.digest(f)
    declaration.write_text(json.dumps({
        "public_redistribution_authorized": True,
        "license_notice": d["license_notice"],
        "sha256": final_sha,
    }, indent=2) + "\n", encoding="utf-8")
    wander.prepare()
    with hashira.open_source() as src:
        if src is None:
            raise ValueError("Required nine-avatar archive missing")
        hashira.verify_or_stage(src, None)
    if not hashira.ASSET.is_file():
        raise ValueError("Required nine-avatar archive was not staged")
    print("Public build: city with fitted wardrobe and all nine avatars staged.")

def verify(apk):
    live_guard()
    if wander.declaration() is None:
        raise ValueError("Required public city pack not staged")
    wander.verify(apk)
    with hashira.open_source() as src:
        if src is None:
            raise ValueError("Required nine-avatar source missing")
        hashira.verify_or_stage(src, apk)
    print("Public full APK: authorized city and all nine avatars verified.")

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("operation", choices=("stage", "guard", "verify"))
    p.add_argument("--apk", type=pathlib.Path)
    args = p.parse_args()
    if args.operation == "stage":
        stage()
    elif args.operation == "verify":
        if args.apk is None:
            p.error("--apk is required for verify")
        verify(args.apk)
    else:
        live_guard()
