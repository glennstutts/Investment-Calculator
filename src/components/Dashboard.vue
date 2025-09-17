<template>
  <div class="app-shell">
    <aside class="sidebar">
      <nav class="nav">
        <RouterLink :to="{ name: 'Investment' }" class="nav-link">
          <span class="icon">📈</span><span class="label">Investment Calculator</span>
        </RouterLink>
        <RouterLink :to="{ name: 'Retirement' }" class="nav-link">
          <span class="icon">📆</span><span class="label">Retirement Forecast</span>
        </RouterLink>
        <RouterLink :to="{ name: 'Budget' }" class="nav-link">
          <span class="icon">💸</span><span class="label">Budget Planner</span>
        </RouterLink>
      </nav>
    </aside>

    <main class="app-content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
</script>

<style scoped>
.app-shell {
  min-height: 100vh;
}

/* Flush-left sidebar (fixed) */
.sidebar {
  position: fixed;
  top: 0;
  left: 0;             /* flush to left edge */
  height: 100vh;
  width: 240px;
  background: #141414;
  border-right: 1px solid #2a2a2a;
  padding: 16px 12px;
  box-sizing: border-box;
}

.nav { display: flex; flex-direction: column; gap: 8px; }

.nav-link {
  display: flex; align-items: center; gap: 10px;
  padding: 12px 14px;
  border-radius: 10px;
  color: #d7d7d7; text-decoration: none;
  transition: background .15s ease, color .15s ease;
}

.nav-link:hover { background:#1e1e1e; color:#fff; }
.nav-link.is-active { background:#0e5cff; color:#fff; font-weight:600; }

.icon { width: 20px; text-align: center; }
.label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Content offset to the right of the fixed sidebar */
.app-content {
  margin-left: 240px;   /* must match .sidebar width */
  padding: 24px;
  box-sizing: border-box;
  color: #eee;
}
</style>
