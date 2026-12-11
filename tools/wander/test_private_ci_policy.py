#!/usr/bin/env python3
"""Check both private-release authorization layers without accessing real assets."""
import hashlib
import importlib.util
import json
import os
import pathlib
import subprocess
import tempfile
import unittest
from unittest.mock import patch

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("prepare_distribution", HERE / "prepare_distribution.py")
prepare = importlib.util.module_from_spec(spec)
spec.loader.exec_module(prepare)

class PrivateReleasePolicyTest(unittest.TestCase):
    def test_events_and_visibility(self):
        cases = [
            ("jiacimu-droid/xiaoai", "main", "refs/heads/main", "push", True, True),
            ("jiacimu-droid/xiaoai", "main", "refs/heads/main", "workflow_dispatch", True, True),
            ("jiacimu-droid/lulu1", "game", "refs/heads/game", "workflow_dispatch", True, True),
            ("jiacimu-droid/lulu1", "game", "refs/heads/game", "push", True, False),
            ("jiacimu-droid/xiaoai", "main", "refs/heads/main", "pull_request", True, False),
            ("jiacimu-droid/xiaoai", "main", "refs/heads/main", "push", False, False),
            ("jiacimu-droid/xiaoai", "dev", "refs/heads/dev", "push", True, False),
            ("jiacimu-droid/xiaoai", "main", "refs/tags/main", "push", True, False),
            ("other/xiaoai", "main", "refs/heads/main", "push", True, False),
        ]
        with tempfile.TemporaryDirectory() as directory:
            root = pathlib.Path(directory)
            fake_gh = root / "gh"
            fake_gh.write_text('#!/bin/sh\nprintf "%s\\n" "$MOCK_PRIVATE"\n', encoding="utf-8")
            fake_gh.chmod(0o700)
            pack = root / "dummy.zip"
            pack.write_bytes(b"policy fixture, not a resource archive")
            pin = hashlib.sha256(pack.read_bytes()).hexdigest()
            event_file = root / "event.json"
            for repo, branch, ref, trigger, private, allowed in cases:
                with self.subTest(repo=repo, ref=ref, trigger=trigger, private=private):
                    event_file.write_text(json.dumps({"repository": {"private": private, "full_name": repo}}))
                    env = dict(os.environ, GITHUB_ACTIONS="true", GITHUB_REPOSITORY=repo,
                        GITHUB_REF_NAME=branch, GITHUB_REF=ref, GITHUB_EVENT_NAME=trigger,
                        GITHUB_EVENT_PATH=str(event_file), MOCK_PRIVATE=str(private).lower(),
                        WANDER_AUTHORIZED_PRIVATE_PACK=str(pack), WANDER_AUTHORIZED_PRIVATE_SHA256=pin,
                        PATH=str(root) + os.pathsep + os.environ["PATH"])
                    result = subprocess.run(["bash", str(HERE / "private-ci.sh"), "guard"],
                        env=env, capture_output=True, text=True)
                    self.assertEqual(result.returncode == 0, allowed, result.stderr)
                    with patch.dict(os.environ, env, clear=True), patch.object(prepare, "DIST", root):
                        if allowed:
                            self.assertEqual(prepare.selected_pack(), (pack, pin))
                        else:
                            with self.assertRaises(ValueError):
                                prepare.selected_pack()

if __name__ == "__main__":
    unittest.main()
