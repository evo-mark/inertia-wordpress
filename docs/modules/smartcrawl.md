# SmartCrawl

:::tip
You must enable this module from the [Wordpress Settings](/inertia-wordpress/settings) menu to receive data
:::

[SmartCrawl](https://wpmudev.com/project/smartcrawl-wordpress-seo/) is an SEO plugin from WPMU DEV. It generates titles,
meta descriptions, canonical links, social tags for OpenGraph, Twitter and Pinterest, and schema markup for every page of
your site, with per-post overrides from the editor. Both the free (wordpress.org) and Pro editions are supported.

## Module Features

- Compiles the SEO title, links, meta tags (including social tags) and JSON schema
- Prevents the SEO tags from being directly written to the page
- Redirects the tags to `$page.props.seo`
- Helper components for all frameworks

The `seo` prop has the same shape as [The SEO Framework](/modules/the-seo-framework) module's, so your frontend doesn't
need to change if you switch between the two plugins:

```js
{
  title: "My Post | My Site", // The full document title, as configured in SmartCrawl
  links: [{ rel: "canonical", href: "https://example.com/my-post/" }],
  meta: [{ name: "description", content: "..." }, { property: "og:title", content: "..." }],
  schema: [{ "@type": "WebPage", ... }], // The "@graph" items of SmartCrawl's JSON-LD
}
```

:::warning
The title is complete, including any separator and site name you've set in SmartCrawl. If you use a `title` callback in
`createInertiaApp`, make sure it doesn't add the site name a second time.
:::

## Helper Component

Inertia Wordpress provides a helper component for all frameworks that renders the title, links, meta tags and schema
with Inertia's `<Head>`.

Since all of the SEO props are managed through your page props, you will likely only need to use the component in a single place. Your default layout is an excellent location for this.

::: code-group

```vue [Vue]
<template>
  <SmartCrawl />
  <header>Your Website</header>
  <slot></slot>
  <footer>Footer stuff</footer>
</template>

<script setup>
// Your default layout

import { SmartCrawl } from "@evo-mark/inertia-wordpress/vue";
</script>
```

```jsx [React]
import { SmartCrawl } from "@evo-mark/inertia-wordpress/react";

function Layout({ children }) {
  return (
    <>
      <SmartCrawl />
      <header></header>
      <main>{children}</main>
      <footer></footer>
    </>
  );
}
```

```js [Svelte]
<script>
    import { page } from "@inertiajs/svelte";
    import { SmartCrawl } from "@evo-mark/inertia-wordpress/svelte";

    let { children } = $props();
</script>

<SmartCrawl />

<header></header>
<main>
    {@render children()}
</main>
<footer>
    <div>&copy; {new Date().getFullYear()} {$page.props.wp.name}</div>
</footer>
```

:::
