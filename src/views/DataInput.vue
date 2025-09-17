<template>
  <div class="data-input">
    <header class="header">
      <h1>Data Hub</h1>
      <div class="actions">
        <button @click="exportJson">Export JSON</button>
        <input ref="fileInput" type="file" accept="application/json" style="display:none" @change="onImport" />
        <button @click="fileInput.click()">Import JSON</button>
      </div>
    </header>

    <!-- Assumptions -->
    <section class="card">
      <h2>Assumptions</h2>
      <div class="grid">
        <label class="field">Investment Growth Rate (%)
          <input type="number" step="0.1" v-model.number="plan.assumptions.annualGrowthRate" />
        </label>
        <label class="field">Dividend Yield (%)
          <input type="number" step="0.1" v-model.number="plan.assumptions.dividend" />
        </label>
        <label class="field">Inflation (%)
          <input type="number" step="0.1" v-model.number="plan.assumptions.inflationRate" />
        </label>
        <div class="stat">
          <div class="stat-label">Real Rate of Return</div>
          <div class="stat-value">{{ realRate.toFixed(2) }}%</div>
        </div>
      </div>
    </section>

    <!-- Income -->
    <section class="card">
      <h2>Income <span class="muted">Monthly Total: {{ fmtCurrency(totalMonthlyIncome) }}</span></h2>
      <div class="row">
        <input v-model="draftIncome.label" placeholder="Label (e.g., Salary)" />
        <input type="number" v-model.number="draftIncome.amount" placeholder="Amount" />
        <select v-model="draftIncome.cadence">
          <option value="monthly">Monthly</option>
          <option value="annual">Annual</option>
        </select>
        <button @click="addIncome">+ Add</button>
      </div>
      <ul class="list">
        <li v-for="(r,i) in plan.income" :key="i">
          <span class="mono">{{ r.label }}</span>
          <span class="mono">{{ fmtCurrency(r.amount) }} ({{ r.cadence }})</span>
          <button @click="editIncome(i)">Edit</button>
          <button class="danger" @click="removeIncome(i)">Remove</button>
        </li>
      </ul>
    </section>

    <!-- Expenses -->
    <section class="card">
      <h2>Expenses <span class="muted">Monthly Total: {{ fmtCurrency(totalMonthlyExpenses) }}</span></h2>
      <div class="row">
        <input v-model="draftExpense.label" placeholder="Label (e.g., Groceries)" />
        <input type="number" v-model.number="draftExpense.amount" placeholder="Amount" />
        <select v-model="draftExpense.cadence">
          <option value="monthly">Monthly</option>
          <option value="annual">Annual</option>
          <option value="one_time">One-time</option>
        </select>
        <button @click="addExpense">+ Add</button>
      </div>
      <ul class="list">
        <li v-for="(r,i) in plan.expenses" :key="i">
          <span class="mono">{{ r.label }}</span>
          <span class="mono">{{ fmtCurrency(r.amount) }} ({{ r.cadence }})</span>
          <button @click="editExpense(i)">Edit</button>
          <button class="danger" @click="removeExpense(i)">Remove</button>
        </li>
      </ul>
    </section>

    <!-- Real Assets -->
    <section class="card">
      <h2>Real Assets <span class="muted">Total Value: {{ fmtCurrency(totalRealAssets) }}</span></h2>
      <div class="row">
        <input v-model="draftAsset.label" placeholder="Label (e.g., House)" />
        <input type="number" v-model.number="draftAsset.value" placeholder="Value ($)" />
        <input type="number" step="0.01" v-model.number="draftAsset.loanApr" placeholder="Loan APR (%)" />
        <input type="number" v-model.number="draftAsset.payment" placeholder="Payment ($/mo)" />
        <button @click="addRealAsset">+ Add</button>
      </div>
      <ul class="list">
        <li v-for="(r,i) in plan.realAssets" :key="i">
          <span class="mono">{{ r.label }}</span>
          <span class="mono">{{ fmtCurrency(r.value) }}</span>
          <span class="mono">{{ r.loanApr ? r.loanApr + '%' : '—' }}</span>
          <span class="mono">{{ r.payment ? fmtCurrency(r.payment) + '/mo' : '—' }}</span>
          <button @click="editRealAsset(i)">Edit</button>
          <button class="danger" @click="removeRealAsset(i)">Remove</button>
        </li>
      </ul>
    </section>

    <!-- Priorities -->
    <section class="card">
      <h2>Cash Flow Priorities</h2>
      <div class="row">
        <input v-model="draftPriority.label" placeholder="Label (e.g., Emergency Fund)" />
        <select v-model="draftPriority.type">
          <option value="savings">Save Leftover</option>
          <option value="debt">Pay Down Debt</option>
          <option value="invest">Invest</option>
        </select>
        <button @click="addPriority">+ Add</button>
      </div>
      <ul class="list">
        <li v-for="(r,i) in plan.priorities" :key="i">
          <span class="mono">{{ r.label }}</span>
          <span class="mono">{{ r.type }}</span>
          <button @click="editPriority(i)">Edit</button>
          <button class="danger" @click="removePriority(i)">Remove</button>
        </li>
      </ul>
    </section>

    <!-- Taxes (basic inline editing) -->
    <section class="card">
      <h2>Taxes</h2>
      <div class="grid">
        <label class="field">Filing Status
          <select v-model="plan.taxes.filingStatus">
            <option value="single">Single</option>
            <option value="joint">Joint</option>
            <option value="hoh">Head of Household</option>
            <option value="separate">Married Filing Separately</option>
          </select>
        </label>
        <label class="field">Ordinary Income (Eff. %)
          <input type="number" step="0.1" v-model.number="plan.taxes.ordinaryRate" />
        </label>
        <label class="field">Cap Gains (Eff. %)
          <input type="number" step="0.1" v-model.number="plan.taxes.capGainsRate" />
        </label>
        <label class="field">Dividend Treatment
          <select v-model="plan.taxes.dividendTreatment">
            <option value="stocks_cap_gains_bonds_income">Stock: Cap Gains, Bonds: Income</option>
            <option value="all_income">All as ordinary income</option>
            <option value="all_cap_gains">All as capital gains</option>
          </select>
        </label>
        <label class="field">Fin. Tx
          <select v-model="plan.taxes.finTx">
            <option value="none">None</option>
            <option value="low">Low</option>
            <option value="high">High</option>
          </select>
        </label>
        <label class="field">Wealth Tax
          <select v-model="plan.taxes.wealthTax">
            <option value="none">None</option>
            <option value="modest">Modest</option>
            <option value="aggressive">Aggressive</option>
          </select>
        </label>
        <label class="field">Withholding
          <input v-model="plan.taxes.withholding" placeholder="Tax-Deferred: 20%, Taxable: 10%" />
        </label>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { usePlanStore } from '@/stores/plan'

const plan = usePlanStore()

/* Drafts */
const draftIncome = ref({ label: '', amount: null, cadence: 'monthly' })
const draftExpense = ref({ label: '', amount: null, cadence: 'monthly' })
const draftAsset   = ref({ label: '', value: null, loanApr: null, payment: null })
const draftPriority = ref({ label: '', type: 'savings' })

/* Totals */
const totalMonthlyIncome = computed(() =>
  plan.income.reduce((s, r) => s + (r.cadence === 'annual' ? (Number(r.amount) || 0) / 12 : (Number(r.amount) || 0)), 0)
)
const totalMonthlyExpenses = computed(() =>
  plan.expenses.reduce((s, r) => {
    const v = Number(r.amount) || 0
    if (r.cadence === 'annual') return s + v / 12
    if (r.cadence === 'one_time') return s // ignore for monthly, or distribute if you prefer
    return s + v
  }, 0)
)
const totalRealAssets = computed(() =>
  plan.realAssets.reduce((s, r) => s + (Number(r.value) || 0), 0)
)
const realRate = computed(() =>
  Math.max(0, (Number(plan.assumptions.annualGrowthRate) + Number(plan.assumptions.dividend)) - Number(plan.assumptions.inflationRate))
)

/* Mutators: Income */
function addIncome () {
  const v = Number(draftIncome.value.amount)
  if (!draftIncome.value.label || isNaN(v)) return
  plan.income.push({ label: draftIncome.value.label.trim(), amount: v, cadence: draftIncome.value.cadence })
  draftIncome.value = { label: '', amount: null, cadence: 'monthly' }
}
function removeIncome(i){ plan.income.splice(i,1) }
function editIncome(i){ const r = plan.income[i]; draftIncome.value = { ...r }; plan.income.splice(i,1) }

/* Mutators: Expenses */
function addExpense () {
  const v = Number(draftExpense.value.amount)
  if (!draftExpense.value.label || isNaN(v)) return
  plan.expenses.push({ label: draftExpense.value.label.trim(), amount: v, cadence: draftExpense.value.cadence })
  draftExpense.value = { label: '', amount: null, cadence: 'monthly' }
}
function removeExpense(i){ plan.expenses.splice(i,1) }
function editExpense(i){ const r = plan.expenses[i]; draftExpense.value = { ...r }; plan.expenses.splice(i,1) }

/* Mutators: Real Assets */
function addRealAsset () {
  const v = Number(draftAsset.value.value)
  if (!draftAsset.value.label || isNaN(v)) return
  plan.realAssets.push({
    label: draftAsset.value.label.trim(),
    value: v,
    loanApr: draftAsset.value.loanApr ? Number(draftAsset.value.loanApr) : null,
    payment: draftAsset.value.payment ? Number(draftAsset.value.payment) : null
  })
  draftAsset.value = { label: '', value: null, loanApr: null, payment: null }
}
function removeRealAsset(i){ plan.realAssets.splice(i,1) }
function editRealAsset(i){ const r = plan.realAssets[i]; draftAsset.value = { ...r }; plan.realAssets.splice(i,1) }

/* Mutators: Priorities */
function addPriority(){
  if (!draftPriority.value.label) return
  plan.priorities.push({ label: draftPriority.value.label.trim(), type: draftPriority.value.type })
  draftPriority.value = { label: '', type: 'savings' }
}
function removePriority(i){ plan.priorities.splice(i,1) }
function editPriority(i){ const r = plan.priorities[i]; draftPriority.value = { ...r }; plan.priorities.splice(i,1) }

/* Export / Import */
const fileInput = ref(null)

function exportJson(){
  const obj = {
    meta: plan.meta,
    milestones: plan.milestones,
    assumptions: plan.assumptions,
    income: plan.income,
    expenses: plan.expenses,
    priorities: plan.priorities,
    realAssets: plan.realAssets,
    taxes: plan.taxes,
  }
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = 'plan.json'; a.click()
  URL.revokeObjectURL(url)
}

async function onImport(e){
  const f = e.target.files?.[0]
  if (!f) return
  try {
    const text = await f.text()
    const obj = JSON.parse(text)
    // Merge simply:
    if (obj.meta) plan.meta = { ...plan.meta, ...obj.meta }
    if (obj.milestones) plan.milestones = { ...plan.milestones, ...obj.milestones }
    if (obj.assumptions) plan.assumptions = { ...plan.assumptions, ...obj.assumptions }
    if (Array.isArray(obj.income)) plan.income = obj.income
    if (Array.isArray(obj.expenses)) plan.expenses = obj.expenses
    if (Array.isArray(obj.priorities)) plan.priorities = obj.priorities
    if (Array.isArray(obj.realAssets)) plan.realAssets = obj.realAssets
    if (obj.taxes) plan.taxes = { ...plan.taxes, ...obj.taxes }
  } finally {
    e.target.value = '' // allow re-upload same file
  }
}

/* Utils */
function fmtCurrency(v){
  return (Number(v)||0).toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}
</script>

<style scoped>
.data-input { display: flex; flex-direction: column; gap: 22px; }
.header { display: flex; align-items: center; justify-content: space-between; }
.actions { display: flex; gap: 10px; }
.card {
  background: #1e1f24; border: 1px solid #2a2b31; border-radius: 12px;
  padding: 16px; display: flex; flex-direction: column; gap: 12px;
}
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
.row { display: grid; grid-template-columns: 1fr 140px 140px 110px; gap: 8px; }
.row > input, .row > select { width: 100%; }
.field { display: flex; flex-direction: column; gap: 6px; }
input, select {
  background: #2b2d33; border: 1px solid #3a3d44; border-radius: 8px;
  padding: 8px 10px; color: #fff;
}
button {
  background: #2d66f6; color: white; border: 0; border-radius: 8px;
  padding: 8px 12px; cursor: pointer;
}
button:hover { background: #3a75fa; }
button.danger { background: #a13c3c; }
h2 { margin: 0; font-size: 1.1rem; }
.muted { opacity: 0.75; }
.list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; }
.list li { display: grid; grid-template-columns: 1fr 1fr auto auto; gap: 8px; align-items: center; }
.mono { font-variant-numeric: tabular-nums; }
.stat { display: flex; flex-direction: column; justify-content: flex-end; padding: 8px; }
.stat-label { opacity: .8; font-size: .9rem; }
.stat-value { font-weight: 700; }
</style>
