(() => {
  'use strict';
  const STORAGE_KEY = 'nova-play-stats-v1';
  const $ = (id) => document.getElementById(id);
  let stats = { points: 0, games: 0, best: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved.points === 'number' && typeof saved.games === 'number') stats = saved;
  } catch (_) {}
  if ($('totalPoints')) $('totalPoints').textContent = stats.points;
  if ($('totalGames')) $('totalGames').textContent = stats.games;
  if ($('bestScore')) $('bestScore').textContent = stats.games ? stats.best : '—';
  const themeToggle = $('themeToggle');
  if (themeToggle) themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('nova-theme', next); } catch (_) {}
  });
})();
