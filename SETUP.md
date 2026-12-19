# Setting up this profile

GitHub shows a README on your profile page when it sits in a public repo
named exactly like your username: `fahaamqureshi/fahaamqureshi`.

1. Push this folder to that repo.
2. In the repo's Actions tab, run "Generate snake" once. It then runs daily.

## The animations

The animations in `assets/` are recordings of [canvasui](https://canvasui.dev)
components (ASCII Sweep, ASCII Object, Wireframe Object, Glyph Rain), all in one
palette and window style. `assets/vr.webp` is a framed gameplay screenshot from
the stroke-rehab-vr repo. GitHub strips JavaScript from READMEs, so the live
components can't run there. Instead, `tools/recorder` plays each one in headless
Chromium on a frame-by-frame clock and saves a seamless animated WebP.

To change the text (for example your roles), edit the scenes in
`tools/recorder/scene.html`, then run:

```bash
npm install -g playwright && npx playwright install chromium
```

```bash
tools/recorder/build.sh
```

canvasui is MIT + Commons Clause licensed: you may use it, but not redistribute
the components themselves. That is why the build script downloads it instead of
the repo storing a copy. Only the rendered images are committed.
