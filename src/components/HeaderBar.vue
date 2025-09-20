<template>
  <header class="header-bar">
    <div class="left">
      <button class="menu-btn" @click="$emit('toggle-sidebar')" aria-label="Toggle sidebar">
        ☰
      </button>
      <h1 class="tab-title">{{ title }}</h1>
    </div>

    <div class="right">
      <!-- space for per-page actions later -->
      <slot />
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
const route = useRoute()

// Prefer meta.title, fallback to route.name
const title = computed(() => route.meta?.title || route.name || '')
</script>

<style scoped>
.header-bar {
  position: sticky;
  top: 0;
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  padding: 0 1rem;
  background: var(--color-surface, #171717);
  color: var(--color-text, #eaeaea);
  border-bottom: 1px solid var(--color-border, #2b2b2b);
}

.left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.menu-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  font-size: 1.15rem;
  background: var(--color-surface-alt, #232323);
  color: var(--color-text, #eaeaea);
  border: 1px solid var(--color-border, #2b2b2b);
  border-radius: 8px;
  cursor: pointer;
}
.menu-btn:hover { background: var(--color-hover, #2e2e2e); }

.tab-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
}
.right { display: flex; align-items: center; gap: .5rem; }
</style>
