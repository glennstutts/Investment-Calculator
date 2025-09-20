import { defineStore } from 'pinia'

export const useFinanceStore = defineStore('finance', {
  state: () => ({
    profile: {
      currentAge: 30,
      retirementAge: 65,
      endAge: 90,
      includeSocialSecurity: true,
    },
    assumptions: {
      growthRatePct: 7,
      inflationRatePct: 2.5,
    },
    contributions: [
      { label: '401k', amount: 1500, cadence: 'monthly' },
      { label: 'Brokerage', amount: 500, cadence: 'monthly' },
    ],
    assets: [
      { label: 'House', value: 950000 },
      { label: '401k', value: 200000 },
      { label: 'Roth IRA', value: 120000 },
      { label: 'Savings', value: 70000 },
    ],
    liabilities: [
      { label: 'Mortgage', value: 95000 },
      { label: 'Car Loan', value: 6500 },
    ],
    withdrawals: {
      type: 'fixed',
      amountAnnual: 120000,
    },
    retirement: {} // will be updated by calculators
  }),

  getters: {
    totalAssets: (state) => state.assets.reduce((sum, a) => sum + (a.value || 0), 0),
    totalLiabilities: (state) => state.liabilities.reduce((sum, l) => sum + (l.value || 0), 0),
    netWorth: (state) => {
      const assets = state.assets.reduce((sum, a) => sum + (a.value || 0), 0)
      const liab = state.liabilities.reduce((sum, l) => sum + (l.value || 0), 0)
      return assets - liab
    },
  },

  actions: {
    setRetirementSnapshot(snapshot) {
      this.retirement = snapshot
    },
    addAsset(asset) {
      this.assets.push(asset)
    },
    addLiability(liab) {
      this.liabilities.push(liab)
    }
  }
})
