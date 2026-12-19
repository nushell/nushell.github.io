<template>
  <ul>
    <li
      v-for="(item, i) in items"
      :key="i"
      :class="{ foldable: item.children?.length }"
    >
      <details v-if="item.children?.length" :open="item.open">
        <summary>
          <span v-html="item.label"></span>
          <span v-if="!item.open" class="count">
            ({{ item.children.length }})</span
          >
        </summary>
        <NestedList :items="item.children" />
      </details>
      <span v-else v-html="item.label"></span>
    </li>
  </ul>
</template>

<script setup lang="ts">
defineOptions({ name: 'NestedList' });

defineProps({
  items: {
    type: Array<Item>,
    required: true,
  },
});

export interface Item {
  label: String;
  children: Item[];
  // whether the children are shown before the reader clicks
  open?: boolean;
}
</script>

<style scoped>
/* the triangle of the summary takes the place of the bullet */
.foldable {
  list-style: none;
}

summary {
  margin-left: -1.1em;
  cursor: pointer;
}

.count {
  opacity: 0.6;
}
</style>
