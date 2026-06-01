# SubAware — Subscription Tracker

A Chrome extension that helps you track subscriptions and never miss a renewal.

## Features

- **Track all subscriptions** in one place — Netflix, Spotify, gym, etc.
- **Renewal reminders** — browser notifications 3 days before renewal
- **Badge counter** — see upcoming renewals at a glance
- **Sort & organize** — by date, cost, name, or category
- **Privacy-first** — all data stored in your browser, no account needed
- **No bank access** — you enter your subscriptions manually

## Install

### From source (Developer Mode)

1. Clone this repo
2. Open Chrome → `chrome://extensions/`
3. Enable "Developer mode" (top right)
4. Click "Load unpacked" → select the `subaware` folder
5. The SubAware icon appears in your toolbar

### Chrome Web Store

*(Coming soon)*

## Usage

- Click the SubAware icon to open the popup
- Add subscriptions with name, cost, billing interval, and renewal date
- Edit or delete anytime by hovering over a subscription card
- Get automatic notifications 3 days before each renewal
- Badge count shows how many subscriptions renew within 3 days

## Tech Stack

- Manifest V3 Chrome Extension
- Vanilla JavaScript (no frameworks)
- `chrome.storage.sync` for data persistence
- `chrome.alarms` for renewal checks
- `chrome.notifications` for alerts

## Project Structure

```
manifest.json      # Extension config (MV3)
popup.html         # Popup UI (dark theme)
popup.js           # Popup logic, CRUD, rendering
background.js      # Service worker, alarms, notifications
icons/             # 16, 48, 128px icons
```

## Contributing

This is an open-source project — contributions are welcome!

### Ways to contribute:

- **Report bugs** — open an issue with steps to reproduce
- **Suggest features** — open an issue describing your idea
- **Submit PRs** — fix a bug, add a feature, improve the UI
- **Improve docs** — fix typos, add examples, clarify instructions

### Development setup:

1. Fork and clone the repo
2. Make your changes
3. Test in Chrome: `chrome://extensions/` → Developer mode → Load unpacked
4. Lint: `npx web-ext lint`
5. Submit a PR with a clear description

### Roadmap / Ideas:

- [ ] Export/import subscriptions (JSON or CSV)
- [ ] Currency support beyond USD
- [ ] Custom notification timing (1 day, 7 days, etc.)
- [ ] Free trial tracking
- [ ] Annual cost summary chart
- [ ] Dark/light theme toggle
- [ ] Chrome Web Store publication
- [ ] Firefox version (Manifest V3)

## License

MIT — use it, modify it, share it.
