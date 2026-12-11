# Private Wander city resources

This directory contains the converted game archive, split as Git blobs for transport; it does not contain source Unity or character archives. It belongs only in the authorized private repository and its licensed audience, including Git history. Do not make this repository public while this material remains in its history.

The private APK workflow (automatic on pushes to xiaoai/main, or manually triggered) joins the binary parts in numeric order, verifies the pinned SHA-256 and the model manifest, and stages the result outside the working tree before Gradle embeds it. The normal in-game entrance opens the included city without a separate import. Automatic APK builds are limited to the private xiaoai/main branch; manual builds remain available. No public resource upload is authorized.
