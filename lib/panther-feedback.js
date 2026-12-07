/* Panther Studios — shared in-game feedback widget.
 *
 * Adds a "Report a problem" action next to the Back to Alien Arcade link in
 * every menu, and a floating button during play. Tapping either opens an
 * email draft to Panther Studios support with the game name, version,
 * platform, and screen size pre-filled. No backend needed; works from the
 * browser and the Android WebView shell (both hand mailto: links to the system).
 *
 * Version: games may define <meta name="game-version" content="v1.2.3"> in
 * their <head>; it is picked up automatically and shown on the load screen
 * and included in every report. Default is v1.0.0.
 *
 * Load with: <script src="../lib/panther-feedback.js" defer></script>
 */
(() => {
  "use strict";
  if (window.__pantherFeedback) return; // one per page
  window.__pantherFeedback = true;

  const SUPPORT_EMAIL = "pantherstudios.support@gmail.com";
  const GAME = (document.title || "Alien Arcade game").trim();
  const VERSION =
    document.querySelector('meta[name="game-version"]')?.content?.trim() ||
    "v1.0.0";

  function reportHref() {
    const subject = encodeURIComponent(
      `[Alien Arcade] Problem report — ${GAME} ${VERSION}`
    );
    const lines = [
      `Game: ${GAME}`,
      `Version: ${VERSION}`,
      `Where: ${location.href.split(/[?#]/)[0]}`,
      `Platform: ${navigator.platform || "unknown"} · ${navigator.userAgent.includes("Android") ? "Android" : "web"}`,
      `Screen: ${screen.width}x${screen.height} @${window.devicePixelRatio || 1}x`,
      "",
      "What happened:",
      "",
      "What you expected:",
      "",
    ];
    return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${encodeURIComponent(lines.join("\n"))}`;
  }

  const FLAG_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:5px"><path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/></svg>';

  // --- Menu links: duplicate every "Back to Alien Arcade" anchor with a report link.
  function addMenuLinks() {
    document.querySelectorAll('a[href*="AlienGameLauncher.html"]').forEach((link) => {
      const text = (link.textContent || "").toLowerCase();
      if (!text.includes("arcade")) return; // skip icon links etc.
      const next = link.nextElementSibling;
      if (next && next.classList && next.classList.contains("panther-report")) return;
      const clone = link.cloneNode(true);
      clone.classList.add("panther-report");
      // innerHTML (not textContent) so the flag icon renders as SVG, not literal text
      clone.innerHTML = `${FLAG_SVG}Report a problem`;
      clone.removeAttribute("style"); // drop one-off margins, keep class styling
      clone.style.marginTop = "6px";
      clone.setAttribute("href", reportHref());
      // In environments where mailto: does nothing (some embedded browsers),
      // copy the report to the clipboard and show the address instead of
      // dead-ending the tap.
      clone.addEventListener("click", (e) => {
        e.preventDefault();
        openMailWithFallback(clone.href);
      });
      link.insertAdjacentElement("afterend", clone);
    });
  }

  // Open the system mail client. If the page never gets backgrounded (no mail
  // app / handler available), fall back to copying the report to the clipboard
  // so the tap is never a dead end.
  let fallbackBusy = false;
  function openMailWithFallback(href) {
    if (fallbackBusy) return;
    fallbackBusy = true;
    let backgrounded = false;
    const onHide = () => { backgrounded = true; };
    document.addEventListener("visibilitychange", onHide, { once: true });
    window.addEventListener("pagehide", onHide, { once: true });
    try { window.location.href = href; } catch { /* ignore */ }
    setTimeout(() => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      fallbackBusy = false;
      if (!backgrounded && !document.hidden) copyReport(href);
    }, 1200);
  }

  // Clipboard fallback: put the full report text on the clipboard and tell the
  // user to paste it into an email to support.
  function copyReport(href) {
    const url = new URL(href);
    const body = url.searchParams.get("body") || "";
    const subject = url.searchParams.get("subject") || "";
    const text = `To: ${SUPPORT_EMAIL}\nSubject: ${subject}\n\n${body}`;
    const done = () => toast("Report copied — paste it into an email to " + SUPPORT_EMAIL);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch { /* ignore */ }
    ta.remove();
  }

  function toast(msg) {
    const t = document.createElement("div");
    t.textContent = msg;
    t.style.cssText =
      "position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:9999;" +
      "max-width:86vw;padding:10px 14px;border-radius:12px;background:#141436ee;" +
      "border:1px solid #554e7c;color:#eef0ff;font:600 13px system-ui,sans-serif;text-align:center;" +
      "box-shadow:0 8px 30px #0009;pointer-events:none;";
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }

  // --- Floating button during play (games fill menus dynamically, so watch the DOM).
  let fab = null;
  function ensureFab() {
    if (fab && fab.isConnected) { ensureVersion(true); return; }
    // Hide it while a menu overlay covers the screen — the menu links handle that case.
    const menuOpen = !!document.querySelector(
      '.arcade-menu, .menu:not([hidden]), [class*="menu"]:not([hidden])'
    );
    if (menuOpen) { fab?.remove(); ensureVersion(false); return; }
    fab = document.createElement("a");
    fab.className = "panther-fab";
    fab.setAttribute("href", reportHref());
    fab.setAttribute("aria-label", "Report a problem to Panther Studios");
    fab.title = "Report a problem";
    fab.innerHTML = FLAG_SVG;
    fab.addEventListener("click", (e) => {
      e.preventDefault();
      openMailWithFallback(reportHref());
    });
    document.body.appendChild(fab);
    ensureVersion(true);
  }

  function injectStyle() {
    const css = document.createElement("style");
    css.textContent = `
      .panther-report { opacity: .85; font-size: .85em; }
      .panther-fab {
        position: fixed; right: max(10px, env(safe-area-inset-right));
        bottom: max(10px, env(safe-area-inset-bottom)); z-index: 9998;
        display: grid; place-items: center; width: 38px; height: 38px;
        border-radius: 12px; border: 1px solid #2c3758; background: #161c35dd;
        color: #9fb4ef; text-decoration: none; opacity: .55;
      }
      .panther-fab:active { opacity: 1; }
      .panther-version {
        position: fixed; right: 12px; bottom: max(12px, env(safe-area-inset-bottom));
        z-index: 9997; color: #d5ddef; font-size: 12px; pointer-events: none;
        font-family: system-ui, sans-serif; opacity: .8;
      }
    `;
    document.head.appendChild(css);
  }

  // Version badge in the bottom-right corner, like Alien Defense's load screen.
  // Moves up when the floating report button is showing so they don't overlap.
  function ensureVersion(fabShowing) {
    let badge = document.querySelector(".panther-version");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "panther-version";
      badge.textContent = VERSION;
      document.body.appendChild(badge);
    }
    badge.style.bottom = fabShowing
      ? `calc(max(10px, env(safe-area-inset-bottom)) + 46px)`
      : "";
  }

  function start() {
    injectStyle();
    ensureVersion(false);
    addMenuLinks();
    // Menus are rebuilt constantly; re-scan on a light interval and DOM change.
    setInterval(() => { addMenuLinks(); ensureFab(); }, 1500);
    new MutationObserver(() => { addMenuLinks(); ensureFab(); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();