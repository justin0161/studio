# The AI team in 3D

`scene.js` models Morgan and the five AI employees with three.js. Everyone is sculpted after
Morgan, the mascot: a round head on a soft body with a wavy hem, stubby arms, thick brows, the
same eyes, the same lighting and a bold outline. Everyone wears a baseball cap in their colour with
their first letter on it (Maxxe's has the M logo). Each character has their own colours, build,
face, pose and signature item.

`render.mjs` renders each character in a headless browser, open-eyed and blinking, and saves
them as small WebP images in `public/employees/`, which `EmployeeAvatar` shows.

```bash
node scripts/employees-3d/render.mjs                 # all of them, into public/employees
node scripts/employees-3d/render.mjs --only=ziggy     # just one
node scripts/employees-3d/render.mjs --out=/tmp/av   # full-size PNGs somewhere else, for checking
```
