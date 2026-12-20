<script setup lang="ts">
/**
 * Replaces the default theme's sidebar item (wired up via `alias` in config.js).
 *
 * Differences from the stock component:
 * - collapsible groups get a chevron toggle on the right that flips when open,
 *   separate from the group's own link, so a linked heading can still navigate
 * - every nesting level draws a guide line; the lines leading to the current page
 *   are accent-colored, and the current page's own headings use a dashed line so
 *   sections within a page don't read as sub-pages
 * - the current page is a filled pill and the groups above it are accent-tinted
 * - a group the reader opens stays open across navigation; the group holding the
 *   current page opens automatically and closes again once the reader moves on
 */
import { computed, inject, ref, useId, watch } from 'vue';
import { useRoute } from 'vuepress/client';
import type {
  SidebarHeaderItem,
  SidebarItem,
} from '@vuepress/theme-default/client';

import { isActiveSidebarItem } from '@theme/isActiveSidebarItem';
import VPAutoLink from '@theme/VPAutoLink.vue';
import VPDropdownTransition from '@theme/VPDropdownTransition.vue';

import { collapseAllKey } from './sidebarCollapse';

const { item, depth = 0 } = defineProps<{
  item: SidebarItem | SidebarHeaderItem;
  depth?: number;
}>();

const route = useRoute();
const childrenId = useId();

// The theme nests the current page's own headings under its link as `#slug` anchors.
const isHeadingLink = (link?: string): boolean =>
  link?.startsWith('#') ?? false;

const children = computed(() =>
  'children' in item ? (item.children ?? []) : [],
);
const isPageHeading = computed(() => isHeadingLink(item.link));
const isGroup = computed(() =>
  children.value.some((child) => !isHeadingLink(child.link)),
);
const isActive = computed(() =>
  isActiveSidebarItem(item as SidebarItem, route),
);
const isCurrentPage = computed(
  () =>
    !!item.link &&
    !isPageHeading.value &&
    isActiveSidebarItem({ text: item.text, link: item.link }, route),
);
// Config-collapsible groups, plus the current page so its heading list can be folded.
const collapsible = computed(
  () =>
    children.value.length > 0 &&
    (('collapsible' in item && !!item.collapsible) ||
      (isCurrentPage.value && !isGroup.value)),
);
const isAncestor = computed(
  () => isActive.value && !isCurrentPage.value && !isPageHeading.value,
);

// Only read when deciding whether to close the group on navigation, so it needn't
// be reactive.
let openedByReader = false;
const userOpen = ref(isActive.value);
const isOpen = computed(() => !collapsible.value || userOpen.value);
watch(
  () => route.path,
  () => {
    userOpen.value = isActive.value || openedByReader;
  },
);
const collapseAllCount = inject(collapseAllKey, null);
if (collapseAllCount)
  watch(collapseAllCount, () => {
    userOpen.value = false;
    openedByReader = false;
  });

const toggle = (): void => {
  userOpen.value = !userOpen.value;
  openedByReader = userOpen.value;
};

const rowClass = computed(() => ({
  'vp-sidebar-row': true,
  'is-group': isGroup.value,
  'is-top': depth === 0,
  'is-open': isOpen.value,
  'is-current': isCurrentPage.value,
  'is-ancestor': isAncestor.value,
}));
const itemClass = computed(() => ({
  'vp-sidebar-item': true,
  'vp-sidebar-heading': depth === 0,
  'vp-sidebar-group': isGroup.value,
  'vp-sidebar-page-heading': isPageHeading.value,
  active: isActive.value,
}));
const childrenClass = computed(() => ({
  'vp-sidebar-children': true,
  'is-on-path': isGroup.value && isActive.value,
  'is-page-headings': !isGroup.value,
}));
</script>

<template>
  <li>
    <div v-if="item.link" :class="rowClass">
      <VPAutoLink :class="itemClass" :config="item" />
      <button
        v-if="collapsible"
        type="button"
        class="vp-sidebar-toggle"
        :aria-expanded="isOpen"
        :aria-controls="childrenId"
        :aria-label="`Toggle ${item.text}`"
        @click="toggle"
      >
        <svg class="vp-sidebar-chevron" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
    <button
      v-else-if="collapsible"
      type="button"
      :class="[rowClass, itemClass]"
      :aria-expanded="isOpen"
      :aria-controls="childrenId"
      @click="toggle"
    >
      <span>{{ item.text }}</span>
      <svg class="vp-sidebar-chevron" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    <p v-else :class="[itemClass, 'vp-sidebar-label']">{{ item.text }}</p>

    <VPDropdownTransition v-if="children.length">
      <ul v-show="isOpen" :id="childrenId" :class="childrenClass">
        <VPSidebarItem
          v-for="child in children"
          :key="`${depth}${child.text}${child.link}`"
          :item="child"
          :depth="depth + 1"
        />
      </ul>
    </VPDropdownTransition>
  </li>
</template>

<style lang="scss">
.vp-sidebar {
  // White text on this green is 5.1:1, so the current-page pill passes WCAG AA.
  --nu-sidebar-current-bg: #237c53;
  --nu-sidebar-guide: var(--vp-c-border);
  --nu-sidebar-guide-gap: 0.35rem;
}

.vp-sidebar .vp-sidebar-items {
  padding-inline: 0.75rem;
}

.vp-sidebar-items li {
  margin-block: 2px;
}

// Each nested list draws one guide line, placed under the first letter of its
// parent's label, so the number of lines to the left of a row is its depth.
.vp-sidebar-items .vp-sidebar-children {
  margin-inline-start: 0.85rem;
  padding-inline-start: var(--nu-sidebar-guide-gap);
  border-inline-start: 1px solid var(--nu-sidebar-guide);
  overflow: hidden;
  transition:
    height 0.1s ease-out,
    border-color 0.15s ease;

  &.is-on-path {
    // The thicker line eats 1px of the gap so rows don't shift when the path moves.
    padding-inline-start: calc(var(--nu-sidebar-guide-gap) - 1px);
    border-inline-start-width: 2px;
    border-inline-start-color: var(--vp-c-accent);
  }

  &.is-page-headings {
    border-inline-start-style: dashed;
  }
}

.vp-sidebar-items > li > .vp-sidebar-children {
  margin-bottom: 0.5rem;
}

.vp-sidebar-item {
  box-sizing: border-box;
  margin: 0;
  padding-block: 0.4rem;
  padding-inline: 0.6rem;
  font-size: 0.95em;
  font-weight: 400;
  line-height: 1.4;

  &.vp-sidebar-group {
    font-weight: 500;
  }

  &.vp-sidebar-heading {
    font-size: 1em;
    font-weight: 600;
  }

  &.auto-link {
    display: block;
    text-decoration: none;
    cursor: pointer;
  }

  &:focus-visible {
    outline-width: 2px;
    outline-offset: -2px;
  }
}

// A row is either a <div> holding a link (plus a toggle for collapsible groups)
// or, for a collapsible group without a page of its own, a single <button>.
// Later rules win at equal specificity, so state colors are ordered by priority.
.vp-sidebar-row {
  display: flex;
  align-items: center;
  border-radius: 6px;
  color: var(--vp-c-text-mute);
  transition:
    background-color 0.15s ease,
    color 0.15s ease;

  &.is-group,
  &.is-top {
    color: var(--vp-c-text);
  }

  &:hover {
    background-color: var(--vp-c-control-hover);
    color: var(--vp-c-text);
  }

  &.is-ancestor {
    color: var(--vp-c-accent);
  }

  &.is-current {
    background-color: var(--nu-sidebar-current-bg);
    color: #fff;
  }

  &.is-open .vp-sidebar-chevron {
    transform: rotate(-180deg);
  }

  > .vp-sidebar-item {
    flex: 1;
    min-width: 0;
    color: inherit;
  }
}

button.vp-sidebar-row {
  justify-content: space-between;
  width: 100%;
  border: 0;
  background-color: transparent;
  font-family: inherit;
  text-align: start;
  cursor: pointer;
}

.vp-sidebar-label {
  color: var(--vp-c-text);
}

.vp-sidebar-toggle {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  margin-inline-end: 0.2rem;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  cursor: pointer;

  &:hover {
    background-color: var(--vp-c-control-hover);
  }

  &:focus-visible {
    outline-width: 2px;
    outline-offset: -2px;
  }
}

.vp-sidebar-chevron {
  flex: none;
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentcolor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.2s ease;
}

.vp-sidebar-row > .vp-sidebar-page-heading {
  font-size: 0.88em;

  &.active {
    color: var(--vp-c-accent);
    font-weight: 500;
  }
}
</style>
