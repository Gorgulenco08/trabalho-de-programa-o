(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = 'nova-play-stats-v1';
  const state = { activeGame: null, memory: null, quiz: null, number: null, stats: loadStats() };

  function loadStats() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (value && typeof value.points === 'number' && typeof value.games === 'number') return value;
    } catch (_) {}
    return { points: 0, games: 0, best: 0 };
  }

  function saveStats() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.stats)); } catch (_) {}
    renderStats();
  }

  function renderStats() {
    $('totalPoints').textContent = state.stats.points;
    $('totalGames').textContent = state.stats.games;
    $('bestScore').textContent = state.stats.games ? state.stats.best : '—';
  }

  function finishGame(score, message) {
    const safeScore = Math.max(0, Math.round(score));
    state.stats.points += safeScore;
    state.stats.games += 1;
    state.stats.best = Math.max(state.stats.best, safeScore);
    saveStats();
    $('gameMount').innerHTML = `
      <div class="result-panel">
        <div class="result-icon">✦</div>
        <h3>Desafio concluído!</h3>
        <div class="result-score">+${safeScore}</div>
        <p>${message}<br>Ganhaste <strong>${safeScore} pontos PLAY</strong>.</p>
        <div class="game-controls">
          <button class="primary-button" id="playAgain">JOGAR NOVAMENTE</button>
          <button class="secondary-button" id="resultHome">VER OS JOGOS</button>
        </div>
      </div>`;
    $('playAgain').addEventListener('click', () => openGame(state.activeGame));
    $('resultHome').addEventListener('click', showHome);
  }

  function showHome() {
    if (document.body.dataset.game) { window.location.href = '../play.html'; return; }
    if (state.number?.interval) {
      clearInterval(state.number.interval);
      state.number.interval = null;
    }
    state.activeGame = null;
    $('gameView').classList.add('hidden');
    $('playHome').classList.remove('hidden');
    document.querySelector('.stats-grid').classList.remove('hidden');
    $('games').classList.remove('hidden');
    $('playHome').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openGame(name) {
    state.activeGame = name;
    $('playHome').classList.add('hidden');
    $('games').classList.add('hidden');
    document.querySelector('.stats-grid').classList.add('hidden');
    $('gameView').classList.remove('hidden');
    $('gameView').scrollIntoView({ behavior: 'smooth', block: 'start' });
    const tags = { memory: 'MEMÓRIA', quiz: 'CONHECIMENTO', number: 'RACIOCÍNIO', void: 'AÇÃO / SOBREVIVÊNCIA' };
    $('activeGameTag').textContent = tags[name];
    if (name === 'memory') startMemory();
    if (name === 'quiz') startQuiz();
    if (name === 'number') startNumber();
  }

  // MEMORY CHALLENGE
  const memorySymbols = ['✦', '◈', '◉', '⬡', '✿', '☾', '♢', '✧'];
  function startMemory() {
    const deck = [...memorySymbols, ...memorySymbols].sort(() => Math.random() - .5);
    state.memory = { deck, open: [], matched: [], moves: 0, locked: false, startedAt: Date.now() };
    $('gameMount').innerHTML = `
      <h2 class="game-title">Memory Challenge</h2>
      <p class="game-subtitle">Encontra os 8 pares. Memoriza as posições e tenta usar o mínimo de jogadas.</p>
      <div class="game-status"><span>Jogadas: <strong id="memoryMoves">0</strong></span><span>Pares: <strong id="memoryPairs">0/8</strong></span></div>
      <div class="memory-board" id="memoryBoard"></div>
      <p class="feedback" id="memoryFeedback">Seleciona duas cartas para começar.</p>
      <div class="game-controls"><button class="secondary-button" id="restartMemory">RECOMEÇAR</button></div>`;
    const board = $('memoryBoard');
    deck.forEach((symbol, index) => {
      const button = document.createElement('button');
      button.className = 'memory-tile';
      button.type = 'button';
      button.textContent = '?';
      button.setAttribute('aria-label', `Carta ${index + 1}, escondida`);
      button.addEventListener('click', () => flipMemory(index));
      board.append(button);
    });
    $('restartMemory').addEventListener('click', startMemory);
  }

  function flipMemory(index) {
    const game = state.memory;
    if (!game || game.locked || game.open.includes(index) || game.matched.includes(index)) return;
    const tile = $('memoryBoard').children[index];
    tile.textContent = game.deck[index];
    tile.classList.add('revealed');
    tile.setAttribute('aria-label', `Carta ${index + 1}: ${game.deck[index]}`);
    game.open.push(index);
    if (game.open.length < 2) return;

    game.moves += 1;
    $('memoryMoves').textContent = game.moves;
    const [a, b] = game.open;
    if (game.deck[a] === game.deck[b]) {
      game.matched.push(a, b);
      [a, b].forEach((i) => $('memoryBoard').children[i].classList.add('matched'));
      game.open = [];
      $('memoryPairs').textContent = `${game.matched.length / 2}/8`;
      $('memoryFeedback').textContent = 'Par encontrado! Continua assim.';
      if (game.matched.length === game.deck.length) {
        const seconds = Math.round((Date.now() - game.startedAt) / 1000);
        const score = Math.max(30, 160 - (game.moves - 8) * 7 - Math.floor(seconds / 5));
        setTimeout(() => finishGame(score, `Terminaste em ${game.moves} jogadas e ${seconds} segundos.`), 450);
      }
    } else {
      game.locked = true;
      $('memoryFeedback').textContent = 'Não foi um par. Tenta outra combinação.';
      setTimeout(() => {
        [a, b].forEach((i) => {
          const card = $('memoryBoard').children[i];
          card.textContent = '?';
          card.classList.remove('revealed');
          card.setAttribute('aria-label', `Carta ${i + 1}, escondida`);
        });
        game.open = [];
        game.locked = false;
      }, 750);
    }
  }

  // QUICK QUIZ — perguntas incluídas localmente nesta primeira versão.
  const quizQuestions = [
    { q: 'Qual é o planeta conhecido como Planeta Vermelho?', a: ['Vénus', 'Marte', 'Júpiter', 'Mercúrio'], c: 1, e: 'Marte apresenta uma superfície rica em óxidos de ferro.' },
    { q: 'Quanto é 12 × 8?', a: ['86', '92', '96', '108'], c: 2, e: '12 multiplicado por 8 é igual a 96.' },
    { q: 'Qual é a linguagem usada para estruturar páginas web?', a: ['HTML', 'SQL', 'Python', 'C#'], c: 0, e: 'HTML define a estrutura e o conteúdo de uma página web.' },
    { q: 'Qual é o maior oceano da Terra?', a: ['Atlântico', 'Índico', 'Ártico', 'Pacífico'], c: 3, e: 'O oceano Pacífico é o maior e mais profundo.' },
    { q: 'Qual é o símbolo químico da água?', a: ['CO₂', 'H₂O', 'O₂', 'NaCl'], c: 1, e: 'Uma molécula de água contém dois átomos de hidrogénio e um de oxigénio.' },
    { q: 'Quantos lados tem um hexágono?', a: ['5', '6', '7', '8'], c: 1, e: 'O prefixo hexa- significa seis.' },
    { q: 'Quem escreveu “Os Lusíadas”?', a: ['Fernando Pessoa', 'Eça de Queirós', 'Luís de Camões', 'José Saramago'], c: 2, e: 'Luís de Camões é o autor da epopeia Os Lusíadas.' },
    { q: 'Qual destes é um sistema de gestão de bases de dados?', a: ['PostgreSQL', 'CSS', 'Figma', 'HTML'], c: 0, e: 'PostgreSQL é um sistema relacional de gestão de bases de dados.' },
    { q: 'A que temperatura ferve a água ao nível do mar?', a: ['50 °C', '80 °C', '100 °C', '120 °C'], c: 2, e: 'Em condições normais de pressão, a água ferve a 100 °C.' },
    { q: 'Qual é o resultado de 3² + 4²?', a: ['12', '25', '49', '7'], c: 1, e: '3² é 9 e 4² é 16; a soma é 25.' },
    { q: 'Qual é a capital de Itália?', a: ['Madrid', 'Atenas', 'Roma', 'Lisboa'], c: 2, e: 'Roma é a capital de Itália.' },
    { q: 'Que unidade mede a intensidade da corrente elétrica?', a: ['Volt', 'Watt', 'Ampere', 'Ohm'], c: 2, e: 'A corrente elétrica é medida em amperes.' }
  ];

  function startQuiz() {
    const questions = [...quizQuestions].sort(() => Math.random() - .5).slice(0, 10);
    state.quiz = { questions, index: 0, score: 0, answered: false };
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const game = state.quiz;
    const q = game.questions[game.index];
    $('gameMount').innerHTML = `
      <h2 class="game-title">Quick Quiz</h2>
      <p class="game-subtitle">10 perguntas · Escolhe a resposta correta.</p>
      <div class="quiz-progress"><span style="width:${game.index / game.questions.length * 100}%"></span></div>
      <div class="game-status"><span>Pergunta: <strong>${game.index + 1}/10</strong></span><span>Pontos: <strong>${game.score}</strong></span></div>
      <h3 class="quiz-question">${q.q}</h3>
      <div class="quiz-options" id="quizOptions"></div>
      <p class="feedback" id="quizFeedback">Seleciona uma resposta.</p>
      <div class="game-controls"><button class="primary-button" id="nextQuestion" disabled>${game.index === 9 ? 'VER RESULTADO' : 'PRÓXIMA PERGUNTA'}</button></div>`;
    q.a.forEach((answer, index) => {
      const button = document.createElement('button');
      button.className = 'quiz-option';
      button.type = 'button';
      button.textContent = `${String.fromCharCode(65 + index)}. ${answer}`;
      button.addEventListener('click', () => answerQuiz(index));
      $('quizOptions').append(button);
    });
    $('nextQuestion').addEventListener('click', () => {
      if (!game.answered) return;
      if (game.index === 9) {
        const points = game.score * 10;
        finishGame(points, `Acertaste em ${game.score} de 10 perguntas.`);
      } else {
        game.index += 1;
        game.answered = false;
        renderQuizQuestion();
      }
    });
  }

  function answerQuiz(index) {
    const game = state.quiz;
    if (game.answered) return;
    game.answered = true;
    const q = game.questions[game.index];
    const buttons = [...$('quizOptions').children];
    buttons.forEach((button, i) => {
      button.disabled = true;
      if (i === q.c) button.classList.add('correct');
      else if (i === index) button.classList.add('wrong');
    });
    if (index === q.c) {
      game.score += 1;
      $('quizFeedback').textContent = `Correto! ${q.e}`;
    } else {
      $('quizFeedback').textContent = `Não é essa. ${q.e}`;
    }
    $('gameMount').querySelector('.quiz-progress span').style.width = `${(game.index + 1) / 10 * 100}%`;
    $('gameMount').querySelector('.game-status span:last-child strong').textContent = game.score;
    $('nextQuestion').disabled = false;
    game.answered = true;
  }

  // NUMBER RUSH
  function makeProblem() {
    const ops = ['+', '-', '×'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a = Math.floor(Math.random() * 12) + 2;
    let b = Math.floor(Math.random() * 10) + 1;
    if (op === '-' && b > a) [a, b] = [b, a];
    const answer = op === '+' ? a + b : op === '-' ? a - b : a * b;
    return { text: `${a} ${op} ${b}`, answer };
  }

  function startNumber() {
    state.number = { score: 0, time: 30, problem: makeProblem(), interval: null, ended: false };
    $('gameMount').innerHTML = `
      <h2 class="game-title">Number Rush</h2>
      <p class="game-subtitle">30 segundos. Resolve o máximo de operações que conseguires.</p>
      <div class="game-status"><span>Tempo: <strong id="numberTime">30s</strong></span><span>Acertos: <strong id="numberScore">0</strong></span></div>
      <div class="number-panel">
        <div class="number-equation" id="numberEquation"></div>
        <form id="numberForm" class="game-controls">
          <input class="number-answer" id="numberAnswer" type="number" inputmode="numeric" autocomplete="off" placeholder="Resposta" aria-label="A tua resposta" required>
          <button class="primary-button" type="submit">RESPONDER</button>
        </form>
        <p class="feedback" id="numberFeedback">Carrega em começar quando estiveres pronto.</p>
      </div>
      <div class="game-controls"><button class="primary-button" id="startNumber">COMEÇAR</button></div>`;
    $('numberEquation').textContent = '—';
    $('numberForm').addEventListener('submit', submitNumber);
    $('startNumber').addEventListener('click', beginNumber);
  }

  function beginNumber() {
    const game = state.number;
    if (!game || game.interval || game.ended) return;
    $('startNumber').disabled = true;
    $('numberFeedback').textContent = 'Vamos! Responde o mais depressa possível.';
    nextNumberProblem();
    $('numberAnswer').focus();
    game.interval = setInterval(() => {
      game.time -= 1;
      $('numberTime').textContent = `${game.time}s`;
      if (game.time <= 0) {
        clearInterval(game.interval);
        game.interval = null;
        game.ended = true;
        $('numberAnswer').disabled = true;
        $('gameMount').querySelector('#numberForm button').disabled = true;
        finishGame(game.score * 5, `Acertaste em ${game.score} operações durante os 30 segundos.`);
      }
    }, 1000);
  }

  function nextNumberProblem() {
    const game = state.number;
    game.problem = makeProblem();
    $('numberEquation').textContent = game.problem.text;
    $('numberAnswer').value = '';
  }

  function submitNumber(event) {
    event.preventDefault();
    const game = state.number;
    if (!game || !game.interval || game.ended) return;
    const value = Number($('numberAnswer').value);
    if (value === game.problem.answer) {
      game.score += 1;
      $('numberScore').textContent = game.score;
      $('numberFeedback').textContent = 'Certo! Próxima operação.';
      nextNumberProblem();
    } else {
      $('numberFeedback').textContent = 'Ainda não. Tenta novamente!';
      $('numberAnswer').select();
    }
  }

  const standaloneGame = document.body.dataset.game;
  if (standaloneGame) {
    openGame(standaloneGame);
    $('backHome').addEventListener('click', showHome);
  } else {
    document.querySelectorAll('[data-open]').forEach((button) => {
      button.addEventListener('click', () => openGame(button.dataset.open));
    });
    $('backHome').addEventListener('click', showHome);
  }
  const themeToggle = $('themeToggle');
  if (themeToggle) themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('nova-theme', next); } catch (_) {}
  });
  renderStats();
})();
