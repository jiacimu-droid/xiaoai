import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
execFileSync(process.execPath,['--test',resolve(here,'..','wander','memoir-frame.test.mjs'),resolve(here,'..','wander','visual-performance.test.mjs'),resolve(here,'..','wander','calibrated-gait.test.mjs'),resolve(here,'..','wander','archive.test.mjs'),resolve(here,'..','wander','adventure.test.mjs'),resolve(here,'..','wander','role-bridge.test.mjs'),resolve(here,'..','wander','street-memory.test.mjs'),resolve(here,'..','wander','street-photo.test.mjs'),resolve(here,'..','wander','photo-readback.test.mjs'),resolve(here,'..','wander','photo-relax.test.mjs'),resolve(here,'..','wander','photo-contact.test.mjs'),resolve(here,'..','wander','voice-controls.test.mjs'),resolve(here,'..','wander','street-stop.test.mjs'),resolve(here,'..','wander','street-mail.test.mjs'),resolve(here,'..','wander','handhold.test.mjs'),resolve(here,'..','wander','pair-motion.test.mjs'),resolve(here,'..','wander','station.test.mjs'),resolve(here,'..','wander','lost-room.test.mjs'),resolve(here,'..','wander','room-camera.test.mjs'),resolve(here,'..','wander','station-role.test.mjs'),resolve(here,'..','wander','lighting.test.mjs'),resolve(here,'..','wander','street-weather.test.mjs'),resolve(here,'..','wander','tea-room.test.mjs'),resolve(here,'..','wander','tea-swatch.test.mjs'),resolve(here,'..','wander','tea-role.test.mjs'),resolve(here,'..','wander','tea-seat.test.mjs'),resolve(here,'..','wander','tea-cup.test.mjs'),resolve(here,'..','wander','tea-tasting.test.mjs'),resolve(here,'..','wander','east-square.test.mjs'),resolve(here,'..','wander','arcade.test.mjs'),resolve(here,'..','wander','first-walk.test.mjs'),resolve(here,'..','wander','free-roam.test.mjs'),resolve(here,'..','wander','meetup.test.mjs'),resolve(here,'..','wander','river-walk.test.mjs'),resolve(here,'..','wander','river-bench.test.mjs'),resolve(here,'..','wander','river-portrait.test.mjs'),resolve(here,'..','wander','river-jog.test.mjs'),resolve(here,'..','wander','home-room.test.mjs'),resolve(here,'..','wander','home-lounge.test.mjs'),resolve(here,'..','wander','home-bedroom.test.mjs'),resolve(here,'..','wander','bedroom-decor.test.mjs'),resolve(here,'..','wander','bedroom-window.test.mjs'),resolve(here,'..','wander','corner-shop.test.mjs'),resolve(here,'..','wander','record-shop.test.mjs'),resolve(here,'..','wander','record-invite.test.mjs'),resolve(here,'..','wander','bedside-gift.test.mjs'),resolve(here,'..','wander','south-lane-loop.test.mjs'),resolve(here,'..','wander','east-avenue.test.mjs'),resolve(here,'..','wander','chase-occlusion.test.mjs'),resolve(here,'..','wander','home-meal.test.mjs'),resolve(here,'..','wander','residents.test.mjs'),resolve(here,'..','wander','resident-gaze.test.mjs'),resolve(here,'..','wander','resident-stories.test.mjs'),resolve(here,'..','wander','uniform-colors.test.mjs'),resolve(here,'..','wander','street-errand.test.mjs'),resolve(here,'..','wander','river-theatre.test.mjs'),resolve(here,'..','wander','chunk-stream.test.mjs'),resolve(here,'..','wander','static-scenery.test.mjs'),resolve(here,'..','wander','street-rehearsal.test.mjs'),resolve(here,'..','wander','street-host.test.mjs'),resolve(here,'..','wander','frame-budget.test.mjs'),resolve(here,'..','wander','neighborhood.test.mjs'),resolve(here,'..','wander','wander-menu.test.mjs'),resolve(here,'..','wander','game-webview-assets.test.mjs')],{stdio:'inherit'})
await build({
  entryPoints: [resolve(here, 'src', 'stage.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['chrome100'],
  outfile: resolve(here, '..', '..', 'app', 'src', 'main', 'assets', 'live2d', 'renderer.js'),
  sourcemap: false,
  logLevel: 'info',
})

// Build the independent offline Wander asset converter into the APK.
await build({entryPoints:[resolve(here,'src','wander-lab.mjs')],bundle:true,minify:true,format:'iife',target:['chrome100'],outfile:resolve(here,'..','..','app','src','main','assets','wander','lab.js'),sourcemap:false,logLevel:'info'})

await build({entryPoints:[resolve(here,'src','wander-play.mjs')],bundle:true,minify:true,format:'iife',target:['chrome100'],outfile:resolve(here,'..','..','app','src','main','assets','wander','play.js'),sourcemap:false,logLevel:'info'})
