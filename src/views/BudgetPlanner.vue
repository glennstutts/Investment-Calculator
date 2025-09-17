<template>
  <div class="page-content">
    <div class="header-row">
      <h2 class="title">Budget Planner</h2>

      <div class="actions">
        <button class="ghost" @click="syncFromHub">Sync from Data Hub</button>
        <button class="primary" @click="saveToHub">Save to Data Hub</button>
      </div>
    </div>

    <div class="goal-row">
      <div class="input-group">
        <label for="income">Monthly Income ($):</label>
        <input type="number" id="income" v-model.number="incomeLocal" class="black-input" />
      </div>
      <div class="input-group">
        <label for="goal">Savings Goal ($/mo):</label>
        <input type="number" id="goal" v-model.number="savingsGoalLocal" class="black-input" />
      </div>
    </div>

    <div class="expenses">
      <div class="exp-header">
        <h3>Expenses</h3>
        <small class="hint">Preset categories are read-only; add custom ones freely.</small>
      </div>

      <div
        v-for="(expense, index) in expensesLocal"
        :key="expense.id || index"
        class="expense-row"
      >
        <input
          v-model="expense.category"
          :readonly="presetCategories.includes(expense.category)"
          class="black-input"
        />
        <input v-model.number="expense.amount" type="number" class="black-input" />
        <button @click="removeExpense(index)">❌</button>
      </div>

      <div class="add-row">
        <input v-model="newExpense.category" placeholder="New Category" class="black-input w200" />
        <input v-model.number="newExpense.amount" type="number" placeholder="Amount ($/mo)" class="black-input w140" />
        <button @click="addExpense">+ Add Custom Category</button>
      </div>
    </div>

    <div class="summary-and-chart">
      <div class="summary">
        <p><strong>Total Income:</strong> {{ money(incomeLocal) }}</p>
        <p><strong>Total Expenses:</strong> {{ money(totalExpenses) }}</p>
        <p>
          <strong>Balance:</strong>
          <span :class="balance >= 0 ? 'positive' : 'negative'">{{ money(balance) }}</span>
        </p>
        <p><strong>Goal Met:</strong> {{ goalMet ? '✅' : '❌' }}</p>
      </div>

      <div class="chart-container">
        <canvas ref="pieRef"></canvas>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useFinanceStore } from '@/stores/finance'
import Chart from 'chart.js/auto'

// -------- Data Hub (Pinia) --------
const finance = useFinanceStore()
// optional if you created a budget object in your store
const hubBudget = finance.budget ?? ref({})

// -------- Presets & local (independent) state --------
const presetCategories = [
  'Rent/Mortgage', 'Utilities', 'Groceries', 'Transportation', 'Insurance',
  'Subscriptions', 'Debt Payments', 'Childcare', 'Entertainment', 'Dining Out', 'Travel', 'Miscellaneous'
]

const incomeLocal = ref(0)
const savingsGoalLocal = ref(0)
const expensesLocal = ref([])
const newExpense = ref({ category: '', amount: null })

// -------- Derived --------
const totalExpenses = computed(() => expensesLocal.value.reduce((s, e) => s + (+e.amount || 0), 0))
const balance = computed(() => (+incomeLocal.value || 0) - totalExpenses.value)
const goalMet = computed(() => balance.value >= (+savingsGoalLocal.value || 0))
const money = (n) => Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

// -------- Chart --------
const pieRef = ref(null)
let pieInstance = null

function drawPie() {
  if (!pieRef.value) return
  const labels = expensesLocal.value.map(e => e.category || '—')
  const data = expensesLocal.value.map(e => +e.amount || 0)

  if (pieInstance) {
    pieInstance.data.labels = labels
    pieInstance.data.datasets[0].data = data
    pieInstance.update()
    return
  }

  pieInstance = new Chart(pieRef.value.getContext('2d'), {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: [
          '#4caf50', '#f44336', '#2196f3', '#ff9800', '#9c27b0', '#00bcd4',
          '#8bc34a', '#ffc107', '#e91e63', '#3f51b5', '#795548', '#009688',
          '#cddc39', '#607d8b', '#b39ddb', '#80cbc4'
        ]
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'right' } }
    }
  })
}

watch([expensesLocal], () => drawPie(), { deep: true })

onBeforeUnmount(() => { pieInstance?.destroy(); pieInstance = null })

// -------- Tab actions --------
function addExpense() {
  if (!newExpense.value.category || newExpense.value.amount == null) return
  expensesLocal.value.push({ id: crypto.randomUUID?.() ?? String(Date.now()), ...newExpense.value })
  newExpense.value = { category: '', amount: null }
}
function removeExpense(index) {
  expensesLocal.value.splice(index, 1)
}

// 1) SYNC FROM DATA HUB (pull defaults into this tab, but do not auto-overwrite later)
function syncFromHub() {
  // If your Data Hub (store) already has a budget object, prefer it
  const fromHub = hubBudget?.value ?? {}

  // fallback defaults if hub has nothing yet
  const fallbackIncome = fromHub.monthlyIncome
    ?? 0

  const fallbackGoal = fromHub.savingsGoal
    ?? Math.max(0, Math.round((fallbackIncome * 0.2) || 0)) // default 20% goal if unknown

  const fallbackExpenses = Array.isArray(fromHub.expenses) && fromHub.expenses.length
    ? fromHub.expenses
    : [
        { category: 'Rent/Mortgage', amount: 1500 },
        { category: 'Utilities', amount: 300 },
        { category: 'Groceries', amount: 600 },
        { category: 'Transportation', amount: 300 },
        { category: 'Insurance', amount: 400 },
        { category: 'Subscriptions', amount: 100 },
        { category: 'Debt Payments', amount: 350 },
        { category: 'Childcare', amount: 400 },
        { category: 'Entertainment', amount: 250 },
        { category: 'Dining Out', amount: 300 },
        { category: 'Travel', amount: 200 },
        { category: 'Miscellaneous', amount: 200 },
      ]

  incomeLocal.value = Number(fallbackIncome) || 0
  savingsGoalLocal.value = Number(fallbackGoal) || 0
  expensesLocal.value = fallbackExpenses.map((e, i) => ({
    id: e.id ?? `${e.category}-${i}`,
    category: e.category ?? '',
    amount: Number(e.amount) || 0,
  }))

  drawPie()
}

// 2) SAVE TO DATA HUB (push this tab’s edits to the store)
function saveToHub() {
  const payload = {
    monthlyIncome: Number(incomeLocal.value) || 0,
    savingsGoal: Number(savingsGoalLocal.value) || 0,
    expenses: expensesLocal.value.map(e => ({ id: e.id, category: e.category, amount: Number(e.amount) || 0 })),
  }

  // If your store already exposes a 'setBudgetSnapshot', use that. Otherwise, just attach to store.
  if (typeof finance.setBudgetSnapshot === 'function') {
    finance.setBudgetSnapshot(payload)
  } else {
    // create/overwrite a 'budget' bag on the store for convenience
    finance.budget = ref(payload)   // if not defined
    finance.budget.value = payload  // or update
  }
}

// Seed from Data Hub on first mount
onMounted(() => {
  syncFromHub()
})
</script>

<style scoped>
.page-content {
  max-width: 1000px;
  margin: 0 auto;
  padding: 2rem;
  min-height: 100vh;
  box-sizing: border-box;
}
.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.title { margin: 0 0 1rem; font-size: 2rem; }
.actions { display: flex; gap: 8px; }
button {
  padding: 0.55rem 0.9rem;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
button.primary { background: #0e5cff; color: #fff; }
button.ghost { background: #1e1e1e; color: #e6e6e6; border: 1px solid #2c2c2c; }
button.primary:hover { filter: brightness(1.1); }
button.ghost:hover { background: #262626; }

.goal-row {
  display: flex;
  justify-content: center;
  gap: 1rem;
  flex-wrap: wrap;
  align-items: flex-end;
  margin: 1rem 0;
}

.input-group,
.expenses,
.summary {
  margin-bottom: 1rem;
}

.input-group input,
.expense-row input,
select {
  padding: 0.5rem;
  margin-top: 0.25rem;
  width: 100%;
  max-width: 300px;
  background: #0e0e0e;
  color: white;
  border: 1px solid #2b2b2b;
  border-radius: 6px;
}

.expenses .exp-header { display:flex; align-items:end; gap:8px; }
.hint { color:#9aa0a6 }

.expense-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.expense-row input { flex: 1; }

.add-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: .25rem;
}
.w200 { width: 200px; } .w140 { width: 140px; }

.expense-row button,
button {
  padding: 0.5rem 1rem;
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
.expense-row button { background: #e53935; }
.expense-row button:hover { filter: brightness(1.05); }

.summary p {
  margin: 0.3rem 0;
  font-size: 1rem;
}
.positive { color: #2e7d32; }
.negative { color: #c62828; }

.summary-and-chart {
  display: flex;
  justify-content: center;
  gap: 2rem;
  flex-wrap: wrap;
  align-items: flex-start;
}

.chart-container {
  max-width: 520px;
  width: 100%;
  margin: 1rem auto;
}
</style>
