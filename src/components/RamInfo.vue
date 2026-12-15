<script setup>
import { computed } from "vue";

const props = defineProps({
  serverName: {
    type: String,
    required: true,
  },
  results: {
    type: Object,
    required: true,
  },
});

const ramInfo = computed(() => props.results?.[props.serverName]?.RAMinfo);
</script>

<template>
  <div class="memory-container" v-if="ramInfo">
    <h4>RAM used (mB):</h4>
    <div class="memory-info" v-for="(value, key) in ramInfo.used" :key="key">
      {{ key }}: {{ value }}
    </div>
  </div>
  <div class="memory-container" v-if="ramInfo">
    <h4>Available:</h4>
    <div
      class="memory-info"
      v-for="(value, key) in ramInfo.available"
      :key="key"
    >
      {{ key }}: {{ value }}
    </div>
  </div>
</template>

<style scoped>
.memory-info {
  font-weight: 300;
  font-size: 1em;
  margin: 0;
  padding: 0;
}

.memory-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px 0px;
}

h4 {
  margin: 0;
}
</style>
