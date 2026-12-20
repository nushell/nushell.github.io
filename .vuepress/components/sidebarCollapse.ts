import type { InjectionKey, Ref } from 'vue';

/**
 * Counter provided by the site layout and bumped by the sidebar's "Collapse all"
 * button. Each sidebar group watches it and closes when it changes.
 */
export const collapseAllKey: InjectionKey<Readonly<Ref<number>>> =
  Symbol('collapseAll');
