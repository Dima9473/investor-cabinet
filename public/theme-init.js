(() => {
  try {
    const stored = localStorage.getItem('data-theme');
    let theme = stored;

    if (stored !== 'dark' && stored !== 'light') {
      theme = matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    }

    document.documentElement.dataset.theme = theme;
  } catch {
    document.documentElement.dataset.theme = 'dark';
  }
})();
