<template>
  <div class="scenario-editor">
    <h3>Scenarios</h3>
    <div v-for="(scenario, index) in scenarios" :key="scenario.id" class="scenario-row">
      <input
        v-model="scenario.label"
        :class="{ active: index === selectedIndex }"
        @click="$emit('select', index)"
      />
      <button @click="$emit('remove', index)" v-if="scenarios.length > 1">🗑</button>
    </div>
    <button class="add-scenario" @click="$emit('add')">➕ Add Scenario</button>
  </div>
</template>

<script setup>
defineProps(['scenarios', 'selectedIndex'])
defineEmits(['add', 'remove', 'select'])
</script>

<style scoped>
.scenario-editor {
  margin-bottom: 1rem;
  padding: 0.5rem;
  background-color: #111;
  border: 1px solid #333;
  border-radius: 6px;
  color: white;
}

.scenario-row {
  display: flex;
  align-items: center;
  margin-bottom: 0.4rem;
  gap: 0.5rem;
}

.scenario-row input {
  flex: 1;
  padding: 0.3rem;
  border: 1px solid #444;
  background-color: #222;
  color: white;
}

.scenario-row input.active {
  border: 2px solid #4caf50;
}

.add-scenario {
  margin-top: 0.5rem;
  background-color: #4caf50;
  border: none;
  color: white;
  padding: 0.4rem 0.6rem;
  font-size: 0.85rem;
  border-radius: 4px;
  cursor: pointer;
}

.add-scenario:hover {
  background-color: #45a049;
}
</style>
