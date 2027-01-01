#!/usr/bin/env python3
"""Test public/private build authorization without real assets or network calls."""
import json
import os
import pathlib
import subprocess
import tempfile
import unittest
import zipfile
from unittest.mock import patch
import importlib.util

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("prepare_distribution", HERE / "prepare_distribution.py")
prepare = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prepare)

class ReleaseModeTest(unittest.TestCase):
    def test_mode_and_guard(self):
        scenarios = [
            ("public", False, "push", "main", "refs/heads/main", "jiacimu-droid/xiaoai", "", True),
            ("public", False, "workflow_dispatch", "main", "refs/heads/main", "jiacimu-droid/xiaoai", "public", True),
            ("private", True, "push", "main", "refs/heads/main", "jiacimu-droid/xiaoai", "private", True),
            ("public", True, "push", "main", "refs/heads/main", "jiacimu-droid/xiaoai", "", False),
            ("private", False, "push", "main", "refs/heads/main", "jiacimu-droid/xiaoai", "", False),
            ("public", False, "push", "main", "refs/heads/main", "jiacimu-droid/xiaoai", "private", False),
            ("public", False, "pull_request", "main", "refs/heads/main", "jiacimu-droid/xiaoai", "", False),
            ("public", False, "push", "main", "refs/tags/main", "jiacimu-droid/xiaoai", "", False),
            ("public", False, "push", "dev", "refs/heads/dev", "jiacimu-droid/xiaoai", "", False),
            ("public", False, "push", "main", "refs/heads/main", "other/xiaoai", "", False),
            ("internal", False, "push", "main", "refs/heads/main", "jiacimu-droid/xiaoai", "", False),
        ]
        with tempfile.TemporaryDirectory() as d:
            root = pathlib.Path(d)
            gh = root / "gh"
            gh.write_text('#!/bin/sh\nprintf "%s\\n" "$MOCK_VISIBILITY"\n')
            gh.chmod(0o700)
            event = root / "event.json"
            for visibility, private, trigger, branch, ref, repo, expected, allowed in scenarios:
                with self.subTest(visibility=visibility, private=private, trigger=trigger, ref=ref, expected=expected):
                    event.write_text(json.dumps({"repository": {"private": private, "full_name": repo}}))
                    env = dict(os.environ, GITHUB_EVENT_PATH=str(event), GITHUB_REPOSITORY=repo,
                        GITHUB_REF_NAME=branch, GITHUB_REF=ref, GITHUB_EVENT_NAME=trigger,
                        MOCK_VISIBILITY=visibility, PATH=str(root)+os.pathsep+os.environ["PATH"])
                    r = subprocess.run(["bash", str(HERE / "release-mode.sh"), expected],
                        env=env, text=True, capture_output=True)
                    self.assertEqual(r.returncode == 0, allowed, r.stderr)
                    if allowed:
                        self.assertEqual(r.stdout.strip(), visibility)
    def test_public_apk_fails_if_undeclared_private_bundle_present(self):
        with tempfile.TemporaryDirectory() as d:
            root = pathlib.Path(d)
            dist = root / "distribution"
            dist.mkdir()
            apk = root / "synthetic.apk"
            with patch.dict(os.environ, {}, clear=True), patch.object(prepare, "DIST", dist):
                with zipfile.ZipFile(apk, "w") as z:
                    z.writestr("assets/wander/index.html", "synthetic")
                    z.writestr("assets/wander/play.js", "synthetic")
                prepare.verify(apk)
                with zipfile.ZipFile(apk, "a") as z:
                    z.writestr("assets/wander/bundled-private.zip", "synthetic private archive")
                with self.assertRaises(ValueError):
                    prepare.verify(apk)

if __name__ == "__main__":
    unittest.main()
