import { defineStore } from 'pinia'

export const usePlanStore = defineStore('plan', {
  state: () => ({
    ui: {
      showWizard: false,
    },
    meta: {
      name: '',
      neverShowIntro: false,
    },
    milestones: {
      yourRetire:   { mode: 'atDate', date: '', age: 65 },
      spouseRetire: { mode: 'atDate', date: '', age: 65 },
      yourLife:     { mode: 'atYear', year: 90, age: 90 },
      spouseLife:   { mode: 'atYear', year: 90, age: 90 },
      fi:           { mode: 'metric', multiple: 25 },
    },
    assumptions: {
      annualGrowthRate: 6.0,
      dividend: 2.5,
      inflationRate: 3.0,
    },
    income: [],       // { label, amount, cadence }
    expenses: [],     // { label, amount, cadence }
    priorities: [],   // { label, type }
    realAssets: [],   // { label, value, loanApr, payment }
    taxes: {
      filingStatus: 'joint',
      ordinaryRate: 30,
      capGainsRate: 15,
      dividendTreatment: 'stocks_cap_gains_bonds_income',
      finTx: 'none',
      wealthTax: 'none',
      withholding: 'Tax-Deferred: 20%, Taxable: 10%',
    },
  }),

  actions: {
    /**
     * Merge payload from wizard into the store.
     */
    setAll(payload) {
      if (!payload) return

      if (payload.meta) {
        this.meta = { ...this.meta, ...payload.meta }
      }

      if (payload.milestones) {
        this.milestones = { ...this.milestones, ...payload.milestones }
      }

      if (payload.assumptions) {
        const { growth, inflation, dividend } = payload.assumptions
        this.assumptions.annualGrowthRate = Number(growth ?? this.assumptions.annualGrowthRate)
        this.assumptions.inflationRate = Number(inflation ?? this.assumptions.inflationRate)
        this.assumptions.dividend = Number(dividend ?? this.assumptions.dividend)
      }

      if (Array.isArray(payload.income)) {
        this.income = payload.income.map(r => ({
          label: r.label || 'Income',
          amount: Number(r.amount) || 0,
          cadence: r.cadence || 'monthly',
        }))
      }

      if (Array.isArray(payload.expenses)) {
        this.expenses = payload.expenses.map(r => ({
          label: r.label || 'Expense',
          amount: Number(r.amount) || 0,
          cadence: r.cadence || 'monthly',
        }))
      }

      if (Array.isArray(payload.priorities)) {
        this.priorities = payload.priorities
      }

      if (Array.isArray(payload.realAssets)) {
        this.realAssets = payload.realAssets
      }

      if (payload.taxes) {
        this.taxes = { ...this.taxes, ...payload.taxes }
      }
    },
  },
})
