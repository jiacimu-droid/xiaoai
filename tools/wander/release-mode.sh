#!/usr/bin/env bash
# Determine XiaoAi's authorized build mode. This never authorizes a private pack
# for public redistribution; private staging retains its independent guards.
set -euo pipefail
case "${GITHUB_REPOSITORY-}:${GITHUB_REF_NAME-}:${GITHUB_EVENT_NAME-}" in
  jiacimu-droid/xiaoai:main:workflow_dispatch|jiacimu-droid/xiaoai:main:push) ;;
  *) echo "::error::Unauthorized XiaoAi release ref or event" >&2; exit 1 ;;
esac
[[ "${GITHUB_REF-}" == refs/heads/main ]]
visibility="$(gh api "repos/$GITHUB_REPOSITORY" --jq '.visibility')"
case "$visibility" in public|private) ;; *) exit 1 ;; esac
python3 - "$visibility" <<'PY'
import json, os, sys
with open(os.environ["GITHUB_EVENT_PATH"], encoding="utf-8") as f:
    repository = json.load(f)["repository"]
if (repository.get("full_name") != os.environ["GITHUB_REPOSITORY"]
        or repository.get("private") is not (sys.argv[1] == "private")):
    raise SystemExit("Repository visibility changed or event identity mismatch")
PY
if [[ "${1-}" != "" && "$visibility" != "$1" ]]; then
  echo "::error::XiaoAi build mode changed; refusing publication." >&2
  exit 1
fi
printf '%s\n' "$visibility"
