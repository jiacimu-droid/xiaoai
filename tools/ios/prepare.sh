#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
npm run test
npm run build:web
if [ ! -d ios/App/App.xcodeproj ]; then
  npx cap add ios --packagemanager SPM
else
  npx cap sync ios
fi
plist=ios/App/App/Info.plist
/usr/libexec/PlistBuddy -c 'Set :CFBundleDisplayName 小爱机' "$plist" 2>/dev/null || /usr/libexec/PlistBuddy -c 'Add :CFBundleDisplayName string 小爱机' "$plist"
# Preserve the existing application icon; convert the source to an opaque iOS PNG.
python3 - <<'PY'
from PIL import Image
from pathlib import Path
import json
p=Path('ios/App/App/Assets.xcassets/AppIcon.appiconset')
p.mkdir(parents=True, exist_ok=True)
im=Image.open('tools/ios/icon.webp').convert('RGBA').resize((1024,1024),Image.Resampling.LANCZOS)
bg=Image.new('RGBA', im.size, '#f2ede8'); bg.alpha_composite(im)
bg.convert('RGB').save(p/'AppIcon.png')
(p/'Contents.json').write_text(json.dumps({'images':[{'filename':'AppIcon.png','idiom':'universal','platform':'ios','size':'1024x1024'}],'info':{'author':'xcode','version':1}},indent=2))
PY
