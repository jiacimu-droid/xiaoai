#!/usr/bin/env python3
"""Public-resource authorization regression: no real art or external access."""
import importlib.util
import hashlib
import contextlib
import io
import os
import json
import pathlib
import tempfile
import unittest
from unittest.mock import patch

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("public_ci", HERE / "public-embedded-ci.py")
public = importlib.util.module_from_spec(spec)
spec.loader.exec_module(public)

class PublicEmbeddedPolicyTest(unittest.TestCase):
    def test_permission_and_hashes(self):
        declared = json.loads(public.AUTH.read_text())
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            auth = root / "auth.json"
            (root / "pack.sha256").write_text(declared["city_sha256"])
            (root / "parts.count").write_text(str(declared["city_parts"]))
            auth.write_text(json.dumps(declared))
            self.assertEqual(public.validate_authorization(auth, root), declared)
            for change in ({"public_redistribution_authorized":False}, {"license_notice":""},
                           {"city_sha256":"0"*64}, {"casual_sha256":"0"*64},
                           {"hashira_sha256":"0"*64}, {"city_parts":22}, {"city_parts":True}):
                with self.subTest(change=change):
                    auth.write_text(json.dumps({**declared, **change}))
                    with self.assertRaises(ValueError):
                        public.validate_authorization(auth, root)
            auth.write_text(json.dumps(declared))
            (root / "pack.sha256").write_text("0"*64)
            with self.assertRaises(ValueError):
                public.validate_authorization(auth, root)
    def test_stage_assembles_in_order_and_requires_both_assets(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            store = root / "private"
            store.mkdir()
            (store / "part-00").write_bytes(b"first")
            (store / "part-01").write_bytes(b"second")
            asset = root / "avatars.zip"
            d = {"city_parts": 2, "city_sha256": hashlib.sha256(b"firstsecond").hexdigest(),
                 "license_notice":"fixture permission"}
            def convert(base, outfit, target):
                self.assertEqual(base.read_bytes(), b"firstsecond")
                target.write_bytes(b"fixture complete city")
            def stage_avatar(source, target):
                self.assertIsNone(target)
                self.assertEqual(source.read(), b"fixture nine avatars")
                asset.write_bytes(b"fixture nine avatars")
            with patch.object(public, "DIST", root), patch.object(public, "SOURCE", store), patch.object(public, "live_guard", return_value=d), patch.object(public.wardrobe, "prepare", side_effect=convert), patch.object(public.wander, "prepare") as prepare, patch.object(public.hashira, "ASSET", asset), patch.object(public.hashira, "open_source", return_value=contextlib.nullcontext(io.BytesIO(b"fixture nine avatars"))), patch.object(public.hashira, "verify_or_stage", side_effect=stage_avatar), patch.dict(os.environ, {}, clear=True):
                public.stage()
                config = json.loads((root / "distribution.json").read_text())
                self.assertEqual(config["sha256"], hashlib.sha256(b"fixture complete city").hexdigest())
                self.assertTrue(config["public_redistribution_authorized"])
                self.assertTrue(asset.is_file())
                prepare.assert_called_once()
                # A second attempt or a missing source must not silently produce a partial pack.
                with self.assertRaises(ValueError):
                    public.stage()
                (root / "pack.zip").unlink()
                (root / "distribution.json").unlink()
                (store / "part-01").unlink()
                with self.assertRaises(ValueError):
                    public.stage()

    def test_public_verify_requires_both_sources(self):
        with patch.object(public, "live_guard"), patch.object(public.wander, "declaration", return_value=None):
            with self.assertRaises(ValueError):
                public.verify(pathlib.Path("synthetic.apk"))
        with patch.object(public, "live_guard"), patch.object(public.wander, "declaration", return_value=("fixture","pin")), patch.object(public.wander, "verify"), patch.object(public.hashira, "open_source", return_value=contextlib.nullcontext(None)):
            with self.assertRaises(ValueError):
                public.verify(pathlib.Path("synthetic.apk"))

if __name__ == "__main__":
    unittest.main()
