/* ===== STATE ===== */
const state = {
  current: '0',
  previous: '',
  operator: null,
  shouldReset: false,
  history: []
};

/* ===== DOM REFS ===== */
const display = document.getElementById('display');
const subDisplay = document.getElementById('subDisplay');
const historyList = document.getElementById('historyList');
const historyPanel = document.getElementById('historyPanel');
const historyToggle = document.getElementById('historyToggle');
const clearHistoryBtn = document.getElementById('clearHistory');

/* ===== FORMATTING ===== */
function formatNumber(str) {
  if (str === 'Infinity' || str === '-Infinity' || str === 'NaN') return 'Erreur';
  const parts = str.split('.');
  const intPart = parts[0];
  const decPart = parts[1] || '';
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return decPart ? `${withCommas}.${decPart}` : withCommas;
}

function getDisplayValue() {
  const raw = state.current;
  if (raw === 'Erreur') return 'Erreur';
  const num = parseFloat(raw);
  if (!Number.isFinite(num)) return 'Erreur';
  return formatNumber(raw);
}

/* ===== UPDATE UI ===== */
function updateDisplay() {
  display.textContent = getDisplayValue();
  subDisplay.textContent = buildSubDisplay();
}

function buildSubDisplay() {
  if (!state.operator) return '';
  const prev = formatNumber(state.previous);
  const opSymbol = getOpSymbol(state.operator);
  return `${prev} ${opSymbol}`;
}

function getOpSymbol(op) {
  const map = { '+': '+', '-': '-', '*': '\u00d7', '/': '\u00f7', '%': '%' };
  return map[op] || op;
}

/* ===== INPUT HANDLING ===== */
function inputNumber(num) {
  if (state.shouldReset) {
    state.current = num;
    state.shouldReset = false;
  } else {
    if (state.current === '0' && num !== '.') {
      state.current = num;
    } else {
      if (state.current.length >= 15) return;
      state.current += num;
    }
  }
  updateDisplay();
}

function inputDecimal() {
  if (state.shouldReset) {
    state.current = '0.';
    state.shouldReset = false;
    updateDisplay();
    return;
  }
  if (state.current.includes('.')) return;
  state.current += '.';
  updateDisplay();
}

function inputOperator(op) {
  const cur = parseFloat(state.current);
  if (!Number.isFinite(cur)) { resetAll(); return; }

  if (state.operator && !state.shouldReset) {
    compute();
  }

  state.previous = state.current;
  state.operator = op;
  state.shouldReset = true;
  updateDisplay();
}

function compute() {
  const prev = parseFloat(state.previous);
  const cur = parseFloat(state.current);
  if (!Number.isFinite(prev) || !Number.isFinite(cur)) {
    state.current = 'Erreur';
    updateDisplay();
    return;
  }

  const expression = `${formatNumber(state.previous)} ${getOpSymbol(state.operator)} ${formatNumber(state.current)}`;
  let result;

  switch (state.operator) {
    case '+': result = prev + cur; break;
    case '-': result = prev - cur; break;
    case '*': result = prev * cur; break;
    case '/':
      if (cur === 0) {
        state.current = 'Erreur';
        state.operator = null;
        state.previous = '';
        state.shouldReset = true;
        updateDisplay();
        return;
      }
      result = prev / cur;
      break;
    case '%': result = prev % cur; break;
    default: return;
  }

  if (!Number.isFinite(result)) {
    state.current = 'Erreur';
    state.operator = null;
    state.previous = '';
    state.shouldReset = true;
    updateDisplay();
    return;
  }

  const resultStr = String(result);
  state.current = resultStr;
  addHistory(expression, resultStr);
  state.operator = null;
  state.previous = '';
  state.shouldReset = true;
  updateDisplay();
}

function inputEquals() {
  if (!state.operator) return;
  // If user just typed operator, use the same number as operand
  if (state.shouldReset && state.operator) {
    state.current = state.previous;
    state.shouldReset = false;
  }
  compute();
}

function backspace() {
  if (state.shouldReset) { resetAll(); return; }
  if (state.current === 'Erreur') { resetAll(); return; }
  if (state.current.length <= 1 || (state.current.length === 2 && state.current.startsWith('-'))) {
    state.current = '0';
  } else {
    state.current = state.current.slice(0, -1);
  }
  updateDisplay();
}

function resetAll() {
  state.current = '0';
  state.previous = '';
  state.operator = null;
  state.shouldReset = false;
  updateDisplay();
}

/* ===== HISTORY ===== */
function addHistory(expression, result) {
  const resultFormatted = formatNumber(result);
  state.history.unshift({ expression, result: resultFormatted });
  if (state.history.length > 50) state.history.pop();
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';
  state.history.forEach(entry => {
    const div = document.createElement('div');
    div.className = 'history-entry';
    div.innerHTML = `${entry.expression} = <span class="entry-result">${entry.result}</span>`;
    historyList.appendChild(div);
  });
}

function clearHistory() {
  state.history = [];
  renderHistory();
}

/* ===== ANIMATION ===== */
function animateButton(el) {
  el.classList.add('pressed');
  setTimeout(() => el.classList.remove('pressed'), 120);
}

/* ===== CLICK HANDLER ===== */
function handleButtonClick(e) {
  const btn = e.currentTarget;
  animateButton(btn);

  const action = btn.dataset.action;

  switch (action) {
    case 'number':
      inputNumber(btn.textContent);
      break;
    case 'decimal':
      inputDecimal();
      break;
    case 'operator': {
      let op = btn.textContent;
      if (op === '\u00d7') op = '*';
      else if (op === '\u00f7') op = '/';
      inputOperator(op);
      break;
    }
    case 'equals':
      inputEquals();
      break;
    case 'clear':
      resetAll();
      break;
    case 'backspace':
      backspace();
      break;
  }
}

/* ===== KEYBOARD SUPPORT ===== */
const keyMap = {
  '0': 'number', '1': 'number', '2': 'number', '3': 'number', '4': 'number',
  '5': 'number', '6': 'number', '7': 'number', '8': 'number', '9': 'number',
  '.': 'decimal',
  '+': 'operator', '-': 'operator', '*': 'operator', '/': 'operator', '%': 'operator',
  '=': 'equals', 'Enter': 'equals',
  'Backspace': 'backspace', 'Delete': 'backspace',
  'c': 'clear', 'C': 'clear', 'Escape': 'clear'
};

function handleKeyboard(e) {
  const key = e.key;
  const action = keyMap[key];
  if (!action) return;

  e.preventDefault();

  // Find corresponding button for visual feedback
  let btnEl;
  if (action === 'number' || action === 'decimal') {
    btnEl = document.querySelector(`.btn[data-action="${action}"]`);
    if (action === 'number') {
      btnEl = Array.from(document.querySelectorAll('.btn-number'))
        .find(el => el.textContent === key && el.dataset.action === 'number');
    }
  } else if (action === 'operator') {
    let symbol = key;
    if (key === '*') symbol = '\u00d7';
    else if (key === '/') symbol = '\u00f7';
    btnEl = Array.from(document.querySelectorAll('.btn-operator'))
      .find(el => el.textContent === symbol);
  } else if (action === 'equals') {
    btnEl = document.querySelector('.btn-equals');
  } else if (action === 'clear') {
    btnEl = document.querySelector('.btn-clear');
  } else if (action === 'backspace') {
    btnEl = document.querySelector('.btn-backspace');
  }

  if (action === 'clear') { resetAll(); if (btnEl) animateButton(btnEl); return; }
  if (action === 'backspace') { backspace(); if (btnEl) animateButton(btnEl); return; }
  if (action === 'equals') { inputEquals(); if (btnEl) animateButton(btnEl); return; }
  if (action === 'decimal') { inputDecimal(); if (btnEl) animateButton(btnEl); return; }
  if (action === 'number') { inputNumber(key); if (btnEl) animateButton(btnEl); return; }
  if (action === 'operator') { inputOperator(key); if (btnEl) animateButton(btnEl); return; }
}

/* ===== EVENT BINDING ===== */
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', handleButtonClick);
});

historyToggle.addEventListener('click', () => {
  historyPanel.classList.toggle('open');
});

clearHistoryBtn.addEventListener('click', clearHistory);

document.addEventListener('keydown', handleKeyboard);

/* ===== INIT ===== */
updateDisplay();
