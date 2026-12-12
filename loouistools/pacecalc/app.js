(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const form = $('#form');
  const distanceInput = $('#distance');
  const timeInput = $('#time');
  const message = $('#formMessage');
  const result = $('#result');

  if (!form || !distanceInput || !timeInput || !result || !message) return;

  // Accepte 75, 4:30, 18:45 ou 1:23:45. Les secondes restent inférieures à 60.
  const parseTime = value => {
    const raw = value.trim().replace(',', '.');
    if (!raw) return NaN;

    const parts = raw.split(':');
    if (parts.length > 3 || parts.some(part => part === '')) return NaN;

    const isNumber = part => /^\d+(?:\.\d+)?$/.test(part);
    const isInteger = part => /^\d+$/.test(part);

    if (parts.length === 1) {
      return isNumber(parts[0]) ? Number(parts[0]) : NaN;
    }

    if (parts.length === 2) {
      const [minutes, seconds] = parts;
      if (!isInteger(minutes) || !isNumber(seconds)) return NaN;
      const sec = Number(seconds);
      if (sec >= 60) return NaN;
      return Number(minutes) * 60 + sec;
    }

    const [hours, minutes, seconds] = parts;
    if (!isInteger(hours) || !isInteger(minutes) || !isNumber(seconds)) return NaN;
    const min = Number(minutes);
    const sec = Number(seconds);
    if (min >= 60 || sec >= 60) return NaN;
    return Number(hours) * 3600 + min * 60 + sec;
  };

  // Affiche toujours les secondes sur deux chiffres : 5:00, jamais 5:0.0.
  const formatTime = value => {
    const rounded = Math.round(value * 10) / 10;
    const minutes = Math.floor(rounded / 60);
    const seconds = rounded - minutes * 60;
    const secondsText = seconds.toFixed(1).replace(/\.0$/, '');
    const paddedSeconds = (seconds < 10 ? '0' : '') + secondsText;
    return minutes > 0 ? `${minutes}:${paddedSeconds}` : `${paddedSeconds} s`;
  };

  const showMessage = text => {
    message.textContent = text;
    message.hidden = !text;
  };

  [distanceInput, timeInput].forEach(input => {
    input.addEventListener('input', () => showMessage(''));
    input.addEventListener('change', () => showMessage(''));
  });

  form.addEventListener('submit', event => {
    event.preventDefault();

    const distance = Number(distanceInput.value);
    const seconds = parseTime(timeInput.value);

    if (!Number.isFinite(distance) || distance <= 0) {
      showMessage('Choisis une distance valide.');
      distanceInput.focus();
      return;
    }

    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 86400) {
      showMessage('Entre un chrono valide : 4:30, 18:45 ou 1:23:45.');
      timeInput.focus();
      return;
    }

    const distanceKm = distance / 1000;
    const pace = seconds / distanceKm;
    const speed = distanceKm / (seconds / 3600);
    const lap400 = seconds * (400 / distance);

    $('#sTime').textContent = formatTime(seconds);
    $('#pace').textContent = formatTime(pace);
    $('#speed').textContent = `${speed.toFixed(2)} km/h`;
    $('#lap400').textContent = formatTime(lap400);

    const marks = [100, 200, 400, 800, 1000, 1200, 1600, 2000, 3000, 5000]
      .filter(mark => mark < distance);
    const rows = [...new Set([...marks, distance])].sort((a, b) => a - b);
    const root = $('#splits');
    root.replaceChildren();

    rows.forEach(mark => {
      const row = document.createElement('div');
      row.className = 'sport-row';

      const label = document.createElement('strong');
      const value = document.createElement('span');
      label.textContent = mark >= 1000 ? `${mark / 1000} km` : `${mark} m`;
      value.textContent = formatTime(seconds * mark / distance);

      row.append(label, value);
      root.append(row);
    });

    showMessage('');
    result.hidden = false;
  });
})();
