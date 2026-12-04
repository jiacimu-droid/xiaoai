#!/usr/bin/env bash
set -euo pipefail
case "${GITHUB_REPOSITORY-}:${GITHUB_REF_NAME-}:${GITHUB_EVENT_NAME-}" in
  jiacimu-droid/lulu1:game:workflow_dispatch|jiacimu-droid/xiaoai:main:workflow_dispatch) ;;
  *) echo "::error::Private Wander is limited to the existing authorized release branches."; exit 1 ;;
esac
# Repo visibility is checked live, not just using the event's start-time snapshot.
[[ "$(gh api "repos/$GITHUB_REPOSITORY" --jq '.private == true and .visibility == "private"')" == true ]]
case "${1-}" in
  guard) exit 0 ;;
  stage)
    [[ "${WANDER_PACK_PIN-}" =~ ^[a-f0-9]{64}$ ]]
    umask 077
    staging="$(mktemp -d "$RUNNER_TEMP/wander.XXXXXX")"
    gh release download wander-assets-private --repo "$GITHUB_REPOSITORY" \
      --pattern city-pack.zip --dir "$staging"
    export WANDER_AUTHORIZED_PRIVATE_PACK="$staging/city-pack.zip"
    export WANDER_AUTHORIZED_PRIVATE_SHA256="$WANDER_PACK_PIN"
    python3 tools/wander/prepare_distribution.py
    printf '%s\n' "WANDER_AUTHORIZED_PRIVATE_PACK=$WANDER_AUTHORIZED_PRIVATE_PACK" \
      "WANDER_AUTHORIZED_PRIVATE_SHA256=$WANDER_AUTHORIZED_PRIVATE_SHA256" >> "$GITHUB_ENV"
    ;;
  *) exit 2 ;;
esac
