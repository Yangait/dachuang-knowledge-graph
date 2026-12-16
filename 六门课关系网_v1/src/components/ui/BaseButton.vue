<script setup lang="ts">
/**
 * One button primitive for the whole app: plain (text/icon), outline, chip, solid.
 * Visual states are driven by design tokens so every control shares the same
 * hover / active / focus / disabled behaviour.
 */
withDefaults(defineProps<{
  variant?: 'plain' | 'outline' | 'chip' | 'solid'
  size?: 'sm' | 'md' | 'icon'
  pressed?: boolean
  active?: boolean
  disabled?: boolean
  ariaLabel?: string
}>(), { variant: 'plain', size: 'md' })
</script>

<template>
  <button
    type="button"
    class="ui-btn"
    :class="[`ui-btn--${variant}`, `ui-btn--${size}`, { 'is-active': active }]"
    :aria-pressed="pressed"
    :aria-label="ariaLabel"
    :disabled="disabled"
  ><slot /></button>
</template>

<style scoped>
.ui-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  border:0;background:transparent;color:inherit;border-radius:var(--r-md);
  font-size:var(--fs-sm);line-height:1;white-space:nowrap;
  transition:background-color var(--dur-fast) var(--ease),border-color var(--dur-fast) var(--ease),color var(--dur-fast) var(--ease);
}
.ui-btn:disabled{opacity:.45}
.ui-btn:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.ui-btn--sm{height:30px;padding:0 10px;font-size:var(--fs-xs)}
.ui-btn--md{height:34px;padding:0 12px}
.ui-btn--icon{width:34px;height:34px;padding:0}
.ui-btn--plain{color:var(--muted)}
.ui-btn--plain:hover:not(:disabled){background:var(--hover);color:var(--text)}
.ui-btn--outline{border:1px solid var(--border);background:var(--surface);color:var(--text)}
.ui-btn--outline:hover:not(:disabled){background:var(--hover)}
.ui-btn--chip{border:1px solid var(--line);background:var(--surface);color:var(--muted);border-radius:var(--r-sm);font-size:var(--fs-xs)}
.ui-btn--chip:hover:not(:disabled){border-color:var(--accent)}
.ui-btn--chip[aria-pressed="true"]{color:var(--accent);border-color:var(--accent);background:var(--accent-bg)}
.ui-btn--solid{background:var(--accent);color:var(--accent-contrast)}
.ui-btn--solid:hover:not(:disabled){filter:brightness(1.06)}
.ui-btn.is-active{color:var(--accent);border-color:var(--accent)}
@media(max-width:760px){
  .ui-btn--icon{width:32px;height:32px}
}
</style>
