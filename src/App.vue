<template>
  <div class="app-layout" :class="{ 'sidebar-collapsed': !sidebarOpen }">
    <!-- Sidebar -->
    <Sidebar v-show="sidebarOpen" class="sidebar-fixed" />

    <!-- Main -->
    <div class="main-content">
      <HeaderBar @toggle-sidebar="sidebarOpen = !sidebarOpen" />

      <!-- Page content collapses sidebar when clicked -->
      <main class="page-container" @click="collapseSidebar">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import Sidebar from '@/components/Sidebar.vue'
import HeaderBar from '@/components/HeaderBar.vue'

const sidebarOpen = ref(true)

// Load saved state
onMounted(() => {
  const saved = localStorage.getItem('sidebarOpen')
  if (saved !== null) sidebarOpen.value = saved === 'true'
})

// Save state
watch(sidebarOpen, (val) => {
  localStorage.setItem('sidebarOpen', String(val))
})

// Collapse only if sidebar is open
function collapseSidebar() {
  if (sidebarOpen.value) {
    sidebarOpen.value = false
  }
}
</script>

<style>
html, body, #app {
  height: 100%;
  margin: 0;
  background: var(--color-bg, #0f0f10);
  color: var(--color-text, #eaeaea);
  overflow: hidden; /* only page-container scrolls */
}

.app-layout {
  display: flex;
  height: 100vh;
  width: 100%;
  background: var(--color-bg, #0f0f10);
  color: var(--color-text, #eaeaea);
}

.sidebar-fixed {
  position: fixed;
  inset: 0 auto 0 0;
  width: var(--sidebar-width, 240px);
  z-index: 20;
}

.main-content {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  height: 100vh;
  margin-left: var(--sidebar-width, 240px);
  background: var(--color-bg, #0f0f10);
  color: var(--color-text, #eaeaea);
}

.app-layout.sidebar-collapsed .main-content {
  margin-left: 0;
}

/* Scrollable page content */
.page-container {
  flex: 1 1 auto;
  overflow: auto;
  background: var(--color-bg, #0f0f10);
  color: var(--color-text, #eaeaea);
  padding: 16px;
}
.page-container > * {
  background: inherit;
  color: inherit;
}
</style>
