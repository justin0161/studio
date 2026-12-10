# The AI team in 3D

`scene.js` models Caspa and the five AI employees with three.js: one shared body sculpt
(taken from the Caspa logo ghost), the same eyes and the same lighting, with each character's
own colours, face, pose and signature item.

`render.mjs` renders each character in a headless browser, open-eyed and blinking, and saves
them as small WebP images in `public/employees/`, which `EmployeeAvatar` shows.

```bash
node scripts/employees-3d/render.mjs                 # all of them, into public/employees
node scripts/employees-3d/render.mjs --only=juno     # just one
node scripts/employees-3d/render.mjs --out=/tmp/av   # full-size PNGs somewhere else, for checking
```
