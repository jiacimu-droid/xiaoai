# Wander normal-release resource integration

The ordinary GitHub APK build now checks for an authorized, redistributable resource pack at this exact location:
`tools/wander/distribution/pack.zip`.

Place a matching `distribution.json` beside it with the keys:
- `public_redistribution_authorized`: true only after confirming all included models, textures, animations and other resources may be distributed in the public APK.
- `license_notice`: actual attribution/license evidence, not a placeholder.
- `sha256`: lowercase SHA-256 of pack.zip.

Both files must be committed together only if redistribution is permitted. The existing private/self-use package from the user's library must not be uploaded to public GitHub solely because it can be embedded in an APK.

The CI validates the archive and embeds it into the existing Wander runtime path, then verifies the signed APK contains exactly that pack. Without a declaration, existing public builds remain ordinary builds and the script explicitly reports that no built-in pack was included. A configured but invalid/missing pack fails instead of silently producing an incomplete APK.

The already installed private and local slots and game saves are unaffected. This change only implements the build integration; it does not add an actual model archive or certify the license of prior resources.
