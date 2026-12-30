<script setup lang="ts">
/**
 * The default theme layout with breadcrumbs, a notice for older releases,
 * and a "Collapse all" button at the top of the sidebar.
 */
import { provide, readonly, ref } from 'vue';
import { RouteLink, usePageData } from 'vuepress/client';
import ParentLayout from '@vuepress/theme-default/layouts/Layout.vue';

import DocBreadcrumbs from '../components/DocBreadcrumbs.vue';
import { collapseAllKey } from '../components/sidebarCollapse';

const page = usePageData<{ archivedRelease?: boolean }>();
const collapseAllCount = ref(0);
provide(collapseAllKey, readonly(collapseAllCount));
</script>

<template>
  <ParentLayout>
    <template #sidebar-top>
      <div class="vp-sidebar-tools">
        <button
          type="button"
          class="vp-sidebar-collapse-all"
          @click="collapseAllCount++"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m7 20 5-5 5 5" />
            <path d="m7 4 5 5 5-5" />
          </svg>
          Collapse all
        </button>
      </div>
    </template>
    <template #page-top>
      <DocBreadcrumbs />
    </template>
    <template #page-content-top>
      <aside v-if="page.archivedRelease" class="hint-container warning">
        <p class="hint-container-title">Older release notes</p>
        <p>
          Commands and examples on this page may have changed. See the
          <RouteLink to="/commands/">current command reference</RouteLink>.
        </p>
      </aside>
    </template>
  </ParentLayout>
</template>

<style lang="scss">
// Height of the sticky tools bar: its padding plus the button.
$sidebar-tools-height: 2.625rem;
// The tools are only offered when the sidebar has collapsible groups of pages; the
// current page's foldable heading list alone doesn't count.
$has-collapsible-groups: ':has(.vp-sidebar-items .is-group > [aria-expanded], .vp-sidebar-items .is-group[aria-expanded])';

.vp-sidebar-tools {
  display: flex;
  justify-content: flex-end;
  padding: 0.75rem 0.75rem 0;
  background-color: var(--vp-sidebar-c-bg);

  // Keep it reachable in long sidebars. Not on phones, where the sidebar's top
  // edge sits under the fixed navbar.
  @media (min-width: 720px) {
    position: sticky;
    top: 0;
    z-index: 2;
    box-sizing: border-box;
    height: $sidebar-tools-height;
    padding-bottom: 0.25rem;
  }

  .vp-sidebar:not(#{$has-collapsible-groups}) & {
    display: none;
  }
}

// Spacing that depends on the tools bar being shown.
.vp-sidebar#{$has-collapsible-groups} {
  // Links scrolled into view, such as when tabbing through the sidebar, land below
  // the sticky bar rather than under it.
  @media (min-width: 720px) {
    scroll-padding-top: $sidebar-tools-height;
  }

  .vp-sidebar-tools + .vp-sidebar-items {
    padding-top: 0.5rem;
  }
}

.vp-sidebar-collapse-all {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.55rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 6px;
  background: transparent;
  color: var(--vp-c-text-mute);
  font-family: inherit;
  font-size: 0.8rem;
  line-height: 1;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;

  &:hover {
    background-color: var(--vp-c-control-hover);
    color: var(--vp-c-text);
  }

  svg {
    width: 0.9rem;
    height: 0.9rem;
    fill: none;
    stroke: currentcolor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
}
</style>
