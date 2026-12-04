# Private Wander city resources

This directory contains the converted game archive, split as Git blobs for transport; it does not contain source Unity or character archives. It belongs only in the authorized private repository and its licensed audience, including Git history. Do not make this repository public while this material remains in its history.

The private, manually triggered APK workflow joins the binary parts in numeric order, verifies the pinned SHA-256 and the model manifest, and stages the result outside the working tree before Gradle embeds it. The normal in-game entrance opens the included city without a separate import. There is no automatic APK build or public resource upload.
