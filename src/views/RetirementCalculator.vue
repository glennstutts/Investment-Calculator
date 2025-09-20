<template>
  <div class="page-content">
    <div class="header-row">
      <h2>Retirement Forecast</h2>
      <div class="actions">
        <button class="ghost" @click="syncFromHub">Sync from Data Hub</button>
        <button class="primary" @click="saveToHub">Save to Data Hub</button>
      </div>
    </div>

    <ScenarioEditor
      :scenarios="scenarios"
      :selectedIndex="selectedScenarioIndex"
      @add="addScenario"
      @remove="removeScenario"
      @select="(i) => selectedScenarioIndex = i"
    />

    <div class="form-stacked">
      <div class="input-grid">
        <div class="input-box">
          <label>Current Age:</label>
          <input type="number" v-model.number="selectedScenario.inputs.currentAge" />
        </div>
        <div class="input-box">
          <label>Retirement Age:</label>
          <input type="number" v-model.number="selectedScenario.inputs.retirementAge" />
        </div>
        <div class="input-box">
          <label>Projected Death Age:</label>
          <input type="number" v-model.number="selectedScenario.inputs.projectedDeathAge" />
        </div>
        <div class="input-box">
          <label>Current Savings ($):</label>
          <input type="number" v-model.number="selectedScenario.inputs.currentSavings" />
        </div>
        <div class="input-box">
          <label>Monthly Contribution ($):</label>
          <input type="number" v-model.number="selectedScenario.inputs.monthlyContribution" />
        </div>
        <div class="input-box">
          <label>Annual Growth Rate (%):</label>
          <input type="number" v-model.number="selectedScenario.inputs.growthRate" />
        </div>
        <div class="input-box">
          <label>Withdrawal Type:</label>
          <select v-model="selectedScenario.inputs.drawdownType">
            <option value="amount">Fixed Amount</option>
            <option value="percentage">Percentage</option>
          </select>
        </div>
        <div class="input-box">
          <label>Annual Withdrawal:</label>
          <input type="number" v-model.number="selectedScenario.inputs.drawdownAmount" />
        </div>
        <div class="input-box checkbox-box">
          <input type="checkbox" id="inflationToggle" v-model="selectedScenario.inputs.showInflationAdjusted" />
          <label for="inflationToggle">Apply Inflation Adjustment</label>
        </div>
        <div class="input-box" v-if="selectedScenario.inputs.showInflationAdjusted">
          <label>Inflation Rate (%):</label>
          <input type="number" v-model.number="selectedScenario.inputs.inflationRate" />
        </div>
        <div class="input-box checkbox-box">
          <input type="checkbox" id="socialSecurityToggle" v-model="selectedScenario.inputs.includeSocialSecurity" />
          <label for="socialSecurityToggle">Include Social Security Income</label>
        </div>
      </div>

      <div class="button-row">
        <button class="calculate-button" @click="runAllProjections">Run Simulation</button>
      </div>
    </div>

    <div class="chart-container">
      <canvas id="retirementChart"></canvas>
    </div>

    <table class="summary-table">
      <thead>
        <tr>
          <th>Scenario</th>
          <th>Retirement Age</th>
          <th>Contributions</th>
          <th>Balance @ Retirement</th>
          <th>End Balance</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in scenarios" :key="s.id">
          <td>{{ s.label }}</td>
          <td>{{ s.inputs.retirementAge }}</td>
          <td>{{ formatCurrency(s.results.summary.totalContributions) }}</td>
          <td>{{ formatCurrency(s.results.summary.balanceAtRetirement) }}</td>
          <td>{{ formatCurrency(s.results.summary.finalBalance) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { Chart, registerables } from 'chart.js'
import { useFinanceStore } from '@/stores/finance'
import ScenarioEditor from './ScenarioEditor.vue'

Chart.register(...registerables)

const finance = useFinanceStore()

// ---------- Scenarios ----------
const scenarios = ref([
  {
    id: Date.now(),
    label: 'Base Case',
    inputs: {
      currentAge: 30,
      retirementAge: 65,
      projectedDeathAge: 90,
      currentSavings: 50000,
      monthlyContribution: 1000,
      growthRate: 7,
      inflationRate: 2.5,
      drawdownAmount: 120000,
      drawdownType: 'amount', // 'amount' | 'percentage'
      includeSocialSecurity: false,
      socialSecurityIncome: 20000,
      showInflationAdjusted: false,
      effectiveTaxRate: 19,
    },
    results: { median: [], summary: {} },
  },
])

let retirementChart = null
const selectedScenarioIndex = ref(0)
const selectedScenario = computed(() => scenarios.value[selectedScenarioIndex.value])

// ---------- Helpers ----------
function formatCurrency(val) {
  if (isNaN(val)) return '—'
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', maximumFractionDigits: 0,
  }).format(val)
}

function addScenario() {
  const base = JSON.parse(JSON.stringify(selectedScenario.value))
  base.id = Date.now()
  base.label = `Scenario ${scenarios.value.length + 1}`
  scenarios.value.push(base)
  selectedScenarioIndex.value = scenarios.value.length - 1
}
function removeScenario(index) {
  scenarios.value.splice(index, 1)
  selectedScenarioIndex.value = 0
}

// ---------- Simulation ----------
function runProjection(inputs) {
  const {
    currentAge, retirementAge, projectedDeathAge,
    currentSavings, monthlyContribution, growthRate,
    inflationRate, drawdownAmount, drawdownType,
    includeSocialSecurity, socialSecurityIncome,
    showInflationAdjusted
  } = inputs

  const results = []
  let balance = currentSavings
  const annualContribution = monthlyContribution * 12
  let withdrawal = drawdownAmount
  let totalContributions = 0
  let balanceAtRetirement = 0

  for (let age = currentAge; age <= projectedDeathAge; age++) {
    // Contributions before retirement
    if (age < retirementAge) {
      balance += annualContribution
      totalContributions += annualContribution
    }

    // Apply growth
    balance *= 1 + (growthRate / 100)

    // Withdrawals after retirement
    if (age >= retirementAge) {
      let withdrawThisYear = 0

      if (drawdownType === 'amount') {
        withdrawThisYear = withdrawal
      } else if (drawdownType === 'percentage') {
        withdrawThisYear = balance * (drawdownAmount / 100)
      }

      // Social Security offset
      if (includeSocialSecurity) {
        withdrawThisYear -= socialSecurityIncome
        if (withdrawThisYear < 0) withdrawThisYear = 0
      }

      balance -= withdrawThisYear

      // Adjust withdrawal for next year if inflation is enabled
      if (showInflationAdjusted && age >= retirementAge) {
        withdrawal *= 1 + (inflationRate / 100)
      }
    }

    if (age === retirementAge) balanceAtRetirement = balance
    results.push(balance < 0 ? 0 : balance)
  }

  return {
    median: results,
    summary: {
      totalContributions,
      balanceAtRetirement,
      finalBalance: balance,
    }
  }
}

function runAllProjections() {
  scenarios.value.forEach((s) => {
    s.results = runProjection(s.inputs)
  })
  renderChart()
}

function renderChart() {
  const canvas = document.getElementById('retirementChart')
  if (!canvas || !canvas.getContext) return
  retirementChart?.destroy()
  const ctx = canvas.getContext('2d')

  const base = scenarios.value[0]
  const labels = base.results.median.map((_, i) => `${base.inputs.currentAge + i}`)
  const datasets = scenarios.value.map((s, i) => ({
    label: s.label,
    data: s.results.median,
    borderColor: `hsl(${i * 60}, 70%, 60%)`,
    backgroundColor: 'transparent',
    tension: 0.3,
    pointRadius: 0,
    pointHoverRadius: 5,
  }))

  retirementChart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      animation: {
        duration: 800,
        easing: 'easeOutQuart'
      },
      plugins: {
        legend: { display: true },
        tooltip: {
          mode: 'index',
          intersect: false,
          callbacks: {
            label: (c) => `${c.dataset.label}: ${formatCurrency(c.parsed.y)}`,
          },
        },
      },
      scales: {
        y: { ticks: { callback: (v) => formatCurrency(v) } },
      },
    },
  })
}

onBeforeUnmount(() => retirementChart?.destroy())

// ---------- Data Hub integration ----------
function syncFromHub() {
  const prof = finance.profile ?? {}
  const asmp = finance.assumptions ?? {}
  const wdrw = finance.withdrawals ?? {}
  const assetsTotal = (finance.assets?.reduce((s, a) => s + (Number(a.value) || 0), 0)) || 0
  const contribMonthly = (finance.contributions?.reduce((s, c) => s + (Number(c.amount) || 0), 0)) || 0

  const base = selectedScenario.value.inputs
  base.currentAge = Number(prof.currentAge ?? base.currentAge)
  base.retirementAge = Number(prof.retirementAge ?? base.retirementAge)
  base.projectedDeathAge = Number(prof.endAge ?? base.projectedDeathAge)
  base.currentSavings = Number(assetsTotal)
  base.monthlyContribution = Number(contribMonthly)
  base.growthRate = Number(asmp.growthRatePct ?? base.growthRate)

  if (asmp.inflationRatePct != null) {
    base.inflationRate = Number(asmp.inflationRatePct)
    base.showInflationAdjusted = true
  }

  base.includeSocialSecurity = !!prof.includeSocialSecurity

  if (wdrw?.type === 'percent') {
    base.drawdownType = 'percentage'
    base.drawdownAmount = Number(wdrw.percentOfAssets ?? base.drawdownAmount)
  } else if (wdrw?.type === 'fixed') {
    base.drawdownType = 'amount'
    base.drawdownAmount = Number(wdrw.amountAnnual ?? base.drawdownAmount)
  }

  runAllProjections()
}

function saveToHub() {
  const s = scenarios.value[0]
  const summary = s.results?.summary ?? {}
  const curve = s.results?.median?.map((v, idx) => ({
    t: (s.inputs.currentAge || 0) + idx, value: v,
  })) ?? []

  const payload = {
    retirementAge: s.inputs.retirementAge,
    endAge: s.inputs.projectedDeathAge,
    balanceAtRetirement: summary.balanceAtRetirement ?? 0,
    endBalance: summary.finalBalance ?? 0,
    contributionsAllTime: summary.totalContributions ?? 0,
    curveYearly: curve,
  }

  if (typeof finance.setRetirementSnapshot === 'function') {
    finance.setRetirementSnapshot(payload)
  } else {
    finance.retirement = { ...finance.retirement, ...payload }
  }
}

// ---------- Run once on mount ----------
onMounted(() => { syncFromHub() })
</script>

<style scoped>
.page-content { max-width: 900px; margin: 0 auto; padding: 1.5rem; min-height: 100vh; box-sizing: border-box; }
.header-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: .75rem; }
.actions { display: flex; gap: 8px; }
button { padding: .55rem .9rem; border: none; border-radius: 6px; cursor: pointer; }
button.primary { background: #0e5cff; color: #fff; }
button.ghost { background: #1e1e1e; color: #e6e6e6; border: 1px solid #2c2c2c; }
button.primary:hover { filter: brightness(1.1); }
button.ghost:hover { background: #262626; }

.input-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1rem; }
.input-box { display: flex; flex-direction: column; }
.input-box input, .input-box select { background: #111; color: white; padding: .4rem; border: 1px solid #444; }

.button-row { margin-top: 1rem; display: flex; justify-content: flex-end; }
.calculate-button { background-color: #4caf50; color: white; padding: .6rem; border: none; border-radius: 4px; cursor: pointer; }

.chart-container { margin-top: 2rem; min-height: 300px; }
.summary-table { width: 100%; margin-top: 2rem; text-align: left; border-collapse: collapse; }
.summary-table th, .summary-table td { padding: .5rem; border-bottom: 1px solid #444; }
</style>
