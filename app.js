// ===== STATE =====
let userName = localStorage.getItem('fz_name') || '';
let userCurso = localStorage.getItem('fz_curso') || '';
let userSchedule = JSON.parse(localStorage.getItem('fz_schedule') || 'null');
let autoReserve = localStorage.getItem('fz_auto') === 'true';
let notifEnabled = localStorage.getItem('fz_notif') !== 'false';
let currentScreen = 'home';

// ===== MOCK DATA =====
const CARDAPIO = {
  0: { principal: 'Frango grelhado ao molho de ervas', acomp: 'Arroz integral e feij\u00e3o preto', salada: 'Alface, tomate e cenoura ralada', sobremesa: 'Fruta da esta\u00e7\u00e3o', bebida: 'Suco de maracuj\u00e1' },
  1: { principal: 'Carne mo\u00edda com legumes', acomp: 'Arroz branco e feij\u00e3o carioca', salada: 'Repolho, beterraba e milho', sobremesa: 'Gelatina', bebida: 'Suco de caju' },
  2: { principal: 'Fil\u00e9 de peixe empanado', acomp: 'Pur\u00ea de batata e feij\u00e3o preto', salada: 'R\u00facula, tomate cereja e palmito', sobremesa: 'Mousse de lim\u00e3o', bebida: 'Suco de goiaba' },
  3: { principal: 'Strogonoff de frango', acomp: 'Arroz branco, batata palha e feij\u00e3o', salada: 'Alface, pepino e cebola roxa', sobremesa: 'Pudim', bebida: 'Suco de manga' },
  4: { principal: 'Feijoada leve', acomp: 'Arroz branco, farofa e couve', salada: 'Laranja fatiada e vinagrete', sobremesa: 'Fruta da esta\u00e7\u00e3o', bebida: 'Suco de laranja' },
};

const DEFAULT_SCHEDULE = [
  { dia: 'Seg', aulas: [{ h: '10:00 - 11:40', n: 'C\u00e1lculo III' }, { h: '13:00 - 14:40', n: 'F\u00edsica II' }] },
  { dia: 'Ter', aulas: [{ h: '08:00 - 09:40', n: '\u00c1lgebra Linear' }, { h: '11:00 - 12:40', n: 'Prog. Comp.' }] },
  { dia: 'Qua', aulas: [{ h: '10:00 - 11:40', n: 'C\u00e1lculo III' }, { h: '13:00 - 14:40', n: 'F\u00edsica II' }] },
  { dia: 'Qui', aulas: [{ h: '08:00 - 09:40', n: '\u00c1lgebra Linear' }, { h: '11:00 - 12:40', n: 'Prog. Comp.' }] },
  { dia: 'Sex', aulas: [{ h: '10:00 - 11:40', n: 'C\u00e1lculo III' }, { h: '15:00 - 16:40', n: 'Lab. F\u00edsica' }] },
];

// Simulated queue that changes over time
function getSimulatedQueue() {
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  // Bell curve peaking at 12:00
  const peak = Math.exp(-0.5 * Math.pow((hour - 12) / 0.8, 2));
  const base = Math.max(0, Math.min(100, Math.round(peak * 95 + Math.random() * 10)));
  const time = Math.round(base * 0.4 + Math.random() * 3);
  const people = Math.round(base * 0.6 + Math.random() * 5);
  const level = base > 70 ? 'high' : base > 35 ? 'medium' : 'low';
  return { time, people, level, percent: base };
}

function getHourlyData() {
  const data = [];
  const slots = ['10:30','11:00','11:30','12:00','12:30','13:00','13:30','14:00'];
  const peaks = [15, 50, 82, 95, 88, 55, 30, 12];
  const now = new Date();
  const currentSlot = Math.floor((now.getHours() * 60 + now.getMinutes() - 630) / 30);
  slots.forEach((t, i) => {
    const v = peaks[i] + Math.round((Math.random() - 0.5) * 8);
    data.push({ t, v: Math.max(5, Math.min(100, v)), lv: v > 70 ? 'high' : v > 35 ? 'medium' : 'low', now: i === currentSlot });
  });
  return data;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function getInitials(name) {
  return name.split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function getTodaySchedule() {
  const sched = userSchedule || DEFAULT_SCHEDULE;
  const dayIdx = Math.max(0, Math.min(new Date().getDay() - 1, 4));
  return { day: sched[dayIdx], all: sched };
}

function getSuggestion() {
  const sched = getTodaySchedule();
  const aulas = sched.day ? sched.day.aulas : [];
  // Find gap between classes
  if (aulas.length >= 2) {
    const end1 = aulas[0].h.split(' - ')[1];
    const start2 = aulas[1].h.split(' - ')[0];
    const endMin = parseInt(end1.split(':')[0]) * 60 + parseInt(end1.split(':')[1]);
    const suggestedMin = endMin + 5;
    const sugH = String(Math.floor(suggestedMin / 60)).padStart(2, '0');
    const sugM = String(suggestedMin % 60).padStart(2, '0');
    return {
      time: `${sugH}:${sugM}`,
      reason: `Entre ${aulas[0].n} e ${aulas[1].n}`,
      tags: [`${aulas[0].n} acaba \u00e0s ${end1}`, 'Fila menor nesse hor\u00e1rio', `${aulas[1].n} come\u00e7a \u00e0s ${start2}`],
    };
  }
  return { time: '11:45', reason: 'Hor\u00e1rio com menor lota\u00e7\u00e3o', tags: ['Baseado no hist\u00f3rico', 'Fila menor nesse hor\u00e1rio'] };
}

// ===== NAVIGATION =====
function nav(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('s-' + id).classList.add('active');
  const navEl = document.querySelector(`[data-s="${id}"]`);
  if (navEl) navEl.classList.add('active');
  currentScreen = id;
  if (id === 'fila') renderFila();
}

// ===== SPLASH / ONBOARDING =====
function showOnboarding() {
  document.getElementById('splash').classList.add('hidden');
  document.getElementById('onboarding').classList.remove('hidden');
  document.getElementById('ob-name').focus();
}

function finishOnboarding() {
  const nameInput = document.getElementById('ob-name').value.trim();
  const cursoInput = document.getElementById('ob-curso').value.trim();
  if (!nameInput) {
    document.getElementById('ob-name').style.borderColor = '#ef4444';
    document.getElementById('ob-name').placeholder = 'Digite seu nome para continuar';
    return;
  }
  userName = nameInput;
  userCurso = cursoInput || 'Engenharia';
  localStorage.setItem('fz_name', userName);
  localStorage.setItem('fz_curso', userCurso);
  document.getElementById('onboarding').classList.add('hidden');
  initApp();
}

function skipToApp() {
  userName = userName || 'Estudante';
  userCurso = userCurso || 'Engenharia';
  document.getElementById('splash').classList.add('hidden');
  document.getElementById('onboarding').classList.add('hidden');
  initApp();
}

// ===== RENDER =====
function initApp() {
  document.getElementById('main-app').style.display = 'flex';
  renderHeader();
  renderHome();
  renderFila();
  renderPerfil();
  renderNotifs();
}

function renderHeader() {
  document.getElementById('greeting').textContent = getGreeting() + ',';
  document.getElementById('user-name').textContent = userName.split(' ')[0] + ' \ud83d\udc4b';
}

function renderHome() {
  const q = getSimulatedQueue();
  const sug = getSuggestion();
  const hourly = getHourlyData();
  const todayMenu = CARDAPIO[Math.max(0, Math.min(new Date().getDay() - 1, 4))] || CARDAPIO[0];

  // Quick stats
  const lvColors = { low: 'green', medium: 'orange', high: 'red' };
  document.getElementById('stat-wait').innerHTML = `<span class="stat-value ${lvColors[q.level]}">${q.time}<span style="font-size:14px"> min</span></span><div class="stat-label">Espera atual</div>`;
  document.getElementById('stat-people').innerHTML = `<span class="stat-value blue">${q.people}</span><div class="stat-label">Na fila</div>`;
  document.getElementById('stat-best').innerHTML = `<span class="stat-value green">${sug.time}</span><div class="stat-label">Melhor hor\u00e1rio</div>`;

  // Suggestion
  document.getElementById('suggestion-banner').innerHTML = `
    <div class="suggestion-label">Sugest\u00e3o para voc\u00ea</div>
    <div class="suggestion-time">${sug.time}</div>
    <div class="suggestion-detail">${sug.reason}</div>
    <div class="suggestion-chips">${sug.tags.map(t => `<span class="chip">${t}</span>`).join('')}</div>
  `;

  // Chart
  renderBars('chart-home', hourly);

  // Card\u00e1pio
  const items = [
    { emoji: '\ud83c\udf57', label: 'Principal', desc: todayMenu.principal },
    { emoji: '\ud83c\udf5a', label: 'Acompanhamento', desc: todayMenu.acomp },
    { emoji: '\ud83e\udd57', label: 'Salada', desc: todayMenu.salada },
    { emoji: '\ud83c\udf4a', label: 'Sobremesa', desc: todayMenu.sobremesa },
    { emoji: '\ud83e\uddc3', label: 'Bebida', desc: todayMenu.bebida },
  ];
  document.getElementById('cardapio').innerHTML = items.map(c => `
    <div class="menu-row">
      <div class="menu-emoji">${c.emoji}</div>
      <div class="menu-text"><h4>${c.label}</h4><p>${c.desc}</p></div>
    </div>
  `).join('');
}

function renderFila() {
  const q = getSimulatedQueue();
  const hourly = getHourlyData();

  document.getElementById('queue-hero').innerHTML = `
    <div class="queue-ring ${q.level}">
      <span class="queue-number" style="color:inherit">${q.time}</span>
      <span class="queue-unit">min</span>
    </div>
    <div class="queue-status-text">${q.people} pessoas na fila</div>
    <div class="queue-people">${q.level === 'low' ? 'Fila curta' : q.level === 'medium' ? 'Fila moderada' : 'Fila longa'}</div>
  `;

  renderBars('chart-fila', hourly);
}

function renderBars(id, data) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = data.map(h => {
    const height = (h.v / 100) * 120;
    return `<div class="bar-col"><div class="bar ${h.lv}${h.now ? ' now' : ''}" style="height:${height}px" title="${h.v}%"></div><span class="bar-time">${h.t}</span></div>`;
  }).join('');
}

function renderPerfil() {
  document.getElementById('profile-initials').textContent = getInitials(userName);
  document.getElementById('profile-name').textContent = userName;
  document.getElementById('profile-curso').textContent = `${userCurso} \u00b7 CT/UFRJ`;

  const sched = getTodaySchedule();
  const today = sched.day;

  if (today && today.aulas.length > 0) {
    document.getElementById('today-sched').innerHTML = `<div class="schedule-grid">${today.aulas.map(a => `<div class="sched-item"><div class="sched-time">${a.h}</div><div class="sched-name">${a.n}</div></div>`).join('')}</div>`;
  } else {
    document.getElementById('today-sched').innerHTML = '<p style="color:var(--text-muted);font-size:13px;padding:8px 0">Sem aulas hoje</p>';
  }

  document.getElementById('week-sched').innerHTML = sched.all.map(d => `
    <div class="week-row">
      <span class="week-day">${d.dia}</span>
      <span class="week-classes">${d.aulas.map(a => `${a.h} ${a.n}`).join('  \u00b7  ')}</span>
    </div>
  `).join('');

  // Toggle states
  document.getElementById('toggle-notif').className = `toggle ${notifEnabled ? 'on' : 'off'}`;
  document.getElementById('toggle-auto').className = `toggle ${autoReserve ? 'on' : 'off'}`;
}

function renderReserva() {
  const sug = getSuggestion();
  const sched = getTodaySchedule();
  const aulas = sched.day ? sched.day.aulas : [];
  const janela = aulas.length >= 2 ? `${aulas[0].h.split(' - ')[1]} - ${aulas[1].h.split(' - ')[0]}` : '11:40 - 13:00';

  document.getElementById('reservation-hero').innerHTML = `
    <div class="reservation-icon">\u2705</div>
    <div class="reservation-status">Confirmada</div>
    <div class="reservation-time">${sug.time}</div>
    <div class="reservation-sub">Posi\u00e7\u00e3o #${Math.floor(Math.random() * 5) + 1} na fila virtual</div>
  `;

  const now = new Date();
  const nowStr = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;

  document.getElementById('timeline').innerHTML = `
    <div class="tl-item done"><div class="tl-dot"></div><div class="tl-title">Grade sincronizada</div><div class="tl-desc">Janela livre: ${janela}</div><div class="tl-time">08:01</div></div>
    <div class="tl-item done"><div class="tl-dot"></div><div class="tl-title">Hor\u00e1rio reservado</div><div class="tl-desc">${sug.time} \u2014 ${sug.reason}</div><div class="tl-time">08:01</div></div>
    <div class="tl-item active"><div class="tl-dot"></div><div class="tl-title">Check-in autom\u00e1tico</div><div class="tl-desc">Ao se aproximar do RU</div><div class="tl-time">${nowStr}</div></div>
    <div class="tl-item pending"><div class="tl-dot"></div><div class="tl-title">Refei\u00e7\u00e3o pronta</div><div class="tl-desc">Retirar no guich\u00ea</div><div class="tl-time">\u2014</div></div>
  `;
}

function renderNotifs() {
  const sug = getSuggestion();
  const now = new Date();
  const notifs = [
    { emoji: '\u2705', color: 'green', title: 'Fila curta agora', body: `Apenas ${getSimulatedQueue().time} min de espera \u2014 bom momento para ir`, time: `${Math.floor(Math.random()*5)+1} min` },
    { emoji: '\ud83d\udcc5', color: 'blue', title: 'Reserva confirmada', body: `Amanh\u00e3 \u00e0s ${sug.time} \u2014 ${sug.reason}`, time: '1h' },
    { emoji: '\ud83c\udf7d\ufe0f', color: 'orange', title: 'Card\u00e1pio dispon\u00edvel', body: 'Confira o card\u00e1pio de amanh\u00e3', time: '3h' },
    { emoji: '\ud83d\udcca', color: 'blue', title: 'Resumo semanal', body: `Voc\u00ea usou o bandej\u00e3o ${Math.floor(Math.random()*3)+3} vezes esta semana`, time: 'Ontem' },
    { emoji: '\u26a1', color: 'orange', title: 'Reserva ajustada', body: 'Sua aula atrasou \u2014 hor\u00e1rio atualizado automaticamente', time: '2 dias' },
  ];
  document.getElementById('notif-list').innerHTML = notifs.map(n => `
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

// ===== INTERACTIVE FEATURES =====
function toggleNotif() {
  notifEnabled = !notifEnabled;
  localStorage.setItem('fz_notif', notifEnabled);
  document.getElementById('toggle-notif').className = `toggle ${notifEnabled ? 'on' : 'off'}`;
  showToast(notifEnabled ? 'Notifica\u00e7\u00f5es ativadas' : 'Notifica\u00e7\u00f5es desativadas');
}

function toggleAuto() {
  autoReserve = !autoReserve;
  localStorage.setItem('fz_auto', autoReserve);
  document.getElementById('toggle-auto').className = `toggle ${autoReserve ? 'on' : 'off'}`;
  showToast(autoReserve ? 'Reserva autom\u00e1tica ativada' : 'Reserva autom\u00e1tica desativada');
}

function confirmReserva() {
  const btn = document.getElementById('btn-confirmar');
  btn.textContent = '\u2705 Reserva mantida!';
  btn.style.background = '#059669';
  setTimeout(() => {
    btn.textContent = 'Confirmar reserva';
    btn.style.background = '';
  }, 2000);
  showToast('Reserva confirmada com sucesso!');
}

function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    document.querySelector('.app').appendChild(toast);
  }
  toast.textContent = msg;
  toast.className = 'toast show';
  setTimeout(() => toast.className = 'toast', 2500);
}

function editName() {
  const newName = prompt('Seu nome:', userName);
  if (newName && newName.trim()) {
    userName = newName.trim();
    localStorage.setItem('fz_name', userName);
    renderHeader();
    renderPerfil();
    showToast('Nome atualizado!');
  }
}

function editCurso() {
  const newCurso = prompt('Seu curso:', userCurso);
  if (newCurso && newCurso.trim()) {
    userCurso = newCurso.trim();
    localStorage.setItem('fz_curso', userCurso);
    renderPerfil();
    showToast('Curso atualizado!');
  }
}

function resetApp() {
  if (confirm('Deseja resetar todos os dados do app?')) {
    localStorage.clear();
    location.reload();
  }
}

// ===== AUTO-REFRESH QUEUE =====
setInterval(() => {
  if (currentScreen === 'home') renderHome();
  if (currentScreen === 'fila') renderFila();
}, 15000);

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  if (userName) {
    skipToApp();
  }
  // Otherwise splash is visible, user clicks "Entrar"
});
