// Shared shell for the /ambient pages: fullscreen canvas loop, controls,
// a sound button (off by default, Web Audio only) and the same 4 s idle fade
// as /sky. Each page calls Ambient.init({...}) with its own scene and sound.
(function () {
  'use strict';

  var IDLE_MS = 4000;

  // Noise buffers for the synthesized sounds (white, pink or brown).
  function noiseBuffer(ctx, seconds, kind) {
    var rate = ctx.sampleRate;
    var len = Math.max(1, Math.floor(rate * seconds));
    var buf = ctx.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var data = buf.getChannelData(ch);
      var last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        var out;
        if (kind === 'pink') {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          out = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
        } else if (kind === 'brown') {
          last = (last + 0.02 * white) / 1.02;
          out = last * 3.5;
        } else {
          out = white * 0.6;
        }
        data[i] = out;
      }
    }
    return buf;
  }

  function noiseSource(ctx, buffer) {
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    return src;
  }

  function gainNode(ctx, value) {
    var g = ctx.createGain();
    g.gain.value = value;
    return g;
  }

  function init(config) {
    var canvas = document.getElementById('scene');
    if (!canvas) return null;
    var g = canvas.getContext('2d', { alpha: false });

    var root = document.documentElement;
    var controlValues = {};
    var dragging = false;

    // Build the UI: top-left text and controls, sound button top-right, footer.
    var wrap = document.createElement('div');
    wrap.className = 'amb-wrap';

    var top = document.createElement('header');
    top.className = 'amb-top';

    var info = document.createElement('div');
    info.className = 'amb-info';
    var h1 = document.createElement('h1');
    h1.textContent = config.title || 'Ambient';
    info.appendChild(h1);
    if (config.subtitle) {
      var sub = document.createElement('p');
      sub.className = 'amb-sub';
      sub.textContent = config.subtitle;
      info.appendChild(sub);
    }

    var controls = config.controls || [];
    var controlsEl = document.createElement('div');
    controlsEl.className = 'amb-controls';
    controls.forEach(function (c) {
      controlValues[c.id] = c.value;
      var box = document.createElement('div');
      box.className = 'amb-control';
      var label = document.createElement('label');
      label.htmlFor = 'ctl-' + c.id;
      label.textContent = c.label;
      var input = document.createElement('input');
      input.type = 'range';
      input.id = 'ctl-' + c.id;
      input.min = c.min;
      input.max = c.max;
      input.step = c.step || 1;
      input.value = c.value;
      input.setAttribute('aria-label', c.label);
      var out = document.createElement('output');
      out.htmlFor = input.id;
      var fmt = c.format || function (v) { return String(v); };
      out.textContent = fmt(c.value);
      input.addEventListener('input', function () {
        var v = Number(input.value);
        controlValues[c.id] = v;
        out.textContent = fmt(v);
        if (typeof config.onControl === 'function') config.onControl(c.id, v, api);
      });
      input.addEventListener('pointerdown', function () {
        dragging = true;
        wake();
      });
      box.appendChild(label);
      box.appendChild(input);
      box.appendChild(out);
      controlsEl.appendChild(box);
    });
    if (controls.length) info.appendChild(controlsEl);
    top.appendChild(info);

    var soundBtn = document.createElement('button');
    soundBtn.type = 'button';
    soundBtn.className = 'amb-sound';
    soundBtn.textContent = 'Sound off';
    soundBtn.setAttribute('aria-pressed', 'false');
    top.appendChild(soundBtn);
    wrap.appendChild(top);

    var footer = document.createElement('footer');
    footer.className = 'amb-footer';
    var links = document.createElement('div');
    links.className = 'amb-links';
    [['/', 'Home'], ['/ambient', 'Ambient'], ['/press', 'Press kit'], ['https://www.instagram.com/loouis.xyz/', 'Instagram']].forEach(function (item, i) {
      var a = document.createElement('a');
      a.href = item[0];
      a.textContent = item[1];
      if (i === 3) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      links.appendChild(a);
    });
    footer.appendChild(links);
    var note = document.createElement('span');
    note.textContent = '© 2026 — loouis.xyz. Sound made in your browser. No cookies and no advertising.';
    footer.appendChild(note);
    wrap.appendChild(footer);
    document.body.appendChild(wrap);

    // ----- Idle fade: same rule as /sky (4 s, fade .8 s) -----

    var idleTimer = null;
    var isIdle = false;

    function shouldStayAwake() {
      return dragging || (typeof config.isBusy === 'function' && !!config.isBusy());
    }

    function cancelIdle() {
      if (idleTimer) {
        clearTimeout(idleTimer);
        idleTimer = null;
      }
    }

    function checkIdle() {
      idleTimer = null;
      if (shouldStayAwake()) {
        idleTimer = setTimeout(checkIdle, 1000);
        return;
      }
      isIdle = true;
      root.classList.add('is-idle');
    }

    function scheduleIdle() {
      cancelIdle();
      idleTimer = setTimeout(checkIdle, IDLE_MS);
    }

    function wake() {
      if (isIdle) {
        isIdle = false;
        root.classList.remove('is-idle');
      }
      scheduleIdle();
    }

    window.addEventListener('pointerup', function () {
      if (dragging) {
        dragging = false;
        wake();
      }
    }, { passive: true });
    window.addEventListener('pointercancel', function () {
      if (dragging) {
        dragging = false;
        wake();
      }
    }, { passive: true });
    ['mousemove', 'mousedown', 'pointermove', 'pointerdown', 'touchstart', 'touchmove', 'wheel', 'scroll'].forEach(function (name) {
      window.addEventListener(name, wake, { passive: true });
    });
    window.addEventListener('keydown', wake);

    // ----- Sound: Web Audio, created only on click, off by default -----

    var audio = { ctx: null, master: null, engine: null, on: false };
    var api = {
      sound: function () { return audio.engine; },
      control: function (id) { return controlValues[id]; },
      wake: wake
    };

    function updateSoundUi() {
      soundBtn.textContent = audio.on ? 'Sound on' : 'Sound off';
      soundBtn.setAttribute('aria-pressed', audio.on ? 'true' : 'false');
      soundBtn.classList.toggle('is-on', audio.on);
    }

    function enableSound() {
      if (!config.sound) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        soundBtn.textContent = 'No sound';
        soundBtn.disabled = true;
        return;
      }
      try {
        if (!audio.ctx) {
          audio.ctx = new AC();
          audio.master = audio.ctx.createGain();
          audio.master.gain.value = 0;
          audio.master.connect(audio.ctx.destination);
        }
        if (audio.ctx.state === 'suspended' && audio.ctx.resume) audio.ctx.resume();
        if (audio.engine) {
          try { audio.engine.dispose(); } catch (e) {}
          audio.engine = null;
        }
        audio.engine = config.sound.create(audio.ctx, audio.master, api);
        audio.engine.start();
        var t = audio.ctx.currentTime;
        audio.master.gain.cancelScheduledValues(t);
        audio.master.gain.setValueAtTime(0.0001, t);
        audio.master.gain.linearRampToValueAtTime(1, t + 0.5);
        audio.on = true;
      } catch (e) {
        audio.on = false;
        audio.engine = null;
        soundBtn.textContent = 'No sound';
        soundBtn.disabled = true;
      }
      updateSoundUi();
    }

    function disableSound() {
      audio.on = false;
      updateSoundUi();
      if (!audio.ctx || !audio.engine) {
        audio.engine = null;
        return;
      }
      var t = audio.ctx.currentTime;
      audio.master.gain.cancelScheduledValues(t);
      audio.master.gain.setValueAtTime(Math.max(0.0001, audio.master.gain.value), t);
      audio.master.gain.linearRampToValueAtTime(0, t + 0.3);
      var e = audio.engine;
      audio.engine = null;
      setTimeout(function () {
        try { e.dispose(); } catch (err) {}
      }, 360);
    }

    soundBtn.addEventListener('click', function () {
      wake();
      if (audio.on) disableSound();
      else enableSound();
    });

    // ----- Scene and animation loop -----

    var width = Math.max(1, window.innerWidth);
    var height = Math.max(1, window.innerHeight);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    var env = {
      canvas: canvas,
      ctx: g,
      w: width,
      h: height,
      dpr: dpr,
      sound: function () { return audio.engine; },
      control: function (id) { return controlValues[id]; }
    };

    var scene = config.setup ? config.setup(env) : null;
    if (scene && scene.resize) scene.resize(width, height, dpr);

    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      env.w = width;
      env.h = height;
      env.dpr = dpr;
      if (scene && scene.resize) scene.resize(width, height, dpr);
    }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 80);
    }, { passive: true });

    var lastTime = 0;
    function frame(now) {
      if (!lastTime) lastTime = now;
      var dt = (now - lastTime) / 1000;
      lastTime = now;
      if (dt > 0.05) dt = 0.05;
      if (scene && scene.frame) scene.frame(dt, now / 1000);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    updateSoundUi();
    wake();

    return {
      wake: wake,
      env: env,
      sound: function () { return audio.engine; }
    };
  }

  window.Ambient = {
    IDLE_MS: IDLE_MS,
    init: init,
    noiseBuffer: noiseBuffer,
    noiseSource: noiseSource,
    gain: gainNode
  };
})();
