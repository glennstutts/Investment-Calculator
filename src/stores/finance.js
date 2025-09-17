// src/stores/finance.js
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'

export const useFinanceStore = defineStore('finance', () => {
  // ---- Core profile & assumptions (seeded, editable in Data Hub) ----
  const profile = ref({
    currentAge: 30,
    retirementAge: 65,
    endAge: 90,
    includeSocialSecurity: false,
    socialSecurityIncome: 20000, // optional default if enabled
  })

  const assumptions = ref({
    growthRatePct: 7,      // nominal annual growth
    inflationRatePct: 2.5, // CPI assumption
  })

  // ---- Ledgers: user-editable lists in Data Hub ----
  // Asset: { id, label, value }
  const assets = ref([
    // { id:'brokerage', label:'Taxable Investments', value: 50000 }
  ])

  // Liability: { id, label, balance }
  const liabilities = ref([
    // { id:'mortgage', label:'Mortgage', balance: 415000 }
  ])

  // Monthly contributions: { id, label, amount }
  const contributions = ref([
    // { id:'401k', label:'401(k)', amount: 800 }
  ])

  // Retirement withdrawals policy
  const withdrawals = ref({
    type: 'fixed',        // 'fixed' | 'percent'
    amountAnnual: 120000, // used if type==='fixed'
    percentOfAssets: 4,   // used if type==='percent'
  })

  // ---- Derived totals (consumed by Dashboard/others) ----
  const assetsTotal = computed(() => assets.value.reduce((s, a) => s + (+a.value || 0), 0))
  const liabilitiesTotal = computed(() => liabilities.value.reduce((s, l) => s + (+l.balance || 0), 0))
  const netWorth = computed(() => assetsTotal.value - liabilitiesTotal.value)
  const monthlyContributionTotal = computed(() => contributions.value.reduce((s, c) => s + (+c.amount || 0), 0))

  // ---- Investment & Retirement snapshots (set by tabs on Save to Data Hub) ----
  const investment = ref({
    currentValue: 0,
    contributionsToDate: 0,
    interestToDate: 0,
    curveMonthly: [], // [{ t: monthIdx, value }]
  })
  const retirement = ref({
    retirementAge: null,
    endAge: null,
    balanceAtRetirement: 0,
    endBalance: 0,
    contributionsAllTime: 0,
    curveYearly: [], // [{ t: age, value }]
  })

  // ---- Mutations used by tabs ----
  function setInvestmentSnapshot(snap) {
    investment.value = { ...investment.value, ...snap }
  }
  function setRetirementSnapshot(snap) {
    retirement.value = { ...retirement.value, ...snap }
  }

  // ---- Helpers for Data Hub UI ----
  function upsert(listRef, item, key = 'id') {
    const list = listRef.value
    const i = list.findIndex(x => x[key] === item[key])
    if (i >= 0) list[i] = { ...list[i], ...item }
    else list.push(item)
  }
  function removeById(listRef, id, key = 'id') {
    listRef.value = listRef.value.filter(x => x[key] !== id)
  }

  // ---- Persistence (localStorage) ----
  const STORAGE_KEY = 'finance_store_v1'
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const s = JSON.parse(saved)
      if (s.profile) Object.assign(profile.value, s.profile)
      if (s.assumptions) Object.assign(assumptions.value, s.assumptions)
      if (Array.isArray(s.assets)) assets.value = s.assets
      if (Array.isArray(s.liabilities)) liabilities.value = s.liabilities
      if (Array.isArray(s.contributions)) contributions.value = s.contributions
      if (s.withdrawals) Object.assign(withdrawals.value, s.withdrawals)
      if (s.investment) investment.value = s.investment
      if (s.retirement) retirement.value = s.retirement
    }
  } catch {}

  watch(
    [profile, assumptions, assets, liabilities, contributions, withdrawals, investment, retirement],
    () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profile: profile.value,
          assumptions: assumptions.value,
          assets: assets.value,
          liabilities: liabilities.value,
          contributions: contributions.value,
          withdrawals: withdrawals.value,
          investment: investment.value,
          retirement: retirement.value,
        })
      )
    },
    { deep: true }
  )

  return {
    // state
    profile, assumptions, assets, liabilities, contributions, withdrawals,
    investment, retirement,
    // derived
    assetsTotal, liabilitiesTotal, netWorth, monthlyContributionTotal,
    // mutations
    setInvestmentSnapshot, setRetirementSnapshot,
    // helpers
    upsert, removeById,
  }
})
