#!/usr/bin/env bash
set -euo pipefail
: "${IOS_CERTIFICATE_BASE64:?Missing certificate}"
: "${IOS_CERTIFICATE_PASSWORD?Missing certificate password}"
: "${IOS_PROFILE_BASE64:?Missing provisioning profile}"
tmp=$(mktemp -d)
keychain="$tmp/build.keychain-db"
profile_dest=""
old_keychains=()
while IFS= read -r line; do old_keychains+=("$(echo "$line" | sed 's/^[[:space:]]*"//;s/"$//')"); done < <(security list-keychains -d user)
cleanup(){
  security list-keychains -d user -s "${old_keychains[@]}" || true
  security delete-keychain "$keychain" >/dev/null 2>&1 || true
  if [ -n "$profile_dest" ]; then rm -f "$profile_dest"; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
printf '%s' "$IOS_CERTIFICATE_BASE64" | base64 -D > "$tmp/cert.p12"
printf '%s' "$IOS_PROFILE_BASE64" | base64 -D > "$tmp/profile.mobileprovision"
security cms -D -i "$tmp/profile.mobileprovision" > "$tmp/profile.plist"
export IOS_TEAM_ID=$(/usr/libexec/PlistBuddy -c 'Print :TeamIdentifier:0' "$tmp/profile.plist")
export IOS_PROFILE_NAME=$(/usr/libexec/PlistBuddy -c 'Print :Name' "$tmp/profile.plist")
uuid=$(/usr/libexec/PlistBuddy -c 'Print :UUID' "$tmp/profile.plist")
appid=$(/usr/libexec/PlistBuddy -c 'Print :Entitlements:application-identifier' "$tmp/profile.plist")
case "$appid" in "$IOS_TEAM_ID.com.xiaoai.ios"|"$IOS_TEAM_ID.*") ;; *) echo 'Profile does not match com.xiaoai.ios' >&2; exit 1;; esac
/usr/libexec/PlistBuddy -c 'Print :ProvisionedDevices:0' "$tmp/profile.plist" >/dev/null || { echo 'A development or ad hoc device profile is required' >&2; exit 1; }
if [ "$(/usr/libexec/PlistBuddy -c 'Print :Entitlements:get-task-allow' "$tmp/profile.plist")" = true ]; then
  export IOS_SIGN_IDENTITY='Apple Development'
else
  export IOS_SIGN_IDENTITY='Apple Distribution'
fi
mkdir -p "$HOME/Library/MobileDevice/Provisioning Profiles" "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"
profile_dest="$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles/$uuid.mobileprovision"
cp "$tmp/profile.mobileprovision" "$profile_dest"
cp "$tmp/profile.mobileprovision" "$HOME/Library/MobileDevice/Provisioning Profiles/$uuid.mobileprovision"
password=$(openssl rand -hex 24)
security create-keychain -p "$password" "$keychain"
security set-keychain-settings -lut 21600 "$keychain"
security unlock-keychain -p "$password" "$keychain"
security import "$tmp/cert.p12" -P "$IOS_CERTIFICATE_PASSWORD" -A -t cert -f pkcs12 -k "$keychain"
security set-key-partition-list -S apple-tool:,apple: -s -k "$password" "$keychain" >/dev/null
security list-keychains -d user -s "$keychain" "${old_keychains[@]}"
bash tools/ios/package.sh signed
rm -f "$HOME/Library/MobileDevice/Provisioning Profiles/$uuid.mobileprovision"
