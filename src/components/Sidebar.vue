<template>
  <aside class="sidebar">
    <nav class="nav">
      <RouterLink
        v-for="item in items"
        :key="item.name"
        :to="item.to"
        class="nav-link"
        :class="{ 'is-active': isActive(item.to) }"
      >
        <span class="icon">{{ item.icon }}</span>
        <span class="label">{{ item.name }}</span>
      </RouterLink>

      <!-- Divider -->
      <div class="divider"></div>

      <!-- Setup Account (opens wizard, no route change) -->
      <button class="nav-link setup" @click="plan.ui.showWizard = true">
        <span class="icon">⚙️</span>
        <span class="label">Setup Account</span>
      </button>
    </nav>
  </aside>
</template>

<script setup>
import { useRoute } from 'vue-router'
import { usePlanStore } from '@/stores/plan'

const route = useRoute()
const plan = usePlanStore()

const items = [
  { name: 'Investment Calculator', to: { name: 'Investment' }, icon: '📈' },
  { name: 'Retirement Forecast',   to: { name: 'Retirement' }, icon: '🗓️' },
  { name: 'Budget Planner',        to: { name: 'Budget' },     icon: '💼' },
  { name: 'Data Input',            to: { name: 'Data' },       icon: '🗄️' },
]

const isActive = (to) => route.name === to.name
</script>

<style scoped>
.sidebar {
  position: fixed; top: 0; left: 0; height: 100vh; width: 240px;
  background: #141414; border-right: 1px solid #2a2a2a; padding: 16px 12px; box-sizing: border-box; z-index: 20;
}
.nav { display: flex; flex-direction: column; gap: 8px; }
.nav-link {
  display: flex; align-items: center; gap: 10px; padding: 12px 14px;
  border-radius: 10px; color: #d7d7d7; text-decoration: none;
  background: transparent; border: 0; text-align: left; cursor: pointer;
}
.nav-link:hover { background: #1e1e1e; color: #fff; }
.nav-link.is-active { background: #0e5cff; color: #fff; font-weight: 600; }
.nav-link.setup { background: #222427; border: 1px solid #2e3239; }
.nav-link.setup:hover { background: #2a2e35; }
.icon { width: 20px; text-align: center; }
.label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.divider { height: 1px; background: #2a2a2a; margin: 8px 2px; }
</style>
