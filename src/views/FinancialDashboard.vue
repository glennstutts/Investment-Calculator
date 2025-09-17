<template>
  <div class="dash">
    <section class="grid">
      <!-- Net Worth -->
      <div class="card kpi">
        <div class="kpi-header">NET WORTH</div>
        <div class="kpi-value">{{ fmtMoney(netWorth) }}</div>
        <div class="kpi-sub">
          PAST YEAR
          <span :class="deltaClass">{{ fmtMoney(delta.abs) }}</span>
          <span :class="deltaClass">({{ (delta.pct*100).toFixed(2) }}%)</span>
        </div>
        <div class="mini-chart">
          <canvas ref="nwRef"></canvas>
        </div>
      </div>

      <!-- Assets -->
      <div class="card kpi">
        <div class="kpi-header">ASSETS</div>
        <div class="kpi-value">{{ fmtMoney(assetsTotal) }}</div>
        <div class="scroll-list">
          <div v-for="a in assets" :key="a.id" class="row">
            <span class="pill pill-asset">{{ a.label }}</span>
            <span class="val">{{ fmtMoney(a.value) }}</span>
          </div>
        </div>
      </div>

      <!-- Liabilities -->
      <div class="card kpi">
        <div class="kpi-header">LIABILITIES</div>
        <div class="kpi-value">{{ fmtMoney(liabilitiesTotal) }}</div>
        <div class="scroll-list">
          <div v-for="l in liabilities" :key="l.id" class="row">
            <span class="pill pill-debt">{{ l.label }}</span>
            <span class="val">{{ fmtMoney(l.balance) }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-title">Current Projections</div>
        <div class="big-chart">
          <canvas ref="projRef"></canvas>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Add Plan</div>
        <div class="muted">Create a new plan</div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, computed, watch } from 'vue'
import Chart from 'chart.js/auto'
import { useFinanceStore } from '@/stores/finance'

const store = useFinanceStore()

const assets = computed(() => store.assets)
const liabilities = computed(() => store.liabilities)
const netWorth = computed(() => store.netWorth)
const assetsTotal = computed(() => store.assetsTotal)
const liabilitiesTotal = computed(() => store.liabilitiesTotal)
const delta = computed(() => store.netWorthDelta1Y)
const deltaClass = computed(() => (delta.value.abs >= 0 ? 'pos' : 'neg'))

const dashboardCurve = computed(() => store.dashboardCurve)

// charts
const nwRef = ref(null)
let nwChart = null
const projRef = ref(null)
let projChart = null

const fmtMoney = (n) =>
  Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

function drawNW() {
  if (!nwRef.value) return
  const labels = dashboardCurve.value.map(p => p.label)
  const data = dashboardCurve.value.map(p => p.value)

  if (nwChart) {
    nwChart.data.labels = labels
    nwChart.data.datasets[0].data = data
    nwChart.update()
    return
  }

  nwChart = new Chart(nwRef.value.getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Net Worth',
        data,
        borderColor: 'cyan',
        backgroundColor: 'rgba(0,255,255,0.18)',
        fill: true,
        pointRadius: 0,
        tension: 0.25,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { maxTicksLimit: 6 } },
        y: { ticks: { callback: v => '$' + Number(v).toLocaleString() } }
      }
    }
  })
}

function drawProj() {
  if (!projRef.value) return
  const labels = dashboardCurve.value.map(p => p.label)
  const data = dashboardCurve.value.map(p => p.value)

  if (projChart) {
    projChart.data.labels = labels
    projChart.data.datasets[0].data = data
    projChart.update()
    return
  }

  projChart = new Chart(projRef.value.getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Base Case',
        data,
        borderColor: '#ff6b6b',
        backgroundColor: 'rgba(255,107,107,0.15)',
        fill: true,
        pointRadius: 0,
        tension: 0.25,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'top' } },
      scales: {
        x: { ticks: { maxTicksLimit: 8 } },
        y: { ticks: { callback: v => '$' + Number(v).toLocaleString() } }
      }
    }
  })
}

watch(dashboardCurve, () => { drawNW(); drawProj() })
onMounted(() => { drawNW(); drawProj() })
onBeforeUnmount(() => { nwChart?.destroy(); projChart?.destroy() })
</script>

<style scoped>
.dash { display: flex; flex-direction: column; gap: 16px; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

.card {
  background: #14171a;
  border: 1px solid #24292e;
  border-radius: 12px;
  padding: 14px 16px;
}

.kpi-header { font-size: 12px; color: #a0a0a0; margin-bottom: 6px; }
.kpi-value  { font-size: 28px; font-weight: 800; margin-bottom: 6px; }
.kpi-sub    { font-size: 12px; color: #a0a0a0; margin-bottom: 6px; }
.pos { color: #3ddc84; margin-left: 4px; }
.neg { color: #ff6b6b; margin-left: 4px; }

.kpi { position: relative; }
.mini-chart { height: 110px; margin-top: 8px; }

.scroll-list { max-height: 150px; overflow: auto; margin-top: 8px; }
.row { display: flex; justify-content: space-between; padding: 6px 0; }
.pill { padding: 4px 8px; border-radius: 8px; font-size: 12px; }
.pill-asset { background: #0f3d5e; color: #a8ddff; }
.pill-debt  { background: #522; color: #ffbdbd; }
.val { color: #d6d6d6; }

.big-chart { height: 260px; }

@media (max-width: 1100px) {
  .grid { grid-template-columns: 1fr; }
  .grid-2 { grid-template-columns: 1fr; }
}
</style>
