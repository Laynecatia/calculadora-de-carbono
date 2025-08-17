// --- fatores de emissão (kg CO2 por km) aproximados ---
const EMISSION_FACTORS = {
  car_gas: 0.21,    // carro gasolina
  car_diesel: 0.27, // carro diesel
  motorbike: 0.12,  // moto
  bus: 0.05         // ônibus (por passageiro)
};

const TREE_EQUIVALENT_KG_PER_YEAR = 21; // estimativa simples (kg CO2 removido por árvore/ano)

// elementos
const openBtns = document.querySelectorAll('.open-category');
const panelTransport = document.getElementById('panelTransport');
const backBtn = document.getElementById('backToCategories');

const transportForm = document.getElementById('transportForm');
const vehicleEl = document.getElementById('vehicle');
const kmEl = document.getElementById('km');
const tripsEl = document.getElementById('tripsPerWeek');
const passengersEl = document.getElementById('passengers');

const resultCard = document.getElementById('resultCard');
const resultKg = document.getElementById('resultKg');
const resultBreakdown = document.getElementById('resultBreakdown');
const resultTrees = document.getElementById('resultTrees');
const saveResultBtn = document.getElementById('saveResultBtn');
const shareBtn = document.getElementById('shareBtn');
const recalcBtn = document.getElementById('recalc');

const historyList = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistory');

// navegação simples
openBtns.forEach(b => b.addEventListener('click', () => {
  const target = b.dataset.target;
  if (target === 'transporte') {
    panelTransport.setAttribute('aria-hidden', 'false');
    panelTransport.scrollIntoView({behavior:'smooth'});
  }
}));

backBtn.addEventListener('click', () => {
  panelTransport.setAttribute('aria-hidden','true');
  window.scrollTo({top:0,behavior:'smooth'});
});

// cálculo e exibição
transportForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const vehicle = vehicleEl.value;
  const km = parseFloat(kmEl.value) || 0;
  const trips = parseInt(tripsEl.value) || 0;
  const passengers = parseInt(passengersEl.value) || 1;

  // cálculo: emissões por ida e volta por viagem semanal -> anual
  // assumimos viagem de ida (km) * 2 para ida+volta
  // total semanal = km * 2 * trips
  // anual = semanal * 52
  const weeklyKm = km * 2 * trips;
  const annualKm = weeklyKm * 52;

  // fator por veículo (se for coletivo, dividimos por passageiros)
  let factor = EMISSION_FACTORS[vehicle] ?? 0.21;
  let annualEmissions = annualKm * factor;

  // se há mais passageiros, distribui por pessoa (opcional dependendo do caso)
  if (passengers > 1) {
    annualEmissions = annualEmissions / passengers;
  }

  // exibir resultado
  resultKg.textContent = `${annualEmissions.toFixed(2)} kg CO₂/ano`;
  resultBreakdown.textContent = `Cálculo: ${annualKm.toLocaleString()} km/ano × ${factor} kg CO₂/km ${passengers>1 ? `÷ ${passengers} passageiro(s)` : ''} = ${annualEmissions.toFixed(2)} kg CO₂/ano.`;
  const trees = annualEmissions / TREE_EQUIVALENT_KG_PER_YEAR;
  resultTrees.textContent = `Equivalente aproximado: ${trees.toFixed(2)} árvores (estimativa: ${TREE_EQUIVALENT_KG_PER_YEAR} kg CO₂/árvore/ano).`;

  resultCard.hidden = false;
  saveResultBtn.disabled = false;
});

// salvar histórico local
function getHistory(){
  const raw = localStorage.getItem('ecocarbon_history');
  return raw ? JSON.parse(raw) : [];
}
function setHistory(arr){
  localStorage.setItem('ecocarbon_history', JSON.stringify(arr));
  renderHistory();
}

saveResultBtn.addEventListener('click', () => {
  const vehicle = vehicleEl.value;
  const km = parseFloat(kmEl.value) || 0;
  const trips = parseInt(tripsEl.value) || 0;
  const passengers = parseInt(passengersEl.value) || 1;

  const weeklyKm = km * 2 * trips;
  const annualKm = weeklyKm * 52;
  let factor = EMISSION_FACTORS[vehicle] ?? 0.21;
  let annualEmissions = annualKm * factor;
  if (passengers > 1) annualEmissions = annualEmissions / passengers;

  const entry = {
    id: Date.now(),
    date: new Date().toISOString(),
    category: 'Transporte',
    vehicle,
    km,
    trips,
    passengers,
    annualEmissions: parseFloat(annualEmissions.toFixed(2))
  };

  const hist = getHistory();
  hist.unshift(entry);
  setHistory(hist);
  saveResultBtn.disabled = true;
});

// render histórico
function renderHistory(){
  const h = getHistory();
  historyList.innerHTML = '';
  if (h.length === 0) {
    historyList.innerHTML = '<p class="small">Nenhum registro — salve um resultado para ver aqui.</p>';
    return;
  }

  h.forEach(item => {
    const el = document.createElement('div');
    el.className = 'history-item';
    el.innerHTML = `
      <div>
        <div style="font-weight:600">${item.category} • ${formatDate(item.date)}</div>
        <div class="history-meta">Emissões: <strong>${item.annualEmissions} kg CO₂/ano</strong> • Veículo: ${prettyVehicle(item.vehicle)}</div>
      </div>
      <div class="history-actions">
        <button onclick="deleteEntry(${item.id})" title="Remover">🗑️</button>
      </div>
    `;
    historyList.appendChild(el);
  });
}

function deleteEntry(id){
  const arr = getHistory().filter(i => i.id !== id);
  setHistory(arr);
}

clearHistoryBtn.addEventListener('click', () => {
  if (confirm('Deseja realmente limpar todo o histórico?')) {
    setHistory([]);
  }
});

function formatDate(iso){
  const d = new Date(iso);
  return d.toLocaleString();
}
function prettyVehicle(key){
  const map = {
    car_gas: 'Carro (gasolina)',
    car_diesel: 'Carro (diesel)',
    motorbike: 'Moto',
    bus: 'Ônibus'
  };
  return map[key] || key;
}

// copiar resultado
shareBtn.addEventListener('click', async () => {
  const text = `${resultKg.textContent} — ${resultBreakdown.textContent}`;
  try {
    await navigator.clipboard.writeText(text);
    alert('Resultado copiado para a área de transferência!');
  } catch (e) {
    alert('Não foi possível copiar automaticamente. Selecione e copie manualmente.');
  }
});

// recalc
recalcBtn.addEventListener('click', () => {
  resultCard.hidden = true;
});

// init
renderHistory();

