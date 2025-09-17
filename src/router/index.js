// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router'

// Views
import InvestmentCalculator from '@/views/InvestmentCalculator.vue'
import RetirementCalculator from '@/views/RetirementCalculator.vue'
import BudgetPlanner from '@/views/BudgetPlanner.vue'
import DataInput from '@/views/DataInput.vue' // NEW

const routes = [
  { path: '/', redirect: { name: 'Investment' } },
  { path: '/investment', name: 'Investment', component: InvestmentCalculator },
  { path: '/retirement', name: 'Retirement', component: RetirementCalculator },
  { path: '/budget',     name: 'Budget',     component: BudgetPlanner },
  { path: '/data',       name: 'Data',       component: DataInput } // NEW
]

export default createRouter({
  history: createWebHistory(),
  routes
})
