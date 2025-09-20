<template>
  <div class="intake-page">
    <!-- Hero Section -->
    <section class="hero">
      <div class="hero-text">
        <h1>Plan Your Financial Future with Confidence</h1>
        <p class="tagline">
          Smarter planning. Clearer forecasts. A lifetime view of your wealth in one place.
        </p>
        <button class="cta" @click="showSignup = true">Get Started Free</button>
      </div>
      <!-- Hero image placeholder -->
      <div class="hero-image placeholder"></div>
    </section>

    <!-- Features Section 1 -->
    <section class="feature">
      <div class="feature-text">
        <h2>Plan with Nuance</h2>
        <ul>
          <li>✅ Define milestones that matter to you</li>
          <li>✅ Forecast your financial independence</li>
          <li>✅ Track debt payoff, first home, or big life goals</li>
        </ul>
      </div>
      <div class="feature-image placeholder"></div>
    </section>

    <!-- Features Section 2 -->
    <section class="feature alt">
      <div class="feature-image placeholder"></div>
      <div class="feature-text">
        <h2>Visualize Your Whole Life</h2>
        <ul>
          <li>✅ Drill into each simulated year</li>
          <li>✅ Analyze taxes, cash-flow, and drawdowns</li>
          <li>✅ Compare multiple scenarios side by side</li>
        </ul>
      </div>
    </section>

    <!-- Footer -->
    <footer class="footer">
      <p>© 2025 YourApp. Plan smarter, retire earlier, live better.</p>
    </footer>

    <!-- Signup Modal -->
    <div v-if="showSignup" class="modal-backdrop" @click.self="showSignup = false">
      <div class="modal">
        <h2>Create Your Free Account</h2>
        <p>Choose how you’d like to get started:</p>
        <div class="modal-actions">
          <button class="primary" @click="startWithData">Start with My Data</button>
          <button class="ghost" @click="useTemplate">Explore with a Template</button>
        </div>
        <button class="close-btn" @click="showSignup = false">✖</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useFinanceStore } from '@/stores/finance'
import { usePlanStore } from '@/stores/plan'

const router = useRouter()
const finance = useFinanceStore()
const plan = usePlanStore()

const showSignup = ref(false)

function startWithData() {
  showSignup.value = false
  plan.ui.showWizard = true
}

function useTemplate() {
  finance.assets = [
    { label: 'House', value: 500000, category: 'Real Estate' },
    { label: '401k', value: 120000, category: 'Stocks' },
    { label: 'Savings', value: 25000, category: 'Savings' },
  ]

  finance.liabilities = [
    { label: 'Mortgage', value: 300000, category: 'Mortgage' },
    { label: 'Car Loan', value: 15000, category: 'Car Loan' },
  ]

  showSignup.value = false
  router.push({ name: 'Dashboard' })
}
</script>

<style scoped>
.intake-page {
  font-family: system-ui, sans-serif;
  background: var(--color-bg);
  color: var(--color-text);
}

/* Hero */
.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 1200px;
  margin: 0 auto;
  padding: 5rem 2rem;
  gap: 2rem;
}
.hero-text {
  flex: 1;
}
.hero-text h1 {
  font-size: 3rem;
  font-weight: 700;
  margin-bottom: 1rem;
  color: var(--color-text);
}
.tagline {
  font-size: 1.25rem;
  margin-bottom: 2rem;
  color: var(--color-text-muted, #aaa);
}
.cta {
  background: var(--color-surface-alt, #3505e4); /* light gray from theme, fallback if not set */
  color: var(--color-text, #ffffff);
  padding: 1rem 2rem;
  border: none;
  border-radius: 8px;
  font-size: 1.2rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(14, 92, 255, 0.6); /* strong blue glow */
  transition: transform 0.2s ease, filter 0.2s ease;
}
.cta:hover {
  transform: translateY(-2px);
  filter: brightness(1.1);
}
.hero-image.placeholder {
  flex: 1;
  height: 300px;
  background: var(--color-surface-alt);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.3);
}

/* Features */
.feature {
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 1200px;
  margin: 0 auto;
  padding: 4rem 2rem;
  gap: 2rem;
}
.feature.alt {
  flex-direction: row-reverse;
}
.feature-text {
  flex: 1;
}
.feature-text h2 {
  font-size: 2rem;
  margin-bottom: 1rem;
  color: var(--color-text);
}
.feature-text ul {
  list-style: none;
  padding: 0;
}
.feature-text li {
  margin-bottom: 0.75rem;
  font-size: 1.1rem;
  color: var(--color-text);
}
.feature-image.placeholder {
  flex: 1;
  height: 220px;
  background: var(--color-surface-alt);
  border-radius: 12px;
  box-shadow: 0 6px 16px rgba(0,0,0,0.25);
}

/* Footer */
.footer {
  text-align: center;
  padding: 2rem;
  color: var(--color-text-muted, #999);
  font-size: 0.9rem;
  background: var(--color-surface);
  border-top: 1px solid var(--color-border);
}

/* Modal */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}
.modal {
  background: var(--color-surface, #181a1f); /* same as dashboard cards */
  padding: 2rem;
  border-radius: 12px;
  max-width: 400px;
  width: 100%;
  position: relative;
  text-align: center;
  color: var(--color-text, #eaeaea);
  box-shadow: 0 6px 20px rgba(0,0,0,0.5);
}



.modal h2 {
  margin-bottom: 1rem;
  color: var(--color-text, #fffcfc);
}

.modal-actions {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1.5rem;
}
button.primary {
  background: var(--color-accent, #0e5cff); /* your global blue */
  color: #fff;
  padding: 0.8rem 1.2rem;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  box-shadow: 0 6px 16px rgba(14, 90, 255, 0); /* blue glow */
  transition: transform 0.2s ease, filter 0.2s ease;
}
button.primary:hover {
  transform: translateY(-2px);
  filter: brightness(1.1);
}

button.ghost {
  background: #0fb478; /* light green */
  color: #fff;
  padding: 0.8rem 1.2rem;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  box-shadow: 0 6px 16px rgba(13, 216, 142, 0); /* green glow */
  transition: transform 0.2s ease, filter 0.2s ease;
}
button.ghost:hover {
  transform: translateY(-2px);
  filter: brightness(1.1);
}

.close-btn {
  position: absolute;
  top: 12px;
  right: 12px;
  background: transparent;
  border: none;
  color: var(--color-text-muted, #999);
  font-size: 1.2rem;
  cursor: pointer;
}
.close-btn:hover {
  color: var(--color-text);
}
</style>
