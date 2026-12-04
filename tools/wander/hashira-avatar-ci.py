#!/usr/bin/env python3
"""Only stage the exact privately approved, converted nine-avatar archive."""
import argparse
import hashlib
import pathlib
import shutil
import tempfile
from contextlib import contextmanager
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
SOURCE = ROOT / "tools/wander/distribution/hashira-avatars.zip"
PARTS = SOURCE.with_name("hashira-private")
PART_COUNT = 11
PART_BYTES = 1_572_864
PACK_BYTES = 16_292_063
ASSET = ROOT / "app/src/main/assets/wander/hashira-avatars.zip"
MEMBER = "assets/wander/hashira-avatars.zip"
PIN = "f032e32a7dadae41f0136acd723973252444926bb3276473e6a39a3f1ea8dd4e"
IDS = ("sanemi","obanai","tengen","giyu","gyomei","muichiro","kyojuro","mitsuri","shinobu")

def digest(stream):
    md = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        md.update(chunk)
    return md.hexdigest()

@contextmanager
def open_source():
    """Reassemble checked-in private shards; never fall back on partial data."""
    if not PARTS.exists():
        if SOURCE.is_file():
            with SOURCE.open("rb") as stream:
                yield stream
        else:
            yield None
        return
    if SOURCE.exists() or not PARTS.is_dir() or PARTS.is_symlink():
        raise SystemExit("Ambiguous Hashira archive sources")
    expected = [PARTS / f"part-{i:02d}" for i in range(PART_COUNT)]
    if sorted(PARTS.iterdir()) != expected:
        raise SystemExit("Incomplete Hashira archive parts")
    with tempfile.TemporaryFile() as stream:
        for i, path in enumerate(expected):
            size = min(PART_BYTES, PACK_BYTES - i * PART_BYTES)
            if path.is_symlink() or not path.is_file() or path.stat().st_size != size:
                raise SystemExit(f"Invalid Hashira archive part {path.name}")
            with path.open("rb") as part:
                shutil.copyfileobj(part, stream)
        stream.seek(0)
        yield stream

def check_source(stream):
    if digest(stream) != PIN:
        raise SystemExit("Unexpected Hashira archive digest")
    stream.seek(0)
    with zipfile.ZipFile(stream) as z:
        required = {"catalog.json"} | {"models/"+i+".glb" for i in IDS}
        if len(z.namelist()) != len(required) or set(z.namelist()) != required or z.testzip():
            raise SystemExit("Invalid nine-avatar archive")
    stream.seek(0)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify-apk", type=pathlib.Path)
    args = parser.parse_args()
    with open_source() as source:
        verify_or_stage(source, args.verify_apk)

def verify_or_stage(source, verify_apk):
    if source is not None:
        check_source(source)
        if verify_apk:
            with zipfile.ZipFile(verify_apk) as z, z.open(MEMBER) as embedded:
                if digest(embedded) != PIN:
                    raise SystemExit("APK avatar archive digest mismatch")
            print("Hashira: all nine avatar assets embedded and verified.")
        else:
            ASSET.parent.mkdir(parents=True, exist_ok=True)
            with ASSET.open("wb") as out:
                shutil.copyfileobj(source, out)
            print("Hashira: verified nine-avatar archive staged.")
    elif args.verify_apk:
        with zipfile.ZipFile(args.verify_apk) as z:
            if MEMBER in z.namelist():
                raise SystemExit("Undeclared Hashira archive embedded")
        print("Hashira: optional archive not yet uploaded; original city pack unaffected.")
    elif ASSET.exists():
        raise SystemExit("Undeclared avatar archive in app assets")
    else:
        print("Hashira: optional archive not yet uploaded; local roster import remains available.")

if __name__ == "__main__":
    main()
