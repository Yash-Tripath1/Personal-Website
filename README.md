# Anadi Tripathi · Portfolio

Explore eight projects, two research studies, a little dinosaur, a waving astronaut, and a terminal. The site runs in a single HTML file, including the typefaces, artwork, and existing Web Audio soundtrack.

## Local development

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Run `npm run build` to type-check the app and create `dist/index.html`. Open that file directly or use `npm run preview` to serve it. The production page works offline. External links require an internet connection.

## Controls

- The eclipse opens on Home while the fonts and artwork load. Skip it with the button, a key or a scroll gesture. Direct project links and visitors who have paused motion bypass it.
- Scroll vertically with a mouse, trackpad, or touch. Drag horizontally to rotate a planet.
- Use the index, the planet strip, arrow keys, or Home and End to jump. Each destination has its own URL fragment, such as `#matching`.
- The intro assembles the name from particles. Scroll to fly between planets, then try the astronaut’s wave at Contact. Animations start automatically. Use the pause button beside Index to turn them off, or choose **Index → Motion → System** to follow the device setting. This browser remembers your choice when storage is available. Without WebGL 2, the stars, intro and flight transitions still run over pre-rendered planetary artwork.
- Click a planet or activate its hint for a project-specific reaction. Repeated taps are ignored until it finishes.
- Sound starts off. Choose a track from the menu beside the waveform. With motion enabled, six frequency bands from the music drive the meter and low frequencies brighten the stars. Navigation responds directly to input at every tempo.
- At Contact, try `help`, `projects`, `astro`, or `fly klar`.

## Maintenance

Edit project descriptions and links in `src/data/projects.ts`. The page layout is in `src/ui/Overlay.tsx`. Native scrolling determines the active section in `src/lib/navigation.ts`. Guided jumps accelerate once, coast past the intermediate stops in order and slow down at the destination. The Three.js canvas pauses during travel and resumes at the destination. Each stop has a matching WebP image in `src/art/stills`, named after their URL fragments.

Before publishing, test short wheel movements in both directions, swipe over a planet, expand About on a small screen, and check that the terminal can scroll independently. Check a direct link, browser history, and the page with reduced motion enabled.
