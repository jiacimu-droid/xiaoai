#!/usr/bin/env python3
"""Only stage the exact privately approved, converted nine-avatar archive."""
import argparse
import hashlib
import pathlib
import shutil
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
SOURCE = ROOT / "tools/wander/distribution/hashira-avatars.zip"
ASSET = ROOT / "app/src/main/assets/wander/hashira-avatars.zip"
MEMBER = "assets/wander/hashira-avatars.zip"
PIN = "f032e32a7dadae41f0136acd723973252444926bb3276473e6a39a3f1ea8dd4e"
IDS = ("sanemi","obanai","tengen","giyu","gyomei","muichiro","kyojuro","mitsuri","shinobu")

def digest(stream):
    md = hashlib.sha256()
    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
        md.update(chunk)
    return md.hexdigest()

def check_source():
    with SOURCE.open("rb") as stream:
        if digest(stream) != PIN:
            raise SystemExit("Unexpected Hashira archive digest")
    with zipfile.ZipFile(SOURCE) as z:
        required = {"catalog.json"} | {"models/"+i+".glb" for i in IDS}
        if len(z.namelist()) != len(required) or set(z.namelist()) != required or z.testzip():
            raise SystemExit("Invalid nine-avatar archive")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify-apk", type=pathlib.Path)
    args = parser.parse_args()
    if SOURCE.is_file():
        check_source()
        if args.verify_apk:
            with zipfile.ZipFile(args.verify_apk) as z, z.open(MEMBER) as stream:
                if digest(stream) != PIN:
                    raise SystemExit("APK avatar archive digest mismatch")
            print("Hashira: all nine avatar assets embedded and verified.")
        else:
            ASSET.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(SOURCE, ASSET)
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
