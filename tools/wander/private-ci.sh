#!/usr/bin/env bash
set -euo pipefail
case "${GITHUB_REPOSITORY-}:${GITHUB_REF_NAME-}:${GITHUB_EVENT_NAME-}" in
  jiacimu-droid/lulu1:game:workflow_dispatch|jiacimu-droid/xiaoai:main:workflow_dispatch|jiacimu-droid/xiaoai:main:push) ;;
  *) echo "::error::Private Wander is limited to the existing authorized release branches."; exit 1 ;;
esac
# Only an actual branch ref may publish the private pack; never tags or PR refs.
[[ "${GITHUB_REF-}" == "refs/heads/${GITHUB_REF_NAME-}" ]]
# Repo visibility is checked live, not just using the event's start-time snapshot.
[[ "$(gh api "repos/$GITHUB_REPOSITORY" --jq '.private == true and .visibility == "private"')" == true ]]
case "${1-}" in
  guard) exit 0 ;;
  stage)
    store="tools/wander/distribution/private"
    IFS= read -r fixed_pin < "$store/pack.sha256"
    [[ "$fixed_pin" =~ ^[a-f0-9]{64}$ ]]
    [[ -z "${WANDER_PACK_PIN-}" || "$WANDER_PACK_PIN" == "$fixed_pin" ]]
    IFS= read -r count < "$store/parts.count"
    [[ "$count" =~ ^[1-9][0-9]?$ && "$count" -le 60 ]]
    shopt -s nullglob
    parts=("$store"/part-*)
    [[ "${#parts[@]}" -eq "$count" ]]
    umask 077
    staging="$(mktemp -d "$RUNNER_TEMP/wander.XXXXXX")"
    for ((i=0; i<count; i++)); do
      printf -v suffix '%02d' "$i"
      [[ -f "$store/part-$suffix" && ! -L "$store/part-$suffix" ]]
      cat "$store/part-$suffix"
    done > "$staging/city-pack.zip"
    # Only the authorized private release workflow may assemble the independent fitted mesh.
    python3 tools/wander/private-casual-pack.py "$staging/city-pack.zip" \
      "$store/casual.glb.gz" "$staging/city-pack-with-wardrobe.zip"
    export WANDER_AUTHORIZED_PRIVATE_PACK="$staging/city-pack-with-wardrobe.zip"
    WANDER_AUTHORIZED_PRIVATE_SHA256="$(sha256sum "$WANDER_AUTHORIZED_PRIVATE_PACK" | cut -d ' ' -f 1)"
    export WANDER_AUTHORIZED_PRIVATE_SHA256
    python3 tools/wander/prepare_distribution.py
    printf '%s\n' "WANDER_AUTHORIZED_PRIVATE_PACK=$WANDER_AUTHORIZED_PRIVATE_PACK" \
      "WANDER_AUTHORIZED_PRIVATE_SHA256=$WANDER_AUTHORIZED_PRIVATE_SHA256" >> "$GITHUB_ENV"
    ;;
  *) exit 2 ;;
esac

