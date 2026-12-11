# Private Wander city resources

This directory contains the converted game archive, split as Git blobs for transport; it does not contain source Unity or character archives. It belongs only in the authorized private repository and its licensed audience, including Git history. Do not make this repository public while this material remains in its history.

The private APK workflow (on-demand through .github/apk-build-request on xiaoai/main, or manually triggered) joins the binary parts in numeric order, verifies the pinned SHA-256 and the model manifest, and stages the result outside the working tree before Gradle embeds it. The normal in-game entrance opens the included city without a separate import. Ordinary code pushes do not build APKs. To request a build without using the Actions UI, update .github/apk-build-request on xiaoai/main with a new request identifier. Manual builds remain available. No public resource upload is authorized.
