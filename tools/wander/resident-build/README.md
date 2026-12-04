# Private Wander residents

The supplied selected-residents FBX and PNG files are the four source models. They aren't stored here. The original models and animations are only used in the private game bundle. The player and original companion assets do not change.

1. Extract the provided package to a local `juese` folder. Run `blender -b -P convert.py -- /path/to/juese converted` with Blender 4.3.2.
2. Run `python3 normalize-clip.py converted/{xiaohua,xiaoyan,ximen,yeyan}.glb` to give the four original idle clips the same runtime name.
3. Run `python3 pack-residents.py original-v21.zip converted placements.json v22.zip`. Keep its unchanged leading parts and replace the emitted tail, checksum and count files in the existing private distribution directory.

This derives the regular, textured, skinned models and calibrated standing spots; it does not ship the FBX effect attachments. The pack script checks the native 100 MiB extraction ceiling and preserves every original city and player/companion GLB byte-for-byte. Build APKs only through the established manual release workflow.
