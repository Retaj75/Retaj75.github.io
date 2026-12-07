# Project 4

<!-- TODO: Describe your website and creative decisions in your own words. -->

My game-ified website resume.

## Full-screen Ms. Pac-Man scroll journey

The original Pac-Man template's maze and neutral image placeholders are retained. The entire browser is now the arcade world, and native scrolling controls a planned Ms. Pac-Man run. There is no framed game limited to the About page.

| Encounter         | Portfolio material                               |
| ----------------- | ------------------------------------------------ |
| Ready / Home      | Profile photo, name, title, introduction         |
| Power pellet      | About introduction, background, education        |
| Ghost catch / 200 | Qualifications and courses                       |
| Fruit / 300       | Activities                                       |
| Power pellet      | Project 1, with title, description, and image    |
| Ghost catch / 400 | Project 2: Hour of Code                          |
| Ghost catch / 800 | Project 3: Robotics                              |
| Fruit / 500       | Skills and your own examples                     |
| Level clear       | Closing line, contact introduction, GitHub links |

Every player movement follows a corridor. The route visits all 331 open cells, clears 330 collectible cells including four power pellets, and ends with zero dots remaining. Game points describe the scripted arcade run, not personal achievements. The final score is computed from the route and visible bonuses.

## Files

| File                          | Purpose                                                                |
| ----------------------------- | ---------------------------------------------------------------------- |
| `index.html`                  | Main editable page with every personal and project placeholder         |
| `about.html`, `projects.html` | Complete static entry pages for the rubric's required URLs             |
| `style.css`                   | Full-viewport arcade world, content windows, HUD, responsive layouts   |
| `js/maze.js`                  | Original maze grid and corridor helpers                                |
| `js/config.js`                | GitHub username and narrative encounter definitions                    |
| `js/scroll-model.js`          | Valid route planning, score, collectibles, ghosts, rewind              |
| `js/motion.js`                | Continuous speed-limited movement, gentle follow, and camera dead zone |
| `js/renderer.js`              | Full-screen maze, camera, original Ms. Pac-Man/bow/ghost/fruit drawing |
| `js/app.js`                   | Native scroll, navigation, event references, motion/audio settings     |
| `assets/images/`              | Original neutral profile and project placeholders                      |
| `scripts/sync_pages.py`       | Refresh About and Projects entry copies after edits                    |

## Preview

No package install, framework, API key, external sprite sheet, or build system is required.

```sh
python -m http.server 8000
```

Open <http://localhost:8000>. Cursor / VS Code Live Server also works.

## Fill in your information

Edit **index.html** and search for `TODO` and bracketed placeholders.

- Write your name, initials, title, introductions, page metadata, and footer information.
- Add your actual profile photo and update its path and alt text.
- Write Background, Qualifications, Activities, and Skills in your own words.
- Complete Project 1, Project 2 (Hour of Code), and Project 3 (Robotics) with your own titles, descriptions, dates, contributions, tools, and actual photos/screenshots.
- Replace each project URL and remove `data-placeholder-link` when it is real.
- Add your own closing/contact text. The supplied GitHub profile is already linked; no email address has been published.
- Finish this README in your own words.

Event pop-ups read the same HTML you edit. There is no second biography or project writeup hidden in JavaScript.

After editing, refresh the two static entry copies:

```sh
python scripts/sync_pages.py
```

The deployed site itself needs only HTML/CSS/JavaScript. Python is an optional local convenience. You can copy index.html to the entry files manually instead, preserving their `data-entry="about"` and `data-entry="projects"` attributes.

## How the scroll run works

- Scroll to move through the maze. Movement eases toward the scroll position at a maximum of 6.5 maze cells per second and settles briefly when you stop.
- Fast scrolls continue through the maze at the same capped speed, without automatic teleports or fades. The camera has a dead zone and follows turns gently; the wider view reduces background movement.
- Scrolling backward rewinds the same deterministic run, including dots and score.
- Navbar links make instant jumps to the relevant portfolio encounter. All content is accessible at any point.
- Power pellets, ghost catches, and fruit bonuses correspond to readable content windows. The optional small event reference does not take focus or block scrolling.
- The Level clear section is reached only after the scripted route has consumed every collectible cell.
- The HUD settings can pause graphics, disable event pop-ups, or enable optional synthesized event sounds. Sound is off initially.
- Reduced-motion preferences keep the maze static and remove long spacing while preserving all content and navigation.
- The canvas fills the whole viewport. The camera follows Ms. Pac-Man, and an outer repeated maze keeps screen edges filled. Personal text stays in accessible document sections above it.
- The choreography is a scroll walkthrough, with scripted ghost encounters and corridor-following eyes returning to the pen, rather than a manual keyboard arcade game.

## GitHub settings

Edit `js/config.js`:

```js
githubUsername: 'Retaj75',
websiteRepository: 'Retaj75.github.io',
```

This updates the contact/footer profile and website repository icon. Update static fallback links in the HTML as well if you change the username and need that change available with JavaScript disabled.

## GitHub Pages

1. Copy this folder's contents into the existing repository root. Preserve its `.git` directory and history.
2. Remove files from other template versions that are not included here. In particular, do not keep the old manual game's `js/engine.js`, `js/game.js`, or its tests.
3. Make real development commits as you personalize and improve the website.
4. Push to `main`.
5. In **Settings > Pages**, select **Deploy from a branch**, `main`, and `/ (root)`. Save and wait for deployment success.
6. Check <https://retaj75.github.io/>, <https://retaj75.github.io/about.html>, and <https://retaj75.github.io/projects.html> on desktop and mobile.

All local paths are relative. `.nojekyll` is included. The same files also work under a GitHub Pages project subdirectory.

```sh
git status
git add index.html about.html projects.html style.css js assets scripts tests README.md .nojekyll .gitignore
git commit -m "Build full-screen Ms Pac-Man scroll portfolio"
git push origin main
```

Stage removal of obsolete tracked files as well. This package does not recreate or invent development commits.

## Validation

```sh
node --test tests/scroll.test.cjs
```

Tests check corridor continuity, reserved encounter cells, full maze coverage, unique scoring, power pellets, ghost return paths, scroll anchors, rewind, interpolation, camera repetition, speed limits, frame-rate consistency, continuous fast scrolling, and instant navbar jumps.

Visual pacing can be adjusted in the `motion` object in `js/config.js`. `maxSpeed` is measured in maze cells per second; `followTime` and `cameraTime` are measured in seconds.

<!-- TODO: Add your honest development reflections and credits for assets you add. -->

Used chatgpt to make the ms. pacman theme, and filled in the placeholders with my own details

## References

- Assignment example: <https://www.rleonardi.com/interactive-resume/>
- Ms. Pac-Man inspired the arcade treatment. The maze, bow, character, ghosts, fruit, and optional event audio are original code; no official game sprites or recordings are bundled.
- Supplied GitHub profile: <https://github.com/Retaj75>
