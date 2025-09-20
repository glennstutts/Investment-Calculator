import { createRouter, createWebHistory } from 'vue-router'

// Views
import Dashboard from '../views/Dashboard.vue'
import InvestmentCalculator from '../views/InvestmentCalculator.vue'
import RetirementCalculator from '../views/RetirementCalculator.vue'
import BudgetPlanner from '../views/BudgetPlanner.vue'
import DataInput from '../views/DataInput.vue'
import Intake from '../views/Intake.vue'

const routes = [
  { path: '/',          name: 'Intake',     component: Intake,              meta: { title: 'Welcome' } },
  { path: '/dashboard', name: 'Dashboard',  component: Dashboard,           meta: { title: 'Dashboard' } },
  { path: '/investment', name: 'Investment', component: InvestmentCalculator, meta: { title: 'Investment Calculator' } },
  { path: '/retirement', name: 'Retirement', component: RetirementCalculator, meta: { title: 'Retirement Forecast' } },
  { path: '/budget',     name: 'Budget',     component: BudgetPlanner,        meta: { title: 'Budget Planner' } },
  { path: '/data',       name: 'Data',       component: DataInput,            meta: { title: 'Data Input' } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
