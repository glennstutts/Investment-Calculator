<template>
  <div id="app" class="app-shell">
    <!-- Left sidebar -->
    <Sidebar />

    <!-- Routed pages -->
    <main class="main">
      <div class="page-wrap">
        <router-view />
      </div>
    </main>

    <!-- Wizard mounted globally; opened via Sidebar button -->
    <CreatePlanWizard
      v-model="plan.ui.showWizard"
      @submit="onWizardSubmit"
    />
  </div>
</template>

<script setup>
import Sidebar from '@/components/Sidebar.vue'
import CreatePlanWizard from '@/components/CreatePlanWizard.vue'
import { usePlanStore } from '@/stores/plan'
import { useRouter } from 'vue-router'

const plan = usePlanStore()
const router = useRouter()

function onWizardSubmit(payload) {
  // Save everything coming from the wizard
  if (typeof plan.setAll === 'function') {
    plan.setAll(payload)
  }

  // Close modal
  plan.ui.showWizard = false

  // Navigate to Data tab so the user sees the result immediately
  // Try by route name first; fall back to path.
  router.push({ name: 'Data' }).catch(() => {
    router.push('/data').catch(() => {})
  })
}
</script>

<style>
/* Global app chrome */
html, body, #app {
  height: 100%;
  margin: 0;
  padding: 0;
  background: #0b0b0b;  /* dark theme background */
  color: #e5e5e5;
  font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", sans-serif;
}

:root {
  --sidebar-width: 240px;
}

.app-shell {
  display: flex;
  min-height: 100vh;
}

.main {
  flex: 1;
  margin-left: var(--sidebar-width);
  background: #0b0b0b;
  min-height: 100vh;
}

.page-wrap {
  padding: 24px;
  box-sizing: border-box;
}
</style>
