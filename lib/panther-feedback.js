/* Panther Studios — shared in-game feedback widget.
 *
 * Adds a "Report a problem" action next to the Back to Alien Arcade link in
 * every menu. It never appears on the play screen. Tapping it opens an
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
    // Some games (Alien Defense) use a button instead of a link to go back to the arcade.
    document.querySelectorAll("button").forEach((button) => {
      if (!/back to alien arcade/i.test(button.textContent || "")) return;
      if (button.nextElementSibling?.classList.contains("panther-report")) return;
      const report = document.createElement("button");
      report.type = "button";
      report.className = `${button.className} panther-report`.trim();
      report.innerHTML = `${FLAG_SVG}Report a problem`;
      report.style.marginTop = "6px";
      report.addEventListener("click", (e) => {
        e.stopPropagation(); // the game's own menu handler must not see this tap
        openMailWithFallback(reportHref());
      });
      button.insertAdjacentElement("afterend", report);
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

  function injectStyle() {
    const css = document.createElement("style");
    css.textContent = `
      .panther-report { opacity: .85; font-size: .85em; }
      .panther-version {
        position: fixed; right: 12px; bottom: max(12px, env(safe-area-inset-bottom));
        z-index: 9997; color: #d5ddef; font-size: 12px; pointer-events: none;
        font-family: system-ui, sans-serif; opacity: .8;
      }
    `;
    document.head.appendChild(css);
  }

  // Version badge in the bottom-right corner, like Alien Defense's load screen.
  function ensureVersion() {
    if (document.querySelector(".panther-version")) return;
    const badge = document.createElement("span");
    badge.className = "panther-version";
    badge.textContent = VERSION;
    document.body.appendChild(badge);
  }

  function start() {
    injectStyle();
    ensureVersion();
    addMenuLinks();
    // Menus are rebuilt constantly; re-scan on a light interval and DOM change.
    setInterval(() => { addMenuLinks(); ensureVersion(); }, 1500);
    new MutationObserver(() => { addMenuLinks(); ensureVersion(); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();