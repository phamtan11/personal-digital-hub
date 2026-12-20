/*
 * Light/dark theme toggle: the site's only script (docs/adr/0007-theme-toggle-script.md).
 * Loaded without async/defer in <head>, so a saved choice applies before the first paint.
 * Without this script the theme simply follows the system setting.
 */
(function () {
  var root = document.documentElement;
  var system = window.matchMedia('(prefers-color-scheme: dark)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function read() {
    try {
      return localStorage.getItem('theme');
    } catch {
      return null;
    }
  }

  function current() {
    return root.dataset.theme || (system.matches ? 'dark' : 'light');
  }

  function sync() {
    var pressed = String(current() === 'dark');
    document.querySelectorAll('[data-theme-toggle]').forEach(function (button) {
      button.setAttribute('aria-pressed', pressed);
    });
  }

  function apply(theme) {
    root.dataset.theme = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Storage can be blocked; the choice then lasts for this page only.
    }
    sync();
  }

  var saved = read();
  if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
  root.dataset.js = '';

  document.addEventListener('click', function (event) {
    var target = event.target;
    var button = target instanceof Element ? target.closest('[data-theme-toggle]') : null;
    if (!button) return;
    var next = current() === 'dark' ? 'light' : 'dark';
    if (document.startViewTransition && !reduceMotion.matches) {
      document.startViewTransition(function () {
        apply(next);
      });
    } else {
      apply(next);
    }
  });

  document.addEventListener('DOMContentLoaded', sync);
  system.addEventListener('change', sync);
})();
