#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mode="${1:-unsigned}"
out="$PWD/dist/ios"
derived="$PWD/ios-build-$mode"
mkdir -p "$out"
args=(-project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -derivedDataPath "$derived" "CURRENT_PROJECT_VERSION=${GITHUB_RUN_NUMBER:-1}")
case "$mode" in
  unsigned)
    xcodebuild "${args[@]}" CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
    name=XiaoAi-iOS-unsigned.ipa
    ;;
  signed)
    : "${IOS_TEAM_ID:?Missing team ID}"
    : "${IOS_PROFILE_NAME:?Missing provisioning profile name}"
    : "${IOS_SIGN_IDENTITY:?Missing signing identity}"
    xcodebuild "${args[@]}" CODE_SIGN_STYLE=Manual "DEVELOPMENT_TEAM=$IOS_TEAM_ID" "PROVISIONING_PROFILE_SPECIFIER=$IOS_PROFILE_NAME" "CODE_SIGN_IDENTITY=$IOS_SIGN_IDENTITY" build
    name=XiaoAi-iOS-signed.ipa
    ;;
  *) echo 'Unknown packaging mode' >&2; exit 1;;
esac
app="$derived/Build/Products/Release-iphoneos/App.app"
test -d "$app"
test -s "$app/public/index.html"
test -s "$app/public/js/core.js"
test -s "$app/public/js/ayi2.js"
test ! -e "$app/public/phone-bridge.js"
test ! -e "$app/public/floating-window.js"
test ! -e "$app/public/companion-perception.js"
exe=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$app/Info.plist")
lipo -archs "$app/$exe" | grep -qw arm64
if [ "$mode" = signed ]; then
  test -s "$app/embedded.mobileprovision"
  codesign --verify --deep --strict "$app"
fi
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/Payload"
ditto "$app" "$stage/Payload/App.app"
rm -f "$out/$name"
(cd "$stage" && zip -qry "$out/$name" Payload)
unzip -tq "$out/$name"
echo "IPA: $out/$name"
