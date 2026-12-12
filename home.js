// Live data. The page asks /api/instagram for fresh numbers and posts.
  // If the request fails, the page keeps what it already shows.
  (function () {
    var endpoint = '/api/instagram';

    function put(key, value) {
      if (value === null || value === undefined || value === '') return;
      document.querySelectorAll('[data-live="' + key + '"]').forEach(function (el) {
        el.textContent = value;
      });
    }

    function dateLabel(iso) {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    function makeCard(post, index) {
      var link = document.createElement('a');
      link.className = 'card';
      link.href = post.permalink || 'https://www.instagram.com/loouis.xyz/';
      link.target = '_blank';
      link.rel = 'noopener';

      var img = document.createElement('img');
      img.loading = 'lazy';
      img.alt = post.title || 'Instagram post';
      if (post.thumbnail) img.src = post.thumbnail;

      var body = document.createElement('div');
      body.className = 'card-body';

      var tags = document.createElement('div');
      tags.className = 'card-tags';
      var tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = post.type === 'VIDEO' ? 'Reel' : 'Post';
      tags.appendChild(tag);
      if (index === 0) {
        var fresh = document.createElement('span');
        fresh.className = 'tag new';
        fresh.textContent = 'New';
        tags.appendChild(fresh);
      }

      var title = document.createElement('p');
      title.className = 'card-title';
      title.textContent = post.title || 'New post';

      var meta = document.createElement('p');
      meta.className = 'card-meta';
      var parts = [];
      if (post.likes !== null && post.likes !== undefined) parts.push(post.likes + ' likes');
      var when = dateLabel(post.timestamp);
      if (when) parts.push(when);
      meta.textContent = parts.join(' · ');

      body.appendChild(tags);
      body.appendChild(title);
      body.appendChild(meta);
      link.appendChild(img);
      link.appendChild(body);
      return link;
    }

    function renderPosts(posts) {
      var grid = document.getElementById('posts-grid');
      if (!grid || !posts.length) return;

      var fragment = document.createDocumentFragment();
      posts.slice(0, 6).forEach(function (post, index) {
        fragment.appendChild(makeCard(post, index));
      });

      grid.innerHTML = '';
      grid.appendChild(fragment);

      var note = document.getElementById('grid-note');
      if (note && posts.length > 1) note.remove();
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

        if (Array.isArray(data.posts) && data.posts.length) {
          renderPosts(data.posts);
          return;
        }

        if (!data.latest) return;
        put('title', data.latest.title);
        put('likes', data.latest.likes);
        put('date', dateLabel(data.latest.timestamp));
        if (data.latest.thumbnail) {
          var img = document.querySelector('img[data-live="thumb"]');
          if (img) img.src = data.latest.thumbnail;
        }
        if (data.latest.permalink) {
          document.querySelectorAll('[data-live-link]').forEach(function (a) {
            a.href = data.latest.permalink;
          });
        }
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
