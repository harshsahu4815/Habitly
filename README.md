# Habitly — Premium Habit Tracker Dashboard

A polished, fully responsive habit tracking dashboard built with **pure HTML5 and CSS3** for the **CodGen Frontend Internship — Week 1** task. No JavaScript, no frameworks, no build step: just open `index.html` or deploy the folder to GitHub Pages.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![No JavaScript](https://img.shields.io/badge/JavaScript-none-f7df1e)

## Overview

Habitly is a modern SaaS-style dashboard that shows a day's habit progress at a glance. It combines a clean brand header, three summary statistics, five detailed habit cards, and a weekly consistency chart — all built with semantic HTML and layout primitives such as CSS Grid and Flexbox.

The design uses a calm navy, teal and slate palette, Inter typography, soft shadows, subtle borders and rounded cards to feel like a real productivity product rather than a static assignment.

## Features

- **Responsive dashboard header** with logo mark, brand name, tagline, current date and profile avatar.
- **Welcome section** with greeting, motivational subheading and a live-feeling streak chip.
- **Three summary cards** — Done Today (3/5, 60%), Best Streak (12 days) and This Week (78%) — with CSS progress indicators.
- **Five habit cards** in a responsive grid:
  - 💧 Drink Water — Health
  - 📚 Read Books — Learning (visually marked as completed with a subtle teal treatment)
  - 🏋️ Workout — Fitness
  - 🧘 Meditation — Mindfulness
  - 💻 Learn Coding — Productivity
- Each habit card includes an icon, name, category badge, streak, daily target, progress values, a CSS progress bar and a visual-only **Complete** button.
- **Weekly consistency panel** with Monday–Sunday CSS bar indicators and a highlighted best day.
- **Bonus daily tip tile** in deep navy that completes the grid on desktop and tablet without adding a sixth habit.
- **Polished micro-interactions**: cards lift on hover, buttons change background colour, smooth CSS transitions, and a reduced-motion fallback.
- **Accessible markup**: semantic landmarks, descriptive labels, `role="progressbar"` values, visible focus states and a skip link.
- **No JavaScript and no external assets** other than Google Fonts, so it works offline-first apart from the font request (system font fallbacks are provided).

## Technologies

- HTML5 (semantic elements: `header`, `main`, `section`, `article`, `footer`)
- CSS3 (custom properties, Grid, Flexbox, gradients, transitions, media queries)
- Google Fonts — Inter, with system font fallbacks

## Project structure

```
habitly/
├── index.html   # Dashboard markup
├── style.css    # Design tokens, layout and responsive styles
└── README.md    # Project documentation
```

## Run locally

No installation or build command is required.

1. Download or clone the repository.
2. Open `index.html` in any modern browser.

Optional: serve the folder with a simple static server, for example:

```bash
npx serve .
# or
python -m http.server 8000
```

## Responsive breakpoints

| Viewport            | Habit cards | Summary cards | Layout notes                                      |
| ------------------- | ----------- | ------------- | ------------------------------------------------- |
| Mobile — 360px      | 1 column    | 1 column      | Header wraps into brand + date/profile rows       |
| Tablet — 768px      | 2 columns   | 2 columns     | Weekly panel stacks, chart stays horizontal       |
| Desktop — 1280px    | 3 columns   | 3 columns     | Full dashboard with side-by-side weekly breakdown |

The layout is fluid between breakpoints, uses relative units, and has no horizontal scrolling.

## Deploy to GitHub Pages

1. Create a repository named **`habitly`** on GitHub.
2. Push the project files so that `index.html`, `style.css` and `README.md` sit at the **repository root**:

   ```bash
   git init
   git add index.html style.css README.md
   git commit -m "Build Habitly habit tracker dashboard"
   git branch -M main
   git remote add origin https://github.com/<your-username>/habitly.git
   git push -u origin main
   ```

3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
5. Choose the **`main`** branch and the **`/ (root)`** folder, then click **Save**.
6. Wait for the deployment to finish and visit:

   ```
   https://<your-username>.github.io/habitly/
   ```

All asset paths are relative (`style.css`), so the site works from the `/habitly/` subpath without configuration.

## Notes

- The **Complete** buttons and progress indicators are presentational only. This project intentionally contains **zero JavaScript**.
- Dates and habit values are static demo content for the Week 1 UI task.

## Author

**Harsh Sahu** — CodGen Frontend Internship, Week 1.

Built with the CodGen Frontend Internship | [codgen.in](https://codgen.in)
