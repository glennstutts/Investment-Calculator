<!-- components/SidebarLink.vue -->
<template>
  <router-link
    :to="to"
    class="flex items-center px-4 py-2 rounded-lg transition-colors duration-200 group hover:bg-zinc-800"
    :class="linkClasses"
    :aria-current="isActive ? 'page' : null"
  >
    <span v-if="icon" class="text-xl mr-3">{{ icon }}</span>
    <span class="text-sm font-medium truncate">{{ label }}</span>
  </router-link>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const props = defineProps({
  to: { type: String, required: true },
  label: { type: String, required: true },
  /** Pass an emoji or short text for the icon (e.g., "📈", "💼", "🗄️") */
  icon: { type: String, default: '' },
  /** 'prefix' (default) highlights for nested routes, 'exact' highlights only on an exact match */
  match: { type: String, default: 'prefix', validator: v => ['prefix', 'exact'].includes(v) }
})

const route = useRoute()

const isActive = computed(() => {
  if (props.match === 'exact') return route.path === props.to
  // prefix match: active for /data and anything under /data/*
  return route.path === props.to || route.path.startsWith(props.to + '/')
})

const linkClasses = computed(() => ({
  'bg-zinc-800 text-white': isActive.value,
  'text-zinc-300': !isActive.value
}))
</script>

<style scoped>
.router-link-active {
  font-weight: bold;
}
</style>
