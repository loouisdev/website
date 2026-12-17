// Live counters. The page asks /api/instagram for fresh numbers.
  // If the request fails, the page keeps what it already shows.
  (function () {
    var endpoint = '/api/instagram';

    function put(key, value) {
      if (value === null || value === undefined || value === '') return;
      document.querySelectorAll('[data-live="' + key + '"]').forEach(function (el) {
        el.textContent = value;
      });
    }

    function getJson(url) {
      return fetch(url, { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('status ' + res.status);
        return res.json();
      });
    }

    // Fresh numbers first. If the API is down or has no token, read the
    // saved file that the hourly GitHub job keeps up to date.
    getJson(endpoint)
      .catch(function () {
        return getJson('/data/instagram.json');
      })
      .then(function (data) {
        put('posts', data.posts_count);
        put('followers', data.followers_count);
        put('following', data.follows_count);
      })
      .catch(function () {
        // No live data. The page keeps what it already shows.
      });
  })();

// Fade each block in when it reaches the screen.
  (function () {
    var blocks = document.querySelectorAll('.reveal');

    if (!('IntersectionObserver' in window)) {
      blocks.forEach(function (block) { block.classList.add('in'); });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    blocks.forEach(function (block) { observer.observe(block); });
  })();
