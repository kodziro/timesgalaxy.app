// Anonymous counts for the site pages.
// landing_view: one signal per page load, with the fixed name of the page (data-page of the script tag).
// play_press: home page only, one signal per press of a "Play free" button, with the fixed name of the button (data-press).
// Both use one random code, made new for every page load and never saved. Nothing is passed on to the game.
// Test mode: every address except timesgalaxy.app, ?test=1 in the address, or a device that the game marked as a test device.
import TelemetryDeck from "./vendor/telemetrydeck/telemetrydeck.js";
const PAGES = ["home", "parents", "times-tables-tricks", "how-to-learn-times-tables-5-minutes-a-day", "year-4-multiplication-tables-check", "for-teachers"];
const BUTTONS = ["nav", "hero", "features", "end"];
try {
  const tag = document.querySelector("script[data-page]"), page = tag && tag.dataset.page;
  if (PAGES.includes(page)) {
    let testDevice = false; try { testDevice = !!(JSON.parse(localStorage.getItem("times-galaxy-proto-v2") || "{}") || {}).testDevice; } catch (e) {}
    const urlTest = /[?&]test=1(&|$)/.test(location.search);
    const test = location.hostname !== "timesgalaxy.app" || urlTest || testDevice;
    if (urlTest) document.querySelectorAll('a[href$="play/"]').forEach((a) => a.setAttribute("href", a.getAttribute("href") + "?test=1")); // "Play free" keeps test mode
    const ua = navigator.userAgent;
    const platform = /iPad/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "ipad" : /iPhone|iPod/.test(ua) ? "iphone" : /Android/.test(ua) ? "android" : "desktop";
    const installed = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    const common = { premium: "false", beta: "true", deviceKind: platform, installed: installed ? "true" : "false" };
    const td = new TelemetryDeck({ appID: "D6E0ACED-6790-45A9-9B08-2F987355A201", clientUser: crypto.randomUUID ? crypto.randomUUID() : String(Math.random()), testMode: test });
    // the same request as in the SDK, plus keepalive: it finishes even when the page is left right after a press
    td._post = (body) => fetch(td.target, { method: "POST", mode: "cors", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const send = (name, params) => {
      if (test) console.log("Analytics sent:", name, params);
      td.signal(name, params).catch(() => {});
    };
    send("landing_view", { page, ...common });
    if (page === "home") {
      let last = -Infinity;
      const press = (e) => { // only listens: the link opens as usual
        try {
          const link = e.target.closest("a[data-press]"), button = link && link.dataset.press;
          if (!BUTTONS.includes(button) || e.timeStamp - last < 1000) return; // a double click or a held key counts once
          last = e.timeStamp;
          send("play_press", { button, ...common });
        } catch (err) {}
      };
      document.addEventListener("click", press); // mouse, touch, Enter, and a new tab with cmd or ctrl
      document.addEventListener("auxclick", (e) => { if (e.button === 1) press(e); }); // a new tab with the middle button
    }
  }
} catch (e) {}
