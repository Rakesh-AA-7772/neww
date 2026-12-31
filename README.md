# Midnight

A lightweight, responsive New Year countdown for 2026 → 2027, built with plain HTML, CSS, and JavaScript.

## Features

- Live countdown to local midnight for India, Dubai, the United Kingdom, Germany, New York, California, Tokyo, Singapore, Sydney, and Auckland.
- Hours, minutes, seconds, and a three-digit millisecond display.
- 2026 completion percentage shown to 10 decimal places.
- Time-zone-aware year boundaries using the browser's IANA time-zone data, including daylight-saving changes.
- A restrained, responsive interface with a five-second New Year arrival animation, followed by a personal greeting signed A. RAKESH.
- No frameworks, build step, external libraries, or runtime dependencies.

## Run locally

Open \`index.html\` in a modern browser, or serve the folder with any static web server.

For example, with VS Code Live Server, right-click \`index.html\` and choose **Open with Live Server**.

## Accuracy notes

The countdown and progress are calculated from the browser's current system clock at millisecond resolution. The percentage is the elapsed time between local midnight on January 1, 2026 and local midnight on January 1, 2027 for each time zone. The browser refreshes the displayed values as frequently as its timer and rendering loop allow; physical screen refresh rates may be lower than 1,000 frames per second.