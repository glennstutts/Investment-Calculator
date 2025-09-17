<template>
  <div class="page-content">
    <div class="header-row">
      <h1>Investment Growth Calculator</h1>
      <div class="actions">
        <button class="ghost" @click="syncFromHub">Sync from Data Hub</button>
        <button class="primary" @click="saveToHub">Save to Data Hub</button>
      </div>
    </div>

    <div class="form-stacked">
      <label>
        Initial Investment ($):
        <input type="number" v-model.number="initialInvestment" @input="validateInput('initialInvestment')" />
        <small>e.g., enter numbers only. No symbols.</small>
        <span v-if="errors.initialInvestment" class="error">{{ errors.initialInvestment }}</span>
      </label>

      <label>
        Monthly Contribution ($):
        <input type="number" v-model.number="monthlyContribution" @input="validateInput('monthlyContribution')" />
        <small>e.g., enter numbers only. No symbols.</small>
        <span v-if="errors.monthlyContribution" class="error">{{ errors.monthlyContribution }}</span>
      </label>

      <label>
        Annual Growth Rate (%):
        <input type="number" v-model.number="growthRate" @input="validateInput('growthRate')" />
        <small>e.g., enter numbers only. No symbols.</small>
        <span v-if="errors.growthRate" class="error">{{ errors.growthRate }}</span>
      </label>

      <label>
        Number of Years:
        <input type="number" v-model.number="years" @input="validateInput('years')" />
        <small>e.g., enter numbers only. No symbols.</small>
        <span v-if="errors.years" class="error">{{ errors.years }}</span>
      </label>

      <label>
        Compounding Frequency:
        <select v-model="compoundingFrequency">
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </label>

      <label class="inflation-row">
        <input type="checkbox" v-model="inflationAdjustmentEnabled" />
        Apply Inflation Adjustment
      </label>

      <label v-if="inflationAdjustmentEnabled">
        Inflation Rate (%):
        <input type="number" v-model.number="customInflationRate" @input="validateInput('customInflationRate')" />
        <span v-if="errors.customInflationRate" class="error">{{ errors.customInflationRate }}</span>
      </label>

      <div class="button-row">
        <button class="calculate-button" @click="generateProjection" :disabled="hasErrors">Calculate</button>
        <button class="reset-button" @click="resetCalculator">Reset</button>
      </div>
    </div>

    <!-- Keep mounted so chart can render immediately -->
    <div class="summary-block" v-show="projection.length">
      <h2>Summary</h2>
      <p><strong>User Contributions ($):</strong> {{ formatCurrency(totalInvested) }}</p>
      <p><strong>Total Interest ($):</strong> {{ formatCurrency(totalInterest) }}</p>
      <p><strong>Total Value (Nominal):</strong> {{ formatCurrency(finalValue) }}</p>
    </div>

    <div class="chart-container" v-show="projection.length">
      <canvas ref="chartRef"></canvas>
    </div>

    <div class="calculation-method">
      <p><strong>Calculation Notes:</strong></p>
      <p>Contributions are modeled monthly; compounding applies monthly or yearly per the selector.</p>
      <p v-if="inflationAdjustmentEnabled">
        Total Value line is shown in real (inflation-adjusted) dollars at {{ customInflationRate }}%/yr.
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onBeforeUnmount, nextTick } from 'vue'
import { useFinanceStore } from '@/stores/finance'   // <-- Data Hub (Pinia)
import Chart from 'chart.js/auto'

// ===== Data Hub (Pinia) =====
const finance = useFinanceStore()

// ===== Local, independently editable inputs =====
const initialInvestment = ref(10000)
const monthlyContribution = ref(500)
const growthRate = ref(7)
const years = ref(30)
const compoundingFrequency = ref('monthly')

const inflationAdjustmentEnabled = ref(false)
const customInflationRate = ref(2)

// ===== Validation =====
const errors = reactive({})
const fields = {
  initialInvestment,
  monthlyContribution,
  growthRate,
  years,
  customInflationRate,
}
const validateInput = (field) => {
  const refObj = fields[field]
  if (!refObj) return
  const value = Number(refObj.value)
  if (Number.isNaN(value) || value < 0) errors[field] = 'Invalid input'
  else delete errors[field]
}
const hasErrors = computed(() => Object.values(errors).some(Boolean))

// ===== Chart state =====
const chartRef = ref(null)
let chartInstance = null
const projection = ref([])

// ===== Utils =====
const formatCurrency = (val) =>
  Number(val || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

const destroyChart = () => { chartInstance?.destroy(); chartInstance = null }

const renderChart = () => {
  if (!chartRef.value) return
  const labels = projection.value.map((p) => p.yearLabel)
  const contribSeries = projection.value.map((p) => p.contributions)
  const totalSeries = projection.value.map((p) => p.displayValue)

  if (chartInstance) {
    chartInstance.data.labels = labels
    chartInstance.data.datasets[0].data = contribSeries
    chartInstance.data.datasets[1].data = totalSeries
    chartInstance.update()
    return
  }

  chartInstance = new Chart(chartRef.value.getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'User Contributions ($)',
          data: contribSeries,
          borderColor: '#ff6b9a',
          backgroundColor: 'rgba(255, 107, 154, 0.15)',
          fill: true,
          pointRadius: 0,
          tension: 0.2,
        },
        {
          label: 'Total Value ($)',
          data: totalSeries,
          borderColor: 'cyan',
          backgroundColor: 'rgba(0, 255, 255, 0.18)',
          fill: true,
          pointRadius: 0,
          tension: 0.2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { boxWidth: 22 } },
        tooltip: { callbacks: { label: (ctx) => ` ${formatCurrency(ctx.parsed.y)}` } },
      },
      scales: {
        x: {
          title: { display: true, text: 'Years' },
          ticks: {
            callback: (value, index) => {
              if (index % 12 !== 0) return ''
              if (typeof value === 'string') return value
              return `Year ${Math.floor(index / 12)}`
            },
          },
        },
        y: { title: { display: true, text: 'Value ($)' } },
      },
    },
  })
}

// ===== Projection logic =====
const generateProjection = async () => {
  if (hasErrors.value) return

  const totalMonths = Math.max(0, Math.floor(years.value * 12))
  const annualRate = Number(growthRate.value) / 100
  const infl = inflationAdjustmentEnabled.value ? Number(customInflationRate.value) / 100 : 0

  let balance = Number(initialInvestment.value) || 0
  const monthlyAdd = Number(monthlyContribution.value) || 0

  const data = []
  data.push({
    month: 0,
    yearLabel: 'Year 0',
    contributions: Number(initialInvestment.value) || 0,
    nominalValue: balance,
    displayValue: balance,
  })

  for (let m = 1; m <= totalMonths; m++) {
    balance += monthlyAdd
    if (compoundingFrequency.value === 'monthly') balance *= 1 + annualRate / 12
    else if (m % 12 === 0 && annualRate > 0) balance *= 1 + annualRate

    const yearsElapsed = m / 12
    const deflator = inflationAdjustmentEnabled.value ? Math.pow(1 + infl, yearsElapsed) : 1
    const realVal = balance / deflator

    data.push({
      month: m,
      yearLabel: `Year ${Math.floor(yearsElapsed)}`,
      contributions: (Number(initialInvestment.value) || 0) + monthlyAdd * m,
      nominalValue: balance,
      displayValue: realVal,
    })
  }

  projection.value = data
  await nextTick()
  renderChart()
}

// ===== Summary metrics =====
const totalInvested = computed(() => {
  const months = Math.max(0, Math.floor(years.value * 12))
  return (Number(initialInvestment.value) || 0) + (Number(monthlyContribution.value) || 0) * months
})
const finalValue = computed(() => (projection.value.length ? projection.value.at(-1).nominalValue : 0))
const totalInterest = computed(() => finalValue.value - totalInvested.value)

// ===== Auto-recalc with debounce (and initial auto-load) =====
let debounceTimer = null
const debouncedRecalc = () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => generateProjection(), 120)
}
watch(
  [
    initialInvestment,
    monthlyContribution,
    growthRate,
    years,
    compoundingFrequency,
    inflationAdjustmentEnabled,
    customInflationRate,
  ],
  () => {
    Object.keys(fields).forEach((k) => validateInput(k))
    if (!hasErrors.value) debouncedRecalc()
  },
  { immediate: true }
)

// ====== Data Hub integration ======
// Pull defaults from the Data Input store into local fields (does not overwrite later unless you click Sync)
function syncFromHub() {
  // assets sum → initial investment
  const assetsTotal =
    (finance.assets?.reduce((s, a) => s + (Number(a.value) || 0), 0)) || 0

  // contributions sum (monthly)
  const contribMonthly =
    (finance.contributions?.reduce((s, c) => s + (Number(c.amount) || 0), 0)) || 0

  // assumptions
  const gr = Number(finance.assumptions?.growthRatePct ?? growthRate.value)
  const infl = Number(finance.assumptions?.inflationRatePct ?? customInflationRate.value)

  // horizon: profile.retirementAge - profile.currentAge (fallback to existing years)
  const prof = finance.profile ?? {}
  const horizon = (Number(prof.retirementAge) || 0) - (Number(prof.currentAge) || 0)
  const yrs = horizon > 0 ? horizon : years.value

  initialInvestment.value = assetsTotal
  monthlyContribution.value = contribMonthly
  growthRate.value = isFinite(gr) ? gr : growthRate.value
  customInflationRate.value = isFinite(infl) ? infl : customInflationRate.value
  years.value = yrs

  // optional: enable inflation if store has a rate
  inflationAdjustmentEnabled.value = (finance.assumptions?.inflationRatePct ?? null) != null

  generateProjection()
}

// Push this tab’s results to the store so the Dashboard can use them
function saveToHub() {
  const payload = {
    currentValue: finalValue.value,
    contributionsToDate: totalInvested.value,
    interestToDate: totalInterest.value,
    curveMonthly: projection.value.map((p, idx) => ({ t: idx, value: p.nominalValue })),
  }
  if (typeof finance.setInvestmentSnapshot === 'function') {
    finance.setInvestmentSnapshot(payload)
  } else {
    // light fallback if you didn't add setInvestmentSnapshot to the store
    finance.investment = finance.investment || {}
    finance.investment = { ...finance.investment, ...payload }
  }
}

// ===== Reset & cleanup =====
function resetCalculator() {
  // keep local independence; don't touch Data Hub
  initialInvestment.value = 10000
  monthlyContribution.value = 500
  growthRate.value = 7
  years.value = 30
  compoundingFrequency.value = 'monthly'
  inflationAdjustmentEnabled.value = false
  customInflationRate.value = 2
  projection.value = []
  destroyChart()
  generateProjection()
}

onBeforeUnmount(() => destroyChart())

// Seed once from the Data Hub so the tab starts in sync, but remains independently editable
syncFromHub()
</script>

<style scoped>
.page-content {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
  box-sizing: border-box;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  color: white;
}

.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 1rem;
}
.actions { display: flex; gap: 8px; }
button { padding: 0.55rem 0.9rem; border: none; border-radius: 6px; cursor: pointer; }
button.primary { background: #0e5cff; color: #fff; }
button.ghost { background: #1e1e1e; color: #e6e6e6; border: 1px solid #2c2c2c; }
button.primary:hover { filter: brightness(1.1); }
button.ghost:hover { background: #262626; }

.form-stacked {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  max-width: 520px;
  margin: 0 auto 1.25rem;
}
.form-stacked label { display: flex; flex-direction: column; width: 100%; font-size: 0.9rem; }
.inflation-row { display: flex; align-items: center; gap: 0.5rem; }

input, select {
  padding: 0.5rem;
  font-size: 0.9rem;
  border: 1px solid #3a3a3a;
  border-radius: 6px;
  margin-top: 0.3rem;
  background: #1e1e1e;
  color: #eee;
}

.button-row { display: flex; gap: 0.75rem; width: 100%; margin-top: 0.5rem; }
.calculate-button, .reset-button {
  flex: 1; padding: 0.65rem; border: none; cursor: pointer; border-radius: 6px; font-size: 0.95rem;
}
.calculate-button { background-color: #4caf50; color: white; }
.reset-button { background-color: #f44336; color: white; }

/* Summary + Chart */
.summary-block { text-align: center; margin: 1.25rem auto 0.75rem; }
.summary-block h2 { margin-bottom: 0.75rem; }

.chart-container {
  position: relative; width: 100%; max-width: 1100px; height: 480px; margin: 0.5rem auto 2rem;
}
canvas { width: 100% !important; height: 100% !important; }

.calculation-method { text-align: center; font-size: 0.9rem; margin-top: auto; }

.error { color: #ff6b6b; font-size: 0.8rem; }
</style>
