#!/usr/bin/env python3
"""Embed an explicitly authorized public-distribution Wander pack into normal APKs.
No secrets, private pack download, or automatic publication of user-supplied files.
"""
import argparse
import hashlib
import json
import os
import pathlib
import re
import shutil
import struct
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIST = ROOT / "tools/wander/distribution"
ASSETS = ROOT / "app/src/main/assets/wander"
MARKER = "self-use.marker"  # Existing runtime checks this name; never a license declaration.
BUNDLE = "bundled-private.zip"  # Existing runtime path; bytes here must be redistributable.
MIB = 1024 * 1024
MODEL = re.compile(r"models/[A-Za-z0-9_-]{1,64}\.glb\Z")

def digest(stream):
    h = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        h.update(chunk)
    return h.hexdigest()

def declaration():
    cfg = DIST / "distribution.json"
    source = DIST / "pack.zip"
    if not cfg.exists() and not source.exists():
        return None
    if not cfg.is_file() or not source.is_file():
        raise ValueError("Wander distribution must include both distribution.json and pack.zip")
    d = json.loads(cfg.read_text(encoding="utf-8"))
    if d.get("public_redistribution_authorized") is not True or not str(d.get("license_notice", "")).strip():
        raise ValueError("A documented public redistribution license is required")
    sha = d.get("sha256")
    if not isinstance(sha, str) or not re.fullmatch(r"[a-f0-9]{64}", sha):
        raise ValueError("Expected a pinned lowercase SHA-256")
    with source.open("rb") as f:
        if digest(f) != sha:
            raise ValueError("Wander source SHA-256 mismatch")
    return source, sha

def selected_pack():
    pack = os.environ.get("WANDER_AUTHORIZED_PRIVATE_PACK")
    pin = os.environ.get("WANDER_AUTHORIZED_PRIVATE_SHA256")
    if pack is None and pin is None:
        return declaration()
    if not pack or not pin or not re.fullmatch(r"[a-f0-9]{64}", pin):
        raise ValueError("Private resource archive and pinned SHA-256 are both required")
    source = pathlib.Path(pack).resolve()
    if not source.is_file() or ROOT in source.parents:
        raise ValueError("Private resource archive must be outside the source checkout")
    if os.environ.get("GITHUB_ACTIONS") == "true":
        event_path = os.environ.get("GITHUB_EVENT_PATH")
        repo = os.environ.get("GITHUB_REPOSITORY")
        ref = os.environ.get("GITHUB_REF")
        trigger = os.environ.get("GITHUB_EVENT_NAME")
        allowed = {
            ("jiacimu-droid/lulu1", "refs/heads/game", "workflow_dispatch"),
            ("jiacimu-droid/xiaoai", "refs/heads/main", "workflow_dispatch"),
            ("jiacimu-droid/xiaoai", "refs/heads/main", "push"),
        }
        if not event_path or (repo, ref, trigger) not in allowed:
            raise ValueError("Private assets are restricted to authorized private release branches and events")
        event = json.loads(pathlib.Path(event_path).read_text(encoding="utf-8"))
        repository = event.get("repository", {})
        if repository.get("private") is not True or repository.get("full_name") != repo:
            raise ValueError("Refusing private assets outside the authorized private GitHub repository")
    if (DIST / "distribution.json").exists() or (DIST / "pack.zip").exists():
        raise ValueError("Do not mix private and public distribution declarations")
    with source.open("rb") as f:
        if digest(f) != pin:
            raise ValueError("Private Wander pack SHA-256 mismatch")
    return source, pin

def validate_pack(source):
    with zipfile.ZipFile(source) as z:
        entries = z.infolist()
        if len(entries) > 32:
            raise ValueError("Too many pack entries")
        files = {}
        total = 0
        for i in entries:
            if i.is_dir():
                if i.filename != "models/":
                    raise ValueError("Invalid directory")
                continue
            if i.filename in files or not (i.filename == "manifest.json" or MODEL.fullmatch(i.filename)):
                raise ValueError("Unexpected or duplicate pack entry")
            cap = 128 * 1024 if i.filename == "manifest.json" else 30 * MIB
            if i.file_size > cap or i.flag_bits & 1:
                raise ValueError("Unsupported pack entry size or encryption")
            total += i.file_size
            if total > 100 * MIB:
                raise ValueError("Pack exceeds Android import limit")
            files[i.filename] = i
        if "manifest.json" not in files:
            raise ValueError("Missing manifest.json")
        manifest = json.loads(z.read("manifest.json"))
        if manifest.get("version") != 1:
            raise ValueError("Manifest version unsupported")
        layout = manifest["layout"]
        chunks = layout["chunks"]
        if not 1 <= len(chunks) <= 20 or len(layout["nodes"]) > 512 or len(layout["edges"]) > 1536:
            raise ValueError("Map exceeds runtime limits")
        paths = {c["url"] for c in chunks}
        paths.update(manifest["actors"][role]["url"] for role in ("player", "companion"))
        # Match WanderPackStore.referencedModels: the optional resident roster
        # is exactly four known local GLBs, not arbitrary extra ZIP entries.
        appearance = manifest.get("appearance")
        if isinstance(appearance, dict) and "residents" in appearance:
            residents = appearance["residents"]
            expected = {"xiaohua", "xiaoyan", "ximen", "yeyan"}
            if not isinstance(residents, list) or len(residents) != len(expected):
                raise ValueError("Invalid resident roster")
            for resident in residents:
                if not isinstance(resident, dict):
                    raise ValueError("Invalid resident entry")
                resident_id = resident.get("id")
                url = resident.get("url")
                if (not isinstance(resident_id, str) or resident_id not in expected
                        or url != f"models/resident-{resident_id}.glb" or url in paths):
                    raise ValueError("Invalid resident model identity or path")
                expected.remove(resident_id)
                paths.add(url)
        if set(files) != paths | {"manifest.json"} or not all(MODEL.fullmatch(p) for p in paths):
            raise ValueError("Referenced models do not match the pack")
        for path in paths:
            with z.open(path) as f:
                header = f.read(20)
                if len(header) != 20:
                    raise ValueError("Truncated GLB: " + path)
                magic, version, length, json_len, json_type = struct.unpack("<5I", header)
                if (magic, version, length, json_type) != (0x46546c67, 2, files[path].file_size, 0x4e4f534a):
                    raise ValueError("Invalid GLB header: " + path)
                if not 2 <= json_len <= min(3 * MIB, length - 20):
                    raise ValueError("Invalid GLB JSON chunk: " + path)
                doc = json.loads(f.read(json_len))
                for key in ("buffers", "images"):
                    for item in doc.get(key, []):
                        if "uri" in item or (key == "images" and "bufferView" not in item):
                            raise ValueError("External asset not allowed: " + path)
                if set(doc.get("extensionsRequired", [])) - {"KHR_materials_unlit", "KHR_texture_transform"}:
                    raise ValueError("Unsupported GLB extension: " + path)
                # Read to end to check ZIP CRC without retaining the mesh in RAM.
                while f.read(1024 * 1024):
                    pass

def prepare():
    d = selected_pack()
    ASSETS.mkdir(parents=True, exist_ok=True)
    if d is None:
        # Never silently package an untracked, private local pack in the public CI.
        if (ASSETS / BUNDLE).exists() or (ASSETS / MARKER).exists():
            raise ValueError("Undeclared Wander bundle found; refusing public build")
        print("Wander: no authorized public pack configured; APK retains installed resources.")
        return
    source, sha = d
    validate_pack(source)
    tmp = ASSETS / (BUNDLE + ".tmp")
    try:
        shutil.copyfile(source, tmp)
        tmp.replace(ASSETS / BUNDLE)
        (ASSETS / MARKER).write_text(sha + "\n", encoding="ascii")
    finally:
        tmp.unlink(missing_ok=True)
    print("Wander: verified authorized pack staged for APK:", sha)

def verify(apk):
    d = selected_pack()
    with zipfile.ZipFile(apk) as z:
        paths = set(z.namelist())
        for name in ("index.html", "play.js"):
            if "assets/wander/" + name not in paths:
                raise ValueError("Missing Wander game runtime: " + name)
        marker = "assets/wander/" + MARKER
        bundle = "assets/wander/" + BUNDLE
        if d is None:
            if marker in paths or bundle in paths:
                raise ValueError("Undeclared Wander pack in public APK")
            print("Wander APK: game runtime present; no built-in public resource pack.")
        else:
            if marker not in paths or bundle not in paths:
                raise ValueError("Configured Wander pack missing from APK")
            if z.read(marker).decode("ascii").strip() != d[1]:
                raise ValueError("APK marker mismatch")
            with z.open(bundle) as f:
                if digest(f) != d[1]:
                    raise ValueError("APK pack digest mismatch")
            print("Wander APK: built-in resource pack present and SHA-256 verified.")

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--verify-apk", type=pathlib.Path)
    args = p.parse_args()
    if args.verify_apk:
        verify(args.verify_apk)
    else:
        prepare()
