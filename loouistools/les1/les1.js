(() => {
'use strict';
const $ = id => document.getElementById(id);
const model = window.LES1_MODEL;
const canvas = $('board');
const ctx = canvas.getContext('2d');

if (!model || model.format !== 'SnakeAI-DQN' ||
    model.environment?.stateInputs !== 11 ||
    model.architecture?.join(',') !== '11,64,64,3') {
  $('status').textContent = 'Erreur : le modèle LES1 ne peut pas être chargé.';
  $('toggleBtn').disabled = true;
  return;
}

const SIZE = model.environment.grid;
const CANVAS_SIZE = canvas.width;
const CELL = CANVAS_SIZE / SIZE;
const DIRECTIONS = [
  {x:0,y:-1}, {x:1,y:0}, {x:0,y:1}, {x:-1,y:0}
];
const ACTIONS = ['À gauche', 'Tout droit', 'À droite'];
const MAX_STEPS_PER_EPISODE = 2500;

let snake, food, direction;
let running = false, timer = null, loopTimer = null, loopMode = false;
let steps = 0, score = 0, best = Number(model.training?.bestScore || 0);
let games = [];
let visited = new Map();

const same = (a,b) => a.x === b.x && a.y === b.y;
const vector = (offset = 0) => DIRECTIONS[(direction + offset + 4) % 4];

function initStats() {
  const t = model.training || {};
  const items = [
    ['Épisodes terminés', Number(t.episode || 0).toLocaleString('fr-BE')],
    ['Meilleur score', (t.bestScore || 0) + ' pommes'],
    ['Pas d’entraînement', Number(t.totalSteps || 0).toLocaleString('fr-BE')],
    ['Dernière mise à jour cible', Number(t.lastTargetUpdate || 0).toLocaleString('fr-BE')],
    ['Epsilon actuel', t.epsilon ?? '—'],
    ['Epsilon minimum', t.epsilonMin ?? '—'],
    ['Décroissance epsilon', t.epsilonDecay ?? '—'],
    ['Learning rate', t.learningRate ?? '—'],
    ['Gamma', t.gamma ?? '—'],
    ['Batch size', t.batchSize ?? '—']
  ];
  $('trainingStats').innerHTML = items.map(([name,value]) =>
    '<div class="les-meta-item"><small>' + name + '</small><strong>' + value + '</strong></div>'
  ).join('');
}

function newFood() {
  const occupied = new Set(snake.map(p => p.x + ',' + p.y));
  if (occupied.size >= SIZE * SIZE) return null;
  let p;
  do {
    p = {x:Math.floor(Math.random()*SIZE), y:Math.floor(Math.random()*SIZE)};
  } while (occupied.has(p.x + ',' + p.y));
  return p;
}

function stop() {
  running = false;
  if (timer !== null) { clearInterval(timer); timer = null; }
  if (loopTimer !== null) { clearTimeout(loopTimer); loopTimer = null; }
  if ($('toggleBtn')) $('toggleBtn').textContent = '▶ Lancer LES1';
}

function reset() {
  stop();
  const center = Math.floor(SIZE / 2);
  snake = [{x:center,y:center},{x:center-1,y:center},{x:center-2,y:center}];
  direction = 1;
  steps = 0;
  score = 0;
  visited.clear();
  food = newFood();
  $('score').textContent = '0';
  $('steps').textContent = '0';
  $('liveState').textContent = 'Prêt';
  $('status').textContent = 'Modèle chargé. Prêt à jouer.';
  $('toggleBtn').textContent = '▶ Lancer LES1';
  draw();
}

function isDanger(v) {
  const head = snake[0];
  const x = head.x + v.x;
  const y = head.y + v.y;
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return 1;
  // Comme pendant l'entraînement, la queue ne compte pas comme obstacle
  // lorsqu'elle va avancer au prochain déplacement.
  return snake.slice(0,-1).some(p => p.x === x && p.y === y) ? 1 : 0;
}

/*
 * Encodage repris du getState() du programme d'entraînement fourni :
 * danger devant/droite/gauche, direction en one-hot,
 * dx et dy signés normalisés, puis leurs valeurs absolues normalisées.
 */
function getState() {
  const front = vector(0);
  const right = vector(1);
  const left = vector(-1);
  const head = snake[0];
  const dx = food ? food.x - head.x : 0;
  const dy = food ? food.y - head.y : 0;

  return [
    isDanger(front),
    isDanger(right),
    isDanger(left),
    front.x === 0 && front.y === -1 ? 1 : 0,
    front.x === 1 && front.y === 0 ? 1 : 0,
    front.x === 0 && front.y === 1 ? 1 : 0,
    front.x === -1 && front.y === 0 ? 1 : 0,
    dx / SIZE,
    dy / SIZE,
    Math.abs(dx) / SIZE,
    Math.abs(dy) / SIZE
  ];
}

/* Inférence pure : les poids du JSON sont uniquement lus, jamais modifiés. */
function predict(input) {
  let activations = input.slice();
  for (let layer = 0; layer < model.online.weights.length; layer++) {
    const weights = model.online.weights[layer];
    const biases = model.online.biases[layer];
    const output = new Array(weights.length);
    for (let neuron = 0; neuron < weights.length; neuron++) {
      let sum = biases[neuron];
      for (let i = 0; i < activations.length; i++) {
        sum += weights[neuron][i] * activations[i];
      }
      output[neuron] = layer === model.online.weights.length - 1
        ? sum
        : Math.max(0, sum);
    }
    activations = output;
  }
  return activations;
}

function finish(message = 'Collision : fin de partie.') {
  stop();
  best = Math.max(best, score);
  $('best').textContent = String(best);
  $('liveState').textContent = 'Partie terminée';
  $('status').textContent = message + ' Score : ' + score + '.';
  $('toggleBtn').textContent = '↻ Relancer LES1';

  games.unshift({
    score,
    steps,
    at: new Date().toLocaleTimeString('fr-BE',{hour:'2-digit',minute:'2-digit'})
  });
  games = games.slice(0,8);
  $('history').innerHTML = games.map((g,i) =>
    '<li><span>Partie ' + (games.length-i) + ' · ' + g.score +
    ' pomme(s)</span><small>' + g.steps + ' pas · ' + g.at + '</small></li>'
  ).join('');

  if (loopMode) {
    $('status').textContent = message + ' Score : ' + score + '. Nouvelle partie automatique…';
    loopTimer = setTimeout(() => {
      loopTimer = null;
      if (loopMode) { reset(); start(); }
    }, 900);
  }
}

function move() {
  if (!food) { finish('Plateau rempli !'); return; }

  const observation = getState();
  const qValues = predict(observation);

  // L'ordre des sorties est celui du code d'entraînement :
  // 0 = gauche, 1 = tout droit, 2 = droite.
  let action = 0;
  for (let i = 1; i < qValues.length; i++) {
    if (qValues[i] > qValues[action]) action = i;
  }

  if (action === 0) direction = (direction + 3) % 4;
  if (action === 2) direction = (direction + 1) % 4;

  const v = vector(0);
  const head = {x:snake[0].x + v.x, y:snake[0].y + v.y};
  const eating = same(head, food);
  const collisionBody = eating ? snake : snake.slice(0,-1);

  if (head.x < 0 || head.x >= SIZE || head.y < 0 || head.y >= SIZE ||
      collisionBody.some(p => same(p,head))) {
    finish();
    return;
  }

  snake.unshift(head);
  if (eating) {
    score++;
    food = newFood();
    visited.clear();
  } else {
    snake.pop();
  }
  steps++;

  // Coupe les cycles où le modèle répète exactement le même état.
  const key = [head.x,head.y,direction,food?.x ?? -1,food?.y ?? -1].join(',');
  const repetitions = (visited.get(key) || 0) + 1;
  visited.set(key,repetitions);
  if (repetitions >= 4) {
    draw();
    finish('Comportement répétitif détecté : nouvelle partie.');
    return;
  }

  $('score').textContent = String(score);
  $('steps').textContent = String(steps);
  $('best').textContent = String(Math.max(best,score));
  draw();

  if (steps >= MAX_STEPS_PER_EPISODE) {
    finish('Limite de 2 500 pas atteinte.');
  } else if (!food) {
    finish('Plateau rempli !');
  }
}

function draw() {
  ctx.clearRect(0,0,CANVAS_SIZE,CANVAS_SIZE);

  // Fond gris clair et quadrillage gris, comme sur le jeu d'entraînement.
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0,0,CANVAS_SIZE,CANVAS_SIZE);
  ctx.strokeStyle = '#dbe3ec';
  ctx.lineWidth = 1;
  for (let i = 0; i <= SIZE; i++) {
    const p = i * CELL;
    ctx.beginPath();
    ctx.moveTo(p,0);
    ctx.lineTo(p,CANVAS_SIZE);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0,p);
    ctx.lineTo(CANVAS_SIZE,p);
    ctx.stroke();
  }

  // Pomme rouge carrée, occupant exactement une case.
  if (food) {
    ctx.fillStyle = '#ef4760';
    ctx.fillRect(food.x * CELL, food.y * CELL, CELL, CELL);
  }

  // Serpent vert, composé de cases carrées, sans yeux ni décorations.
  snake.forEach((part,index) => {
    ctx.fillStyle = index === 0 ? '#15803d' : '#4ade80';
    ctx.fillRect(part.x * CELL, part.y * CELL, CELL, CELL);
  });
}
function start() {
  if (running) return;
  if ($('liveState').textContent === 'Partie terminée') reset();
  running = true;
  $('liveState').textContent = 'En action';
  $('toggleBtn').textContent = 'Ⅱ Pause';
  $('status').textContent = 'LES1 joue avec les poids du modèle exporté.';
  timer = setInterval(move, 1000 / Number($('speed').value));
}

$('toggleBtn').addEventListener('click', () => {
  if (running) {
    stop();
    $('liveState').textContent = 'En pause';
    $('status').textContent = 'Partie en pause.';
  } else {
    start();
  }
});

$('stepBtn').addEventListener('click', () => {
  if (running) return;
  if ($('liveState').textContent === 'Partie terminée') reset();
  $('liveState').textContent = 'Pas unique';
  move();
});

$('resetBtn').addEventListener('click', reset);

$('loopBtn').addEventListener('click', () => {
  loopMode = !loopMode;
  $('loopBtn').textContent = 'Boucle : ' + (loopMode ? 'activée' : 'désactivée');
  $('loopBtn').setAttribute('aria-pressed',String(loopMode));
  if (loopMode && !running) start();
  if (!loopMode && loopTimer !== null) {
    clearTimeout(loopTimer);
    loopTimer = null;
  }
});

$('speed').addEventListener('input', () => {
  $('speedLabel').textContent = $('speed').value + ' pas/s';
  if (running) {
    clearInterval(timer);
    timer = setInterval(move, 1000 / Number($('speed').value));
  }
});

initStats();
$('best').textContent = String(best);
$('speedLabel').textContent = $('speed').value + ' pas/s';
reset();
})();