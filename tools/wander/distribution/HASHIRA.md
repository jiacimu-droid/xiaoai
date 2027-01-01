# Hashira avatar catalog

The approved source asset is the user-provided 鬼杀队九柱 ZIP. The converted archive uses the source XPS meshes, original joint locations/weights, and primary diffuse textures (up to 1024px). Duplicate outline shells were omitted; idle/walk/run are newly generated baseline clips and not original motion capture. The runtime uses a separately calibrated walk and run for Sanemi on this hierarchy. His idle and the other roster members continue using the archive clips. This roster is separate from the city archive. Specialized calibrated handhold, seating and cup animations remain available with the original avatars, not the newly imported rigs.

The exact converted `hashira-avatars.zip` is stored as eleven parts in `tools/wander/distribution/hashira-private/` on this private branch. CI reconstructs and checks the complete archive before embedding it. For local development without the parts, the exact archive can instead be placed at `tools/wander/distribution/hashira-avatars.zip`.
Expected SHA-256: `f032e32a7dadae41f0136acd723973252444926bb3276473e6a39a3f1ea8dd4e`.
Archive size: 16,292,063 bytes. The private release workflow will validate it, include it in the ordinary APK and verify the APK copy. Alternatively the same ZIP is supported by the in-app nine-avatar importer. No external URL is loaded. The original city, avatar models, character identities and diary saves are preserved.

The actual signed Android build and physical-device tests are separate from this archive check.

Public XiaoAi distribution of the exact archive above was confirmed by the repository owner on 2027-01-01, alongside the city/model pack. The public CI requires all nine entries and the pinned full archive hash; no permission is inferred for replacement archives.
