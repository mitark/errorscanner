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

const disks = computed(() => props.results?.[props.serverName]?.diskSpace);
</script>

<template>
  <div class="full-container">
    <h4>Disk spaces used</h4>
    <div class="spaces-container">
      <div class="disk-space" v-for="disk in disks">
        {{ disk }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.disk-space {
  font-weight: 300;
  font-size: 1em;
  margin: 0;
  padding: 0;
}

.spaces-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 1rem;
}

h4 {
  margin: 0;
}

.full-container {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px 0px;
}
</style>
