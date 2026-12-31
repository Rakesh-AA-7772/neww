(() => {
  "use strict";

  const TRACKED_YEAR = 2026;
  const NEXT_YEAR = TRACKED_YEAR + 1;
  const REFRESH_INTERVAL_MS = 1;

  const regions = [
    { id: "dubai", name: "Dubai", country: "United Arab Emirates", zone: "Asia/Dubai" },
    { id: "uk", name: "United Kingdom", country: "London", zone: "Europe/London" },
    { id: "germany", name: "Germany", country: "Berlin", zone: "Europe/Berlin" },
    { id: "new-york", name: "New York", country: "United States", zone: "America/New_York" },
    { id: "california", name: "California", country: "Los Angeles", zone: "America/Los_Angeles" },
    { id: "tokyo", name: "Tokyo", country: "Japan", zone: "Asia/Tokyo" },
    { id: "singapore", name: "Singapore", country: "Singapore", zone: "Asia/Singapore" },
    { id: "sydney", name: "Sydney", country: "Australia", zone: "Australia/Sydney" },
    { id: "auckland", name: "Auckland", country: "New Zealand", zone: "Pacific/Auckland" }
  ];

  const india = {
    id: "india",
    name: "India",
    zone: "Asia/Kolkata",
    time: document.getElementById("indiaLocalTime"),
    date: document.getElementById("indiaLocalDate"),
    hours: document.getElementById("indiaHours"),
    minutes: document.getElementById("indiaMinutes"),
    seconds: document.getElementById("indiaSeconds"),
    milliseconds: document.getElementById("indiaMilliseconds"),
    percent: document.getElementById("indiaPercent"),
    fill: document.getElementById("indiaProgressFill"),
    progress: document.getElementById("indiaProgress"),
    label: document.getElementById("indiaCountdownLabel"),
    countdown: document.getElementById("indiaCountdown"),
    celebration: document.getElementById("indiaCelebration"),
    arrivalMessage: document.getElementById("indiaArrivalMessage"),
    card: document.getElementById("indiaCard"),
    lastClockSecond: -1,
    arrivalStartedAt: null,
    messageShown: false
  };

  const offsetFormatters = new Map();
  const yearFormatters = new Map();
  const timeFormatters = new Map();
  const dateFormatters = new Map();

  function getOffsetFormatter(timeZone) {
    if (!offsetFormatters.has(timeZone)) {
      offsetFormatters.set(timeZone, new Intl.DateTimeFormat("en-GB", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
      }));
    }
    return offsetFormatters.get(timeZone);
  }

  function getTimezoneOffsetMs(instant, timeZone) {
    const parts = getOffsetFormatter(timeZone).formatToParts(new Date(instant));
    const values = {};
    for (const part of parts) {
      if (part.type !== "literal") values[part.type] = Number(part.value);
    }
    const localAsUtc = Date.UTC(
      values.year,
      values.month - 1,
      values.day,
      values.hour,
      values.minute,
      values.second
    );
    return localAsUtc - Math.floor(instant / 1000) * 1000;
  }

  // Convert local January 1 midnight into UTC, including the zone's actual offset.
  function localNewYearUtc(year, timeZone) {
    const localMidnightAsUtc = Date.UTC(year, 0, 1, 0, 0, 0, 0);
    let candidate = localMidnightAsUtc;

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const offset = getTimezoneOffsetMs(candidate, timeZone);
      const corrected = localMidnightAsUtc - offset;
      if (corrected === candidate) break;
      candidate = corrected;
    }
    return candidate;
  }

  function formatterFor(cache, timeZone, options) {
    if (!cache.has(timeZone)) {
      cache.set(timeZone, new Intl.DateTimeFormat("en-US", { timeZone, ...options }));
    }
    return cache.get(timeZone);
  }

  function formatLocalTime(timeZone, instant) {
    return formatterFor(timeFormatters, timeZone, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZoneName: "short"
    }).format(new Date(instant));
  }

  function formatLocalDate(timeZone, instant) {
    return formatterFor(dateFormatters, timeZone, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(new Date(instant));
  }

  function pad(value, length = 2) {
    return String(value).padStart(length, "0");
  }

  function setText(element, value) {
    if (element && element.textContent !== value) element.textContent = value;
  }

  function getYearProgress(now, start, end) {
    const fraction = Math.min(1, Math.max(0, (now - start) / (end - start)));
    return fraction * 100;
  }

  function getRemaining(now, target) {
    return Math.max(0, target - now);
  }

  function splitRemaining(milliseconds) {
    const whole = Math.max(0, Math.floor(milliseconds));
    return {
      hours: Math.floor(whole / 3_600_000),
      minutes: Math.floor((whole % 3_600_000) / 60_000),
      seconds: Math.floor((whole % 60_000) / 1_000),
      millis: whole % 1_000
    };
  }

  function updateProgress(elements, percent, now, end) {
    const bounded = Math.min(100, Math.max(0, percent));
    setText(elements.percent, bounded.toFixed(10) + "%");
    elements.fill.style.width = bounded + "%";
    elements.progress.setAttribute("aria-valuenow", bounded.toFixed(10));
    elements.card.classList.toggle("is-complete", now >= end);
  }

  function updateIndia(now, start, end) {
    const remaining = getRemaining(now, end);
    const parts = splitRemaining(remaining);
    const currentSecond = Math.floor(now / 1000);
    const complete = now >= end;

    if (india.lastClockSecond !== currentSecond) {
      setText(india.time, formatLocalTime(india.zone, now));
      setText(india.date, formatLocalDate(india.zone, now));
      india.lastClockSecond = currentSecond;
    }

    setText(india.hours, pad(parts.hours));
    setText(india.minutes, pad(parts.minutes));
    setText(india.seconds, pad(parts.seconds));
    setText(india.milliseconds, pad(parts.millis, 3));
    updateProgress(india, getYearProgress(now, start, end), now, end);

    if (!complete) return;

    // Trigger the five-second arrival scene only when midnight has just happened.
    // A visitor opening the page later sees the finished greeting immediately.
    if (india.arrivalStartedAt === null) {
      india.arrivalStartedAt = now;
      india.countdown.hidden = true;
      india.celebration.hidden = false;

      if (now - end < 5000) {
        india.card.classList.add("is-arrival");
        india.celebration.classList.add("is-arriving");
      } else {
        india.messageShown = true;
        india.celebration.classList.add("is-message");
        india.arrivalMessage.hidden = false;
      }
    }

    if (!india.messageShown && now - india.arrivalStartedAt >= 5000) {
      india.messageShown = true;
      india.celebration.classList.remove("is-arriving");
      india.celebration.classList.add("is-message");
      india.arrivalMessage.hidden = false;
    }

    setText(india.label, india.messageShown ? "A NEW YEAR BEGINS" : "WELCOME TO 2027");
    document.title = "Happy New Year 2027 — Midnight";
  }
  function buildCityCard(region) {
    const card = document.createElement("article");
    card.className = "city-card";
    card.id = "card-" + region.id;
    card.innerHTML =
      '<div class="city-card-top">' +
        '<div><h3 class="city-name"></h3><span class="city-zone"></span></div>' +
        '<div class="city-local-time"></div>' +
      '</div>' +
      '<p class="city-countdown-label">TIME UNTIL LOCAL MIDNIGHT</p>' +
      '<div class="city-countdown"><span class="city-countdown-value">00:00:00</span><small class="city-countdown-ms">.000</small></div>' +
      '<div class="city-card-complete" aria-live="polite">' +
        '<div class="city-arrival-art" aria-hidden="true"><span></span><span></span><span></span><i>✦</i><i>✧</i></div>' +
        '<strong class="city-arrival-year">2027</strong>' +
        '<small class="city-arrival-caption">A new chapter begins.</small>' +
        '<div class="city-arrival-message" hidden><strong>Happy New Year.</strong>' +
          '<p>I hope this year brings you the courage to begin, the focus to keep growing, and the curiosity to chase what once felt impossible. Here’s to new beginnings and making every moment count.</p>' +
          '<span>— A. RAKESH</span></div></div>' +
      '<div class="city-progress-row"><span>2026 COMPLETE</span><strong class="city-percent">0.0000000000%</strong></div>' +
      '<div class="progress-track city-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div>';

    card.querySelector(".city-name").textContent = region.name;
    card.querySelector(".city-zone").textContent = region.country + " · " + region.zone;
    region.elements = {
      card,
      time: card.querySelector(".city-local-time"),
      countdown: card.querySelector(".city-countdown-value"),
      milliseconds: card.querySelector(".city-countdown-ms"),
      percent: card.querySelector(".city-percent"),
      fill: card.querySelector(".city-progress-track span"),
      progress: card.querySelector(".city-progress-track"),
      arrivalMessage: card.querySelector(".city-arrival-message")
    };
    region.lastClockSecond = -1;
    region.arrivalStartedAt = null;
    region.messageShown = false;
    region.start = localNewYearUtc(TRACKED_YEAR, region.zone);
    region.end = localNewYearUtc(NEXT_YEAR, region.zone);
    return card;
  }

  function updateRegion(region, now) {
    const remaining = getRemaining(now, region.end);
    const parts = splitRemaining(remaining);
    const complete = now >= region.end;

    if (region.lastClockSecond !== Math.floor(now / 1000)) {
      setText(region.elements.time, formatLocalTime(region.zone, now));
      region.lastClockSecond = Math.floor(now / 1000);
    }

    setText(region.elements.countdown,
      pad(parts.hours) + ":" + pad(parts.minutes) + ":" + pad(parts.seconds));
    setText(region.elements.milliseconds, "." + pad(parts.millis, 3));

    const percent = Math.min(100, Math.max(0, getYearProgress(now, region.start, region.end)));
    setText(region.elements.percent, percent.toFixed(10) + "%");
    region.elements.fill.style.width = percent + "%";
    region.elements.progress.setAttribute("aria-valuenow", percent.toFixed(10));
    region.elements.card.classList.toggle("is-complete", complete);

    if (!complete) return;

    // Each location owns its own arrival timer, tied to its own local midnight.
    // Visitors arriving after the five-second intro get the finished greeting immediately.
    if (region.arrivalStartedAt === null) {
      region.arrivalStartedAt = now;
      if (now - region.end < 5000) {
        region.elements.card.classList.add("is-arriving");
      } else {
        region.messageShown = true;
        region.elements.card.classList.add("is-message");
        region.elements.arrivalMessage.hidden = false;
      }
    }

    if (!region.messageShown && now - region.arrivalStartedAt >= 5000) {
      region.messageShown = true;
      region.elements.card.classList.remove("is-arriving");
      region.elements.card.classList.add("is-message");
      region.elements.arrivalMessage.hidden = false;
    }
  }

  function boot() {
    const grid = document.getElementById("cityGrid");
    for (const region of regions) grid.appendChild(buildCityCard(region));

    const indiaStart = localNewYearUtc(TRACKED_YEAR, india.zone);
    const indiaEnd = localNewYearUtc(NEXT_YEAR, india.zone);

    function tick() {
      const now = Date.now();
      updateIndia(now, indiaStart, indiaEnd);
      for (const region of regions) updateRegion(region, now);
    }

    tick();
    window.setInterval(tick, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", tick);
  }

  boot();
})();