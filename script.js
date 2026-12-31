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
    card: document.getElementById("indiaCard")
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

  // Converts local midnight on January 1 into an exact UTC timestamp.
  // Re-checking the offset makes the conversion safe across DST boundaries.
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
      hour12: false,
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

  function yearFor(timeZone, instant) {
    const formatter = formatterFor(yearFormatters, timeZone, { year: "numeric" });
    return Number(formatter.format(new Date(instant)));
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
    const hours = Math.floor(whole / 3_600_000);
    const minutes = Math.floor((whole % 3_600_000) / 60_000);
    const seconds = Math.floor((whole % 60_000) / 1_000);
    const millis = whole % 1_000;
    return { hours, minutes, seconds, millis };
  }

  function updateProgress(elements, percent, now, end) {
    const bounded = Math.min(100, Math.max(0, percent));
    const formatted = bounded.toFixed(10) + "%";
    setText(elements.percent, formatted);
    if (elements.fill) elements.fill.style.width = bounded + "%";
    if (elements.progress) {
      elements.progress.setAttribute("aria-valuenow", bounded.toFixed(10));
    }
    if (elements.card) elements.card.classList.toggle("is-complete", now >= end);
  }

  function updateIndia(now, start, end, remaining) {
    const parts = splitRemaining(remaining);
    setText(india.time, formatLocalTime(india.zone, now));
    setText(india.date, formatLocalDate(india.zone, now));
    setText(india.hours, pad(parts.hours));
    setText(india.minutes, pad(parts.minutes));
    setText(india.seconds, pad(parts.seconds));
    setText(india.milliseconds, pad(parts.millis, 3));

    const percent = getYearProgress(now, start, end);
    updateProgress(india, percent, now, end);

    const complete = now >= end;
    india.countdown.hidden = complete;
    india.celebration.hidden = !complete;
    setText(india.label, complete ? "THE YEAR HAS TURNED" : "COUNTING DOWN TO 2027");
    document.title = complete ? "Happy New Year 2027 — Midnight" : "Midnight — New Year, everywhere";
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
      '<div class="city-card-complete">✦ 2027 has arrived</div>' +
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
      progress: card.querySelector(".city-progress-track")
    };
    return card;
  }

  function updateRegion(region, now) {
    const start = localNewYearUtc(TRACKED_YEAR, region.zone);
    const end = localNewYearUtc(NEXT_YEAR, region.zone);
    const remaining = getRemaining(now, end);
    const parts = splitRemaining(remaining);
    const complete = now >= end;

    setText(region.elements.time, formatLocalTime(region.zone, now));
    setText(region.elements.countdown,
      pad(parts.hours) + ":" + pad(parts.minutes) + ":" + pad(parts.seconds));
    setText(region.elements.milliseconds, "." + pad(parts.millis, 3));

    const percent = getYearProgress(now, start, end);
    const bounded = Math.min(100, Math.max(0, percent));
    setText(region.elements.percent, bounded.toFixed(10) + "%");
    region.elements.fill.style.width = bounded + "%";
    region.elements.progress.setAttribute("aria-valuenow", bounded.toFixed(10));
    region.elements.card.classList.toggle("is-complete", complete);
  }

  function boot() {
    const grid = document.getElementById("cityGrid");
    for (const region of regions) grid.appendChild(buildCityCard(region));

    const indiaStart = localNewYearUtc(TRACKED_YEAR, india.zone);
    const indiaEnd = localNewYearUtc(NEXT_YEAR, india.zone);

    function tick() {
      const now = Date.now();
      updateIndia(now, indiaStart, indiaEnd, getRemaining(now, indiaEnd));
      for (const region of regions) updateRegion(region, now);
    }

    tick();
    window.setInterval(tick, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", tick);
  }

  boot();
})();