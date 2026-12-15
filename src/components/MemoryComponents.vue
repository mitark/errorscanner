<script setup>
import DiskSpace from "./DiskSpaces.vue";
import RamInfo from "./RamInfo.vue";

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
</script>

<template>
  <div class="column-container">
    <DiskSpace :serverName="serverName" :results="results" />
    <RamInfo :serverName="serverName" :results="results" />
  </div>
</template>

<style scoped>
.column-container {
  display: flex;
  flex-direction: row;
  gap: 5rem;
  align-items: flex-start;
}
</style>
