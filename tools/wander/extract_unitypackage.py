#!/usr/bin/env python3
"""Extract original Unity project assets, preserving GUID meta files.
Run locally in a private workspace. Does NOT export Unity scene placement or shaders.
Never commit extracted paid/third-party assets to a public repository.
"""
import argparse
import collections
import json
import pathlib
import shutil
import tarfile
import tempfile

def safe_path(raw):
    raw = raw.decode("utf-8-sig").strip("\x00\r\n")
    p = pathlib.PurePosixPath(raw)
    if (not p.parts or p.is_absolute() or "\\" in raw or ":" in raw
            or any(x in (".", "..") for x in p.parts)
            or p.parts[0] not in ("Assets", "Packages", "ProjectSettings")):
        raise ValueError("Unsupported or unsafe Unity asset path: " + repr(raw))
    return p

def extract_package(package, output):
    output = pathlib.Path(output).resolve()
    if output.exists():
        raise FileExistsError("Choose a new output directory")
    output.parent.mkdir(parents=True, exist_ok=True)
    counts = collections.Counter()
    records = []
    with tempfile.TemporaryDirectory(dir=output.parent, prefix=".wander-") as temp:
        stage = pathlib.Path(temp) / "project"
        stage.mkdir()
        with tarfile.open(package, "r:*") as archive:
            groups = collections.defaultdict(dict)
            for member in archive.getmembers():
                p = pathlib.PurePosixPath(member.name)
                if (member.isfile() and len(p.parts) == 2 and len(p.parts[0]) == 32
                        and all(c in "0123456789abcdefABCDEF" for c in p.parts[0])
                        and p.parts[1] in ("pathname", "asset", "asset.meta")):
                    group = groups[p.parts[0]]
                    if p.parts[1] in group:
                        raise ValueError("Duplicate archive member: " + member.name)
                    group[p.parts[1]] = member
            if not groups:
                raise ValueError("No Unity asset groups found")
            seen = set()
            for guid, group in sorted(groups.items()):
                if "pathname" not in group:
                    continue
                if group["pathname"].size > 16384:
                    raise ValueError("Oversized pathname")
                with archive.extractfile(group["pathname"]) as f:
                    rel = safe_path(f.read())
                key = str(rel).casefold()
                if key in seen:
                    raise ValueError("Duplicate Unity path: " + str(rel))
                seen.add(key)
                target = stage.joinpath(*rel.parts)
                size = 0
                if "asset" in group:
                    target.parent.mkdir(parents=True, exist_ok=True)
                    with archive.extractfile(group["asset"]) as src, target.open("xb") as dst:
                        shutil.copyfileobj(src, dst, 1024 * 1024)
                    size = group["asset"].size
                    counts[rel.suffix.lower() or "(no extension)"] += 1
                else:
                    target.mkdir(parents=True, exist_ok=True)
                if "asset.meta" in group:
                    meta = target.with_name(target.name + ".meta")
                    with archive.extractfile(group["asset.meta"]) as src, meta.open("xb") as dst:
                        shutil.copyfileobj(src, dst, 1024 * 1024)
                records.append({"guid": guid, "path": str(rel), "bytes": size})
        report = {"source": pathlib.Path(package).name, "asset_count": len(records),
                  "types": dict(sorted(counts.items())), "assets": records,
                  "scene_placement_exported": False}
        (stage / "wander-inventory.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        stage.rename(output)
    print(json.dumps({"output": str(output), "asset_count": len(records), "types": dict(counts)}, ensure_ascii=False))

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("package", help="Path to original .unitypackage")
    p.add_argument("output", help="New PRIVATE directory for extracted Unity project assets")
    args = p.parse_args()
    extract_package(args.package, args.output)
