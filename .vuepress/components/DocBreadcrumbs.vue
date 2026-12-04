<script setup lang="ts">
/**
 * Breadcrumb trail shown above each page title.
 *
 * The first crumb is the docs section from the navbar (e.g. "The Nushell Book"),
 * followed by the sidebar groups that lead to the current page. Pages that are not
 * in the sidebar, such as individual command docs and blog posts, get the section
 * followed by the page title.
 */
import { computed } from 'vue';
import { RouteLink, useRoute, useRouteLocale } from 'vuepress/client';
import type {
  NavbarItem,
  SidebarHeaderItem,
  SidebarItem,
} from '@vuepress/theme-default/client';

import { isActiveSidebarItem } from '@theme/isActiveSidebarItem';
import { useData } from '@theme/useData';
import { useNavbarConfig } from '@theme/useNavbarConfig';
import { useSidebarItems } from '@theme/useSidebarItems';

interface Crumb {
  text: string;
  link?: string;
}

interface SectionLink {
  text: string;
  link: string;
}

const route = useRoute();
const routeLocale = useRouteLocale();
const { page } = useData();
const navbarConfig = useNavbarConfig();
const sidebarItems = useSidebarItems();

// Navbar links ending in `/` are section roots such as `/book/` or `/zh-CN/cookbook/`.
const sectionLinks = (items: readonly NavbarItem[]): SectionLink[] =>
  items.flatMap((item) =>
    'children' in item
      ? sectionLinks(item.children as NavbarItem[])
      : item.link.endsWith('/')
        ? [{ text: item.text, link: item.link }]
        : [],
  );

const sectionRoot = computed(() =>
  sectionLinks(navbarConfig.value)
    .filter(
      ({ link }) => link !== routeLocale.value && route.path.startsWith(link),
    )
    .reduce<SectionLink | undefined>(
      (longest, section) =>
        !longest || section.link.length > longest.link.length
          ? section
          : longest,
      undefined,
    ),
);

// Follows the active branch down the sidebar, skipping the in-page `#heading` entries.
const sidebarTrail = (
  items: readonly (SidebarItem | SidebarHeaderItem)[],
): Crumb[] => {
  const active = items.find(
    (item) =>
      !item.link?.startsWith('#') &&
      isActiveSidebarItem(item as SidebarItem, route),
  );
  if (!active) return [];
  const children = 'children' in active ? (active.children ?? []) : [];
  return [{ text: active.text, link: active.link }, ...sidebarTrail(children)];
};

const crumbs = computed<Crumb[]>(() => {
  const trail = sidebarTrail(sidebarItems.value);
  const all = sectionRoot.value ? [sectionRoot.value, ...trail] : [...trail];
  if (trail.length === 0 && page.value.title)
    all.push({ text: page.value.title, link: route.path });

  // Section wrappers often repeat the navbar entry ("Cookbook" > "Cookbook") or
  // point at the same README, so drop a crumb that duplicates the one before it.
  // Same-text crumbs that lead to different pages are both kept: some locales use
  // one word for a group and its first page.
  return all.filter((crumb, index) => {
    const previous = all[index - 1];
    if (!previous) return true;
    if (crumb.link && crumb.link === previous.link) return false;
    return !(crumb.text === previous.text && (!crumb.link || !previous.link));
  });
});
</script>

<template>
  <nav v-if="crumbs.length > 1" class="vp-breadcrumbs" aria-label="Breadcrumb">
    <ol>
      <li v-for="(crumb, index) in crumbs" :key="`${index}${crumb.text}`">
        <span
          v-if="index === crumbs.length - 1"
          class="vp-breadcrumb-text"
          aria-current="page"
          :title="crumb.text"
        >
          {{ crumb.text }}
        </span>
        <template v-else>
          <RouteLink
            v-if="crumb.link"
            class="vp-breadcrumb-text vp-breadcrumb-link"
            :to="crumb.link"
            :title="crumb.text"
          >
            {{ crumb.text }}
          </RouteLink>
          <span v-else class="vp-breadcrumb-text" :title="crumb.text">
            {{ crumb.text }}
          </span>
          <svg
            class="vp-breadcrumb-separator"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </template>
      </li>
    </ol>
  </nav>
</template>

<style lang="scss">
$breadcrumbs-height: 2.5rem;

// Headings reserve room above themselves (via --header-offset) so anchor jumps
// land below the fixed navbar; reserve room for the sticky trail as well.
.vp-breadcrumbs ~ [vp-content] {
  --header-offset: calc(var(--navbar-height) + #{$breadcrumbs-height});
}

// Rendered just above the page content rather than inside it, so search crawlers
// don't index the trail as part of every page.
.vp-breadcrumbs {
  // Same width and side padding as the content column below it.
  --nu-content-pad-x: 2.5rem;

  position: sticky;
  top: var(--navbar-height);
  // Above content such as code-block buttons (z-index up to 5), below the mobile
  // sidebar's backdrop (9) and the navbar (20).
  z-index: 8;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  max-width: calc(var(--content-width) + 2 * var(--nu-content-pad-x));
  height: $breadcrumbs-height;
  margin-inline: auto;
  padding-inline: var(--nu-content-pad-x);
  border-bottom: 1px solid var(--vp-c-divider);
  background-color: var(--vp-c-bg);
  color: var(--vp-c-text-mute);
  font-size: 0.875rem;
  line-height: 1.5;
  transition:
    background-color var(--vp-t-color),
    border-color var(--vp-t-color);

  @media (max-width: 959px) {
    --nu-content-pad-x: 2rem;
  }

  @media (max-width: 419px) {
    --nu-content-pad-x: 1.5rem;
  }

  // Kept to one line at every width: when space runs out, the ancestors shrink
  // (down to a few letters each) before the current page's name does.
  ol {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 0.25rem;
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex: 0 1000 auto;
    align-items: center;
    gap: 0.25rem;
    min-width: 3.5em;
    margin: 0;

    &:last-child {
      flex-shrink: 1;
      min-width: 0;
    }
  }

  .vp-breadcrumb-link {
    color: inherit;
    text-decoration: none;

    &:hover {
      color: var(--vp-c-accent);
      text-decoration: underline;
    }
  }

  [aria-current='page'] {
    color: var(--vp-c-text);
    font-weight: 500;
  }
}

.vp-breadcrumb-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vp-breadcrumb-separator {
  flex: none;
  width: 0.9rem;
  height: 0.9rem;
  fill: none;
  stroke: currentcolor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.6;

  [dir='rtl'] & {
    transform: scaleX(-1);
  }
}
</style>
