<template>
 <div class="link-row"><slot/></div>
</template>

<style>
/* Two or three related links under a passage. Actions and references share one
   size here, and wrap with a gap. Use LinkList when each needs a note. */
.flight-ui .link-row{display:flex;flex-wrap:wrap;align-items:center;gap:2px 18px;margin:10px 0}
.flight-ui .link-row>:is(.link-action,.site-reference){font-size:12px;line-height:20px;font-weight:500;padding-block:4px}
</style>
