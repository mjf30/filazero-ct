// ===== MOCK DATA =====
const DATA = {
  user: { name: 'Murilo', initials: 'MF', curso: 'Engenharia', periodo: '5o periodo' },
  queue: { time: 8, people: 32, level: 'medium' },
  cardapio: [
    { emoji: '🍗', label: 'Principal', desc: 'Frango grelhado ao molho de ervas' },
    { emoji: '🍚', label: 'Acompanhamento', desc: 'Arroz integral e feijao preto' },
    { emoji: '🥗', label: 'Salada', desc: 'Alface, tomate, cenoura ralada' },
    { emoji: '🍊', label: 'Sobremesa', desc: 'Fruta da estacao' },
    { emoji: '🧃', label: 'Bebida', desc: 'Suco de maracuja' },
  ],
  hours: [
    { t: '10:30', v: 15, lv: 'low' },
    { t: '11:00', v: 50, lv: 'medium' },
    { t: '11:30', v: 82, lv: 'high' },
    { t: '12:00', v: 95, lv: 'high' },
    { t: '12:30', v: 88, lv: 'high' },
    { t: '13:00', v: 55, lv: 'medium' },
    { t: '13:30', v: 30, lv: 'low' },
    { t: '14:00', v: 12, lv: 'low' },
  ],
  nowIndex: 3,
  suggestion: { time: '11:45', wait: '~5 min', reason: 'Entre Calculo III e Fisica II', tags: ['Calculo III acaba 11:40', 'Fila menor nesse horario', 'Fisica II comeca 13:00'] },
  reservation: {
    time: '11:45', position: 3, status: 'Confirmada',
    steps: [
      { title: 'Grade sincronizada', desc: 'Janela livre: 11:40 - 13:00', time: '08:01', done: true },
      { title: 'Horario reservado', desc: 'Posicao #3 na fila virtual', time: '08:01', done: true },
      { title: 'Check-in automatico', desc: 'Ao se aproximar do RU', time: '11:43', active: true },
      { title: 'Refeicao pronta', desc: 'Retirar no guiche 2', time: '11:50', pending: true },
    ]
  },
  grade: [
    { dia: 'Seg', aulas: [{ h: '10:00 - 11:40', n: 'Calculo III' }, { h: '13:00 - 14:40', n: 'Fisica II' }] },
    { dia: 'Ter', aulas: [{ h: '08:00 - 09:40', n: 'Algebra Linear' }, { h: '11:00 - 12:40', n: 'Prog. Comp.' }] },
    { dia: 'Qua', aulas: [{ h: '10:00 - 11:40', n: 'Calculo III' }, { h: '13:00 - 14:40', n: 'Fisica II' }] },
    { dia: 'Qui', aulas: [{ h: '08:00 - 09:40', n: 'Algebra Linear' }, { h: '11:00 - 12:40', n: 'Prog. Comp.' }] },
    { dia: 'Sex', aulas: [{ h: '10:00 - 11:40', n: 'Calculo III' }, { h: '15:00 - 16:40', n: 'Lab. Fisica' }] },
  ],
  notifs: [
    { emoji: '✅', color: 'green', title: 'Fila curta agora', body: 'Apenas 5 min de espera — bom momento para ir', time: '2 min' },
    { emoji: '📅', color: 'blue', title: 'Reserva confirmada', body: 'Amanha as 11:45 — posicao #2', time: '1h' },
    { emoji: '🍽️', color: 'orange', title: 'Cardapio disponivel', body: 'Confira o cardapio de amanha', time: '3h' },
    { emoji: '📊', color: 'blue', title: 'Resumo semanal', body: 'Voce economizou 47 min de fila esta semana', time: 'Ontem' },
    { emoji: '⚡', color: 'orange', title: 'Reserva ajustada', body: 'Sua aula atrasou — horario atualizado para 12:00', time: '2 dias' },
  ]
};

// ===== NAV =====
function nav(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('s-' + id).classList.add('active');
  document.querySelector(`[data-s="${id}"]`).classList.add('active');
}

// ===== RENDER =====
function init() {
  // Quick stats
  const lvColors = { low: 'green', medium: 'orange', high: 'red' };
  document.getElementById('stat-wait').innerHTML = `<span class="stat-value ${lvColors[DATA.queue.level]}">${DATA.queue.time}<span style="font-size:14px"> min</span></span><div class="stat-label">Espera atual</div>`;
  document.getElementById('stat-people').innerHTML = `<span class="stat-value blue">${DATA.queue.people}</span><div class="stat-label">Na fila</div>`;
  document.getElementById('stat-best').innerHTML = `<span class="stat-value green">${DATA.suggestion.time}</span><div class="stat-label">Melhor horario</div>`;

  // Suggestion banner
  document.getElementById('suggestion-banner').innerHTML = `
    <div class="suggestion-label">Sugestao para voce</div>
    <div class="suggestion-time">${DATA.suggestion.time}</div>
    <div class="suggestion-detail">${DATA.suggestion.reason} · Espera: ${DATA.suggestion.wait}</div>
    <div class="suggestion-chips">${DATA.suggestion.tags.map(t => `<span class="chip">${t}</span>`).join('')}</div>
  `;

  // Queue hero
  document.getElementById('queue-hero').innerHTML = `
    <div class="queue-ring ${DATA.queue.level}">
      <span class="queue-number" style="color:inherit">${DATA.queue.time}</span>
      <span class="queue-unit">min</span>
    </div>
    <div class="queue-status-text">${DATA.queue.people} pessoas na fila</div>
    <div class="queue-people">${DATA.queue.level === 'low' ? 'Fila curta' : DATA.queue.level === 'medium' ? 'Fila moderada' : 'Fila longa'}</div>
  `;

  // Bar charts
  renderBars('chart-home');
  renderBars('chart-fila');

  // Cardapio
  document.getElementById('cardapio').innerHTML = DATA.cardapio.map(c => `
    <div class="menu-row">
      <div class="menu-emoji">${c.emoji}</div>
      <div class="menu-text"><h4>${c.label}</h4><p>${c.desc}</p></div>
    </div>
  `).join('');

  // Reservation
  const r = DATA.reservation;
  document.getElementById('reservation-hero').innerHTML = `
    <div class="reservation-icon">✅</div>
    <div class="reservation-status">${r.status}</div>
    <div class="reservation-time">${r.time}</div>
    <div class="reservation-sub">Posicao #${r.position} na fila virtual</div>
  `;

  document.getElementById('timeline').innerHTML = r.steps.map(s => {
    const cls = s.done ? 'done' : s.active ? 'active' : 'pending';
    return `<div class="tl-item ${cls}"><div class="tl-dot"></div><div class="tl-title">${s.title}</div><div class="tl-desc">${s.desc}</div><div class="tl-time">${s.time}</div></div>`;
  }).join('');

  // Profile schedule
  const dayIdx = Math.max(0, Math.min(new Date().getDay() - 1, 4));
  const today = DATA.grade[dayIdx];
  document.getElementById('today-sched').innerHTML = `<div class="schedule-grid">${today.aulas.map(a => `<div class="sched-item"><div class="sched-time">${a.h}</div><div class="sched-name">${a.n}</div></div>`).join('')}</div>`;

  document.getElementById('week-sched').innerHTML = DATA.grade.map(d => `
    <div class="week-row">
      <span class="week-day">${d.dia}</span>
      <span class="week-classes">${d.aulas.map(a => `${a.h} ${a.n}`).join('  ·  ')}</span>
    </div>
  `).join('');

  // Notifications
  document.getElementById('notif-list').innerHTML = DATA.notifs.map(n => `
    <div class="notif-item">
      <div class="notif-dot ${n.color}">${n.emoji}</div>
      <div class="notif-body">
        <h4>${n.title}</h4>
        <p>${n.body}</p>
        <div class="time">${n.time}</div>
      </div>
    </div>
  `).join('');
}

function renderBars(id) {
  const el = document.getElementById(id);
  el.innerHTML = DATA.hours.map((h, i) => {
    const height = (h.v / 100) * 120;
    return `<div class="bar-col"><div class="bar ${h.lv}${i === DATA.nowIndex ? ' now' : ''}" style="height:${height}px"></div><span class="bar-time">${h.t}</span></div>`;
  }).join('');
}

// Splash
function closeSplash() { document.getElementById('splash').classList.add('hidden'); }

document.addEventListener('DOMContentLoaded', () => {
  init();
  setTimeout(closeSplash, 1800);
});
