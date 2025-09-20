<template>
  <div class="dashboard">
    <!-- Top Row -->
    <div class="summary-row">
      <div class="summary-card">
        <h3>Net Worth</h3>
        <p class="value">{{ formatCurrency(finance.netWorth) }}</p>
        <small>Past Year: $0 (0.00%)</small>
      </div>

      <!-- Assets -->
      <div class="summary-card">
        <h3>Assets</h3>
        <p class="value">{{ formatCurrency(finance.totalAssets) }}</p>
        <div class="asset-grid">
          <button
            v-for="a in finance.assets"
            :key="a.label"
            class="asset-box"
            @click="editItem('asset', a)"
          >
            <span class="label">{{ a.label }}</span>
            <small>{{ formatCurrency(a.value) }}</small>
          </button>
          <!-- Add Asset -->
          <button class="asset-box add" @click="addItem('asset')">
            <span class="label">+ Add Asset</span>
          </button>
        </div>
      </div>

      <!-- Liabilities -->
      <div class="summary-card">
        <h3>Liabilities</h3>
        <p class="value">{{ formatCurrency(finance.totalLiabilities) }}</p>
        <div class="asset-grid">
          <button
            v-for="l in finance.liabilities"
            :key="l.label"
            class="asset-box liability"
            @click="editItem('liability', l)"
          >
            <span class="label">{{ l.label }}</span>
            <small>{{ formatCurrency(l.value) }}</small>
          </button>
          <!-- Add Liability -->
          <button class="asset-box add liability" @click="addItem('liability')">
            <span class="label">+ Add Liability</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Chart -->
    <div class="chart-container">
      <div class="chart-header">
        <h3>Net Worth Over Time</h3>
        <div class="range-buttons">
          <button 
            v-for="range in ranges" 
            :key="range" 
            @click="setRange(range)" 
            :class="{ active: activeRange === range }"
          >
            {{ range }}
          </button>
        </div>
      </div>
      <canvas id="netWorthChart"></canvas>
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="modal-backdrop" @click.self="closeModal">
      <div class="modal">
        <h3>{{ isNew ? 'Add' : 'Edit' }} {{ editingType }}</h3>
        <label>
          Label:
          <input v-model="editingItem.label" />
        </label>
        <label>
          Value:
          <input type="number" v-model.number="editingItem.value" />
        </label>
        <div class="modal-actions">
          <button class="primary" @click="saveEdit">Save</button>
          <button class="ghost" @click="closeModal">Cancel</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Chart, registerables } from 'chart.js'
import { useFinanceStore } from '@/stores/finance'

Chart.register(...registerables)
const finance = useFinanceStore()

// --- Chart Range Buttons ---
const ranges = ['1M', '3M', 'YTD', '1Y', '5Y', '10Y']
const activeRange = ref('10Y')

let chartInstance = null

// Generate fake historical data (120 months ~ 10 years)
function generateHistory() {
  const now = new Date()
  const points = []
  let value = finance.netWorth || 100000

  for (let i = 120; i >= 0; i--) {
    const date = new Date(now)
    date.setMonth(date.getMonth() - i)
    value += Math.random() * 5000 - 1000
    points.push({ date, value: Math.max(50000, value) })
  }
  return points
}

const history = generateHistory()

function filterHistory(range) {
  const now = new Date()
  if (range === '1M') return history.slice(-1)
  if (range === '3M') return history.slice(-3)
  if (range === 'YTD') return history.filter(p => p.date.getFullYear() === now.getFullYear())
  if (range === '1Y') return history.slice(-12)
  if (range === '5Y') return history.slice(-60)
  return history // 10Y
}

function renderChart(range = '10Y') {
  const data = filterHistory(range)
  const labels = data.map(p =>
    p.date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
  )
  const values = data.map(p => p.value)

  const ctx = document.getElementById('netWorthChart')
  if (chartInstance) chartInstance.destroy()

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Net Worth',
        data: values,
        borderColor: '#4bc0c0',
        tension: 0.3,
        fill: true,
        backgroundColor: 'rgba(75,192,192,0.1)'
      }]
    },
options: {
  responsive: true,
  plugins: {
    legend: { display: false },
    tooltip: {
      mode: 'index',   // show tooltip for the nearest X index
      intersect: false, // don’t require direct hover on dot
      callbacks: {
        label: ctx => `$${ctx.raw.toLocaleString()}`
      }
    }
  },
  interaction: {
    mode: 'index',    // aligns tooltip to nearest X index
    intersect: false, // enables vertical "snap" line behavior
  },
scales: {
  x: {
    grid: { color: getComputedStyle(document.documentElement).getPropertyValue('--color-border') }
  },
  y: {
    ticks: { callback: v => `$${v.toLocaleString()}` },
    grid: { color: getComputedStyle(document.documentElement).getPropertyValue('--color-border') }
  }
}

}

  })
}

function setRange(range) {
  activeRange.value = range
  renderChart(range)
}

onMounted(() => {
  renderChart(activeRange.value)
})

// --- Currency Formatter ---
function formatCurrency(val) {
  if (isNaN(val)) return '—'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(val)
}

// --- Modal Logic ---
const showModal = ref(false)
const editingItem = ref({})
const editingType = ref('')
const isNew = ref(false)

function editItem(type, item) {
  editingType.value = type
  editingItem.value = { ...item }
  isNew.value = false
  showModal.value = true
}

function addItem(type) {
  editingType.value = type
  editingItem.value = { label: '', value: 0 }
  isNew.value = true
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

function saveEdit() {
  if (editingType.value === 'asset') {
    if (isNew.value) {
      finance.assets.push({ ...editingItem.value })
    } else {
      const idx = finance.assets.findIndex(a => a.label === editingItem.value.label)
      if (idx !== -1) finance.assets[idx] = { ...editingItem.value }
    }
  } else if (editingType.value === 'liability') {
    if (isNew.value) {
      finance.liabilities.push({ ...editingItem.value })
    } else {
      const idx = finance.liabilities.findIndex(l => l.label === editingItem.value.label)
      if (idx !== -1) finance.liabilities[idx] = { ...editingItem.value }
    }
  }
  closeModal()
}
</script>

<style scoped>
.dashboard {
  padding: 1.5rem;
  color: var(--color-text);
  background: var(--color-bg);  /* match global background */
  min-height: 100vh;            /* force full height */
}

.summary-row {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
}
.summary-card {
  flex: 1;
  background: #1e1e1e;
  padding: 1rem;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
}
.summary-card .value {
  font-size: 1.6rem;
  font-weight: bold;
}
.asset-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: .5rem;
  margin-top: .5rem;
}
.asset-box {
  background: #2c2c2c;
  padding: .8rem;
  border-radius: 8px;
  text-align: center;
  cursor: pointer;
  border: 1px solid #444;
  transition: all 0.2s ease;
  display: flex;
  flex-direction: column;
  gap: .3rem;
  justify-content: center;
  align-items: center;
  color: white;
}
.asset-box:hover {
  background: #3a3a3a;
  transform: translateY(-2px);
}
.asset-box.liability {
  border-color: #c0392b;
}
.asset-box.add {
  border-style: dashed;
  opacity: 0.8;
}
.asset-box.add:hover {
  opacity: 1;
  background: #0e5cff;
  border-color: #0e5cff;
  color: #fff;
}
.chart-container {
  background: #1e1e1e;
  padding: 1rem;
  border-radius: 10px;
  margin-bottom: 2rem;
  position: relative;
}
.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: .5rem;
}
.range-buttons {
  display: flex;
  gap: .5rem;
}
.range-buttons button {
  background: #2c2c2c;
  color: #eee;
  border: none;
  padding: .3rem .7rem;
  border-radius: 5px;
  cursor: pointer;
  font-size: .85rem;
}
.range-buttons button.active {
  background: #0e5cff;
  color: white;
  font-weight: bold;
}
.range-buttons button:hover {
  background: #3a3a3a;
}
.modal-backdrop {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}
.modal {
  background: #1e1e1e;
  padding: 1.5rem;
  border-radius: 12px;
  min-width: 320px;
}
.modal label {
  display: flex;
  flex-direction: column;
  margin: .5rem 0;
}
.modal input,
.modal select {
  margin-top: .3rem;
  padding: .4rem;
  background: #111;
  border: 1px solid #444;
  border-radius: 6px;
  color: white;
}
.modal-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 1rem;
}
button.primary {
  background: #0e5cff;
  color: #fff;
  border: none;
  padding: .5rem .9rem;
  border-radius: 6px;
  cursor: pointer;
}
button.ghost {
  background: #2c2c2c;
  color: #eee;
  border: 1px solid #444;
  padding: .5rem .9rem;
  border-radius: 6px;
  cursor: pointer;
}
button.primary:hover {
  filter: brightness(1.1);
}
button.ghost:hover {
  background: #3a3a3a;
}
</style>
