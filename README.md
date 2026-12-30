# Vaibhav Agrahari · Space Portfolio

## Audit and implementation sequence

1. Preserve the existing detector SVG, energy path, gauge destinations, Three.js models, procedural atlas and expressions. The original shell waits on remote dependencies, mixes page styles with fragments and duplicates connectorGlow.
2. Consolidate camera writes. Global mouse handlers, idle Euler writes and separate navigator locks compete with quaternion turns. Redirect through a single return route. Replace frame increments and multiple clocks with elapsed time.
3. Decouple the shell from WebGL. Build identity, direct links, theme events and an accessible Quick Access dialog before importing the renderer. Cancel stale fragment requests and use native focus containment.
4. Recompose the scene, refine lighting and tune quality. The initial four GLBs total 16,318,876 bytes. The meteor alone takes 7,541,228. Avoid idle mesh traversal and repeated radar writes.
5. Connect navigator, radar and robot to flight changes. Consolidate project evidence and skills, remove placeholders and retain personal material.
6. Verify desktop and mobile layouts, interrupted flights, failure paths and asset costs. Document deployment and limits.

## Run and deploy

Run `python -m http.server 8000 --bind 127.0.0.1` in the repository root and visit <http://127.0.0.1:8000>. ES modules and panel fetches require HTTP. Use Vercel’s Other preset with the repository root as the static output and no build command. Keep the mixed-case directory names. Update the absolute Open Graph image URL in index.html if the deployment domain changes.

The shell loads local ES modules and Orbitron. Only the immersive renderer imports Three.js 0.179.1 from unpkg. A blocked CDN or unavailable WebGL2 context opens Quick Access. No environment variables, API keys or runtime package install are required.

## Flight controls

- Guided Journey opens by default. Scroll, swipe vertically, use the arrow or Page keys, or choose a chapter in the navigator. Home and End select Origin and Skills. On smaller screens, scroll the chapter content to its edge before the next gesture. Left and right arrows always change chapters.
- Share a camera composition using `#journey/origin`, `#journey/about`, `#journey/projects` or `#journey/skills`. The header switches between Guided Journey and Free Exploration. The following flight controls apply in Free Exploration.
- Drag horizontally, scroll, or hold A/D or the left/right arrows. Tap a world or a radar dot to travel.
- Select Look to turn, Travel to fly and open the panel, or Open info to skip the flight. Select a destination after the mode. The VA mark resets the view.
- Escape closes the dialog or cancels travel. Panels can be dragged by the header above 760 CSS pixels. Use the gear for theme, graphics, motion and assistant controls.
- Quick Access links include `#quick`, `#origin`, `#about`, `#projects`, `#projects/SpaceSense`, `#skills` and `#contact`. Opening one directly skips scene initialization. Closing Quick Access restores the previous view or starts at Origin on a fresh visit.

## Architecture

- `navigation/journey.js` maps gestures to chapter hashes. `navigation/content.js` builds foreground sections from the About fragment and project registry. Add a concise `summary` and screenshot to feature a project.
- `main_Logic/director.js` defines composition and lens parameters. The existing interactions controller gives its update step to the director during guided travel and mode changes. The director derives camera distance from the requested screen radius and follows a cubic Bézier curve. Adjust foreground alignment in `journey.css` alongside these shot settings.
- `main_Logic/shell.js` handles hashes and display controls and lazily imports `script.js`. The latter owns the render loop, the planet catalog and the scene lifecycle. Background tabs and Quick Access suspend rendering.
- `main_Logic/interactions.js` manages IDLE → ROTATING → WAITING → TRAVELLING → FOCUSED → RETURNING → IDLE. Look returns directly from ROTATING to IDLE. During travel a new destination queues a single latest intent through RETURNING. The shell observes flight events. Radar, navigator and assistant never write camera transforms.
- The canvas uses pointer capture and ray tests against four approximate sphere bounds. The detector uses the projected center and radius. The ring edges of Skills are decorative. Radar positions update on camera movement.
- `TAb_UI/logic/infoPanel.js` loads local, trusted fragments into a native dialog. A replacement aborts the previous request and checks request identity before rendering. Keep authored content local. Do not inject remote HTML.
- Edit `TAb_UI/logic/projects.js` for cards, categories and skill relationships. `registry.js` derives map nodes, list, details and skill links from these records. Entries with contribution and engineering notes are featured. Verify screenshots and public access before adding a project.
- `Theme/themeManager.js` publishes theme changes for the nebula tint and portrait. Robot expressions reuse image elements with one blink timer. The font license is in assets.

## Content evidence

SpaceSense uses its README, frontend package manifest, FastAPI entry point and the commit passing the edited room image to the designer. Its preview comes from [the deployed app](https://space-sense-xzym.vercel.app). The portfolio preview is a local Chrome capture. GeoNerds credits the team in its README, which also supplied its screenshot. CampusGuessr and DoorGambler have Godot project configurations. DevFlow’s server manifest and XRay Engine’s README establish their current scope. FareSight lacked a verifiable repository. No public résumé or contact email was supplied. Contact uses GitHub profile and portfolio issues.

## Regression checks

Install temporary test dependencies outside the site. With Chrome installed, run in PowerShell from the checkout.

```powershell
npm install --prefix "$env:TEMP\cvcheck" playwright-core three@0.179.1
$env:NODE_PATH="$env:TEMP\cvcheck\node_modules"
node tests/smoke.cjs
```

The test serves local files through Playwright routing, substituting the matching npm Three.js distribution for unpkg. It checks direct loading, redirection, all six flight states, retry, featured filtering, orbital selection, panel widths at five viewport sizes, touch selection and CDN failure. It does not exercise Vercel or physical devices.

## Local measurements

Headless Chrome at 1280 × 720, local intercepted resources, software WebGL allowed, 3.5 seconds warm-up and one 3-second requestAnimationFrame sample per version. The original checkout registered 79.4 callbacks/s and the revised build 142.2 callbacks/s. These are browser callbacks, not GPU frame throughput. The meteor was deferred during the revised sample. These short runs do not establish sustained performance on visitors’ devices.

Initial GLB payload fell from 16,318,876 to 8,777,648 bytes (46.2% less). Full quality still requests the 7,541,228-byte meteor after six seconds of scene animation. Low quality skips it. Starting at #projects/Portfolio created no renderer. No deployed performance measurements were taken.
