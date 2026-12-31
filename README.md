# Midnight

A live, lightweight New Year countdown for 2026 → 2027, built with plain HTML, CSS, and JavaScript.

## Features

- Seventeen tracked locations across 16 countries: India, Nepal, United Arab Emirates (Dubai), Thailand, Singapore, Japan, South Korea, the United Kingdom, Germany, France, Egypt, Kenya, the United States (New York and California), Brazil, Australia (Sydney), and New Zealand (Auckland).
- Country navigation grouped by Asia & Gulf, Europe, Africa, Americas, and Oceania, with the last selected location remembered and shareable country-specific links.
- Keyboard navigation with ← / → to change locations and F to toggle fullscreen, plus touch swipe navigation on mobile.
- Persistent left-side country navigation on desktop and a compact grouped country picker on mobile.
- A focused countdown view that follows the selected location's own local midnight.
- Dedicated fullscreen countdown screen showing only the selected location, oversized hours/minutes/seconds/milliseconds, and the live 2026 completion percentage. No country navigation or dashboard text appears in this view.
- A one-tap exit control and Escape-to-exit support, with a mobile-friendly focus-mode fallback on browsers without Fullscreen API support.
- Hours, minutes, seconds, and a three-digit millisecond display.
- Ten-decimal 2026 completion percentage for the selected location.
- Three escalating countdown phases: the final 10 minutes, final 60 seconds, and final 10 seconds.
- A five-second 2027 arrival scene, subtle flash and lightweight celebratory fireworks at each selected location's local midnight, followed by the personal greeting.
- Smooth digit transitions, a phase-aware live pulse indicator, and a gently drifting cool-toned atmosphere.
- Country-specific sharing via the native share sheet or a copied deep link.
- IANA time-zone calculations using the browser's time-zone database, including daylight-saving offsets.
- Reduced-motion support and responsive layouts for small screens.
- No frameworks, build step, external libraries, or runtime dependencies.

## Run locally

Open index.html in a modern browser, or serve the folder with any static web server.

For example, with VS Code Live Server, right-click index.html and choose **Open with Live Server**.

## Accuracy notes

The countdown and progress use the browser's current system clock. The percentage is elapsed time between local midnight on January 1, 2026 and local midnight on January 1, 2027 for the selected time zone. JavaScript updates the display frequently, while the browser's rendering cadence and the device's screen refresh rate determine how often a new frame is actually visible.