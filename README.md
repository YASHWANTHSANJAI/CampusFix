<div align="center">

<img src="public/favicon.svg" width="84" alt="CampusFix logo" />

# CampusFix

**Report it. Track it. See the days pending, in public.**

A hostel and campus complaint tracker where students report problems with a photo and room number, wardens and maintenance staff update the status, and everyone sees a public **days pending** counter.

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-ffca28?logo=firebase&logoColor=black)
![License](https://img.shields.io/badge/license-MIT-22d3ee)
![Status](https://img.shields.io/badge/version-demo%20v1.0-3b82f6)

![CampusFix warden dashboard](docs/screenshots/02-dashboard-warden.jpg)

</div>

> **Demo version.** This build runs entirely in your browser with realistic sample data, so anyone can try every role in seconds with no backend setup. The Firebase backend (real accounts, shared data) is already included in the code and switches on with a `.env` file. See [Connect Firebase](#connect-firebase-optional).

## Why it matters

Complaints get lost in registers, and visible tracking gets them fixed faster. Every complaint on the campus board carries a live **days pending** badge (cyan, then amber at 3 days, then pulsing red at 7+), so nothing quietly disappears. It is easy to pilot in a single hostel.

## Features

- **Three roles, three dashboards**
  - **Student**: file complaints with photo and room number, upvote ("me too"), comment, reopen if not really fixed.
  - **Maintenance staff**: a work queue sorted by priority and age, with one-click Start and Resolve.
  - **Warden**: campus-wide view with overdue and unassigned items, staff workload, assignment, reject, delete and role management.
- **Public days-pending counter** on every complaint, plus campus-wide average wait and oldest pending.
- **Interactive dashboards**: clickable donut, bars and block heat-tiles that drill into the board, a hover line chart, 7 / 14 / 30 day range, and a customize mode to reorder, resize, hide and restore widgets (saved per role).
- **Duplicate suggestions**: while typing a title, similar open complaints in the same block are suggested so people upvote instead of re-filing.
- **Nanotech glass theme** with animated backgrounds, glowing hex logo and fluid page transitions.
- **Deep customization**: 6 colour themes + custom accent, 3 animated backgrounds, glass blur, roundness, 5 font pairs, text size, density, reduced motion, cursor glow, profile photo, settings export / import.
- **Keyboard-first**: command palette, two-key jumps, board navigation with `J` / `K`, and every shortcut remappable.
- **Responsive**: works on phones with a bottom navigation bar.

## Screenshots

| Login (demo quick-login) | Student dashboard |
|---|---|
| ![Login](docs/screenshots/01-login.jpg) | ![Student dashboard](docs/screenshots/10-dashboard-student.jpg) |

| Warden charts | Customize mode |
|---|---|
| ![Warden charts](docs/screenshots/03-dashboard-warden-charts.jpg) | ![Customize dashboard](docs/screenshots/04-customize-dashboard.jpg) |

| Campus board | Complaint detail |
|---|---|
| ![Campus board](docs/screenshots/05-campus-board.jpg) | ![Complaint detail](docs/screenshots/06-complaint-detail.jpg) |

| Staff work queue | New complaint |
|---|---|
| ![Staff dashboard](docs/screenshots/12-dashboard-staff.jpg) | ![New complaint](docs/screenshots/11-new-complaint.jpg) |

| Command palette (`Ctrl+K`) | Shortcut cheat-sheet (`?`) |
|---|---|
| ![Command palette](docs/screenshots/07-command-palette.jpg) | ![Shortcuts](docs/screenshots/08-shortcuts.jpg) |

### Themes and settings

| Quantum Violet + Fluid Aurora | Plasma Red + Hex Lattice |
|---|---|
| ![Quantum theme](docs/screenshots/13-theme-quantum.jpg) | ![Plasma theme](docs/screenshots/14-theme-plasma.jpg) |

| Lab White (light mode) | Settings |
|---|---|
| ![Lab White](docs/screenshots/15-theme-lab.jpg) | ![Settings](docs/screenshots/09-settings.jpg) |

<div align="center">

<img src="docs/screenshots/16-mobile.jpg" width="280" alt="Mobile view" />

</div>

## Quick start (demo mode)

```bash
git clone https://github.com/YASHWANTHSANJAI/CampusFix.git
cd CampusFix
npm install
npm run dev
```

Open the printed link (usually http://localhost:5173) and click **Student**, **Staff** or **Warden** on the login page. Demo data is stored in your browser (Settings > Backup and data > *Reset demo data* restores the sample set).

## Connect Firebase (optional)

1. Firebase console: create a project and enable **Authentication > Email/Password**.
2. Create a **Firestore Database**, open the *Rules* tab, paste the contents of [`firestore.rules`](firestore.rules) and publish.
3. Add a Web app (Project settings > Your apps), copy `.env.example` to `.env` and fill in the `VITE_FIREBASE_*` values.
4. `npm run dev`, then create your account. It starts as a student.
5. In Firestore open `users/<your uid>` and change `role` to `warden`. From then on, promote maintenance staff from the in-app **Users and roles** page.

Photos are resized in the browser (about 720 px JPEG) and stored inside the complaint document, so no paid Storage bucket is needed. Add `?demo` to the URL to force demo mode even when Firebase is configured.

## Deploy

Import the repo in Vercel, add the same `VITE_FIREBASE_*` variables, and deploy (`vercel.json` already handles page refreshes). Add your domain under Firebase Auth > Settings > Authorized domains.

## Roles and permissions

| Role | Can do |
|------|--------|
| Student | File complaints, upvote, comment, reopen own resolved complaint |
| Staff | Start / resolve, assign to self, set priority, add timeline notes |
| Warden | All of the above, plus assign staff, reject, delete, manage roles |

Security rules enforce this on the server, not just in the UI.

## Keyboard shortcuts

All of these can be changed in **Settings > Keyboard shortcuts**.

| Keys | Action |
|------|--------|
| `Ctrl+K` | Command palette: search complaints, jump anywhere, switch theme |
| `?` | Shortcut cheat-sheet |
| `G` `D` / `G` `B` / `G` `M` / `G` `U` / `G` `S` | Dashboard / Board / Mine or assigned / Users / Settings |
| `N` | New complaint |
| `/` | Focus search |
| `T` / `B` / `[` | Next theme / next background / collapse sidebar |
| `J` `K` `Enter` `U` `V` | Board: next, previous, open, upvote, card / table view |
| `1`-`4`, `0` | Board: filter by status, clear filters |
| `U` `C` `I` `R` `A` `Esc` | Complaint: upvote, comment, start, resolve, assign to me, back |
| `E` / `D` | Dashboard: customize / cycle 7-14-30 day range |
| `Ctrl+Enter` | Submit a form |

## Adapting it to your campus

Edit [`src/config.js`](src/config.js): campus name, hostel blocks, complaint categories and the overdue threshold (default 7 days).

## Project structure

```
src/
  config.js            campus name, blocks, categories, statuses
  data/demo.js         offline demo backend (localStorage + seed data)
  data/fire.js         Firebase backend (Auth + Firestore)
  lib/                 themes, shortcut registry, helpers
  context/             app data, settings, shortcuts, toasts
  components/          shell, charts, background, command palette
  pages/               Dashboard, Board, Detail, NewComplaint, Users, Settings, Login
firestore.rules        server-side security rules
docs/screenshots/      images used in this README
```

## Roadmap

- Push / email notifications when status changes
- Weekly summary report for the warden
- Per-hostel wardens and staff skills routing
- Installable PWA with offline drafts

## Contributing

Ideas and pull requests are welcome. Open an issue describing the problem or feature first.

## License

[MIT](LICENSE)

---

<div align="center">

### Thank you for checking out CampusFix

Built with care by **Yashwanth Sanjai S**, B.Tech ECE, Kalasalingam Academy of Research and Education.

If this project helps your hostel, or you have ideas to improve it, I would love to hear from you.

[GitHub](https://github.com/YASHWANTHSANJAI) · [LinkedIn](https://www.linkedin.com/in/yashwanth-sanjai-ece)

*Fix it faster. Keep it visible.*

</div>
