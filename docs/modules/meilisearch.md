# WP Meilisearch

:::tip
You must enable this module from the [Wordpress Settings](/inertia-wordpress/settings) menu to receive data
:::

[WP Meilisearch](https://github.com/evo-mark/evo-meilisearch__wp-plugin) syncs your posts to a
[Meilisearch](https://www.meilisearch.com/) server, giving your site fast, typo-tolerant search. Each post type you
choose to index gets its own index, with an optional combined index for searching across all of them.

## Module Features

- Shares the Meilisearch server URL and your search-only API key
- Shares the index name for each indexed post type
- Works out the index (and category filter) for the archive being viewed
- Available as `$page.props.meilisearch` for querying Meilisearch from the frontend
- Helper composables for all frameworks
- A status panel in the admin, showing the connection, the search key's permissions and each index's document count

```js
{
  url: "https://search.example.com",
  searchKey: "...", // The search-only API key from the plugin's settings
  indexes: {
    post: "example_com_post",
    page: "example_com_page",
    all: "example_com_all", // If the combined index is enabled
  },
  current: {
    type: "post",
    index: "example_com_post",
    filter: ['categories = "Design"'],
  },
}
```

If no host or search key has been set in WP Meilisearch, the whole prop is `null`.

:::warning
The search key is sent to every visitor. Only ever use a key that can do nothing but search; the module's status panel
will warn you if yours can do more.
:::

### The current index

`current` describes the archive being viewed, so a search box on an archive page can search just that archive:

| Page                    | `type`                         | `filter`                    |
| ----------------------- | ------------------------------ | --------------------------- |
| Posts page              | `post`                         | none                        |
| Post type archive       | The archive's post type        | none                        |
| Category archive        | `post`                         | `categories = "<Category>"` |
| Custom taxonomy archive | The taxonomy's first post type | none                        |
| Other archives          | `post`                         | none                        |
| Anything else           | `current` is `null`            |                             |

`current` is also `null` if the post type isn't indexed. Filtering needs the attribute to be filterable in Meilisearch;
WP Meilisearch makes `categories` filterable on the post index.

Use the `inertia_modules_meilisearch_current` [hook](/inertia-wordpress/hooks) to change it, for example to filter tag
archives too (after making `tags` filterable on your index):

```php
use EvoMark\InertiaWordpress\Helpers\HookFilters;

add_filter(HookFilters::MEILISEARCH_CURRENT, function ($current, $indexes, $queried) {
    if (is_tag() && isset($indexes['post'])) {
        return [
            'type' => 'post',
            'index' => $indexes['post'],
            'filter' => ['tags = "' . addcslashes($queried->name, '"\\') . '"'],
        ];
    }
    return $current;
}, 10, 3);
```

## Helper Composable

`useMeilisearch(index, options)` searches as the query changes, cancelling any search that is still running.

Leave `index` empty (`null`) to search the current archive, with its filter. Otherwise, pass a post type, or `"all"` for
the combined index.

| Option          | Default | Description                                                                          |
| --------------- | ------- | ------------------------------------------------------------------------------------ |
| `limit`         | `20`    | The maximum number of hits                                                           |
| `filter`        |         | A Meilisearch filter. Defaults to the current archive's filter when `index` is empty |
| `params`        | `{}`    | Any other [search parameters](https://www.meilisearch.com/docs/reference/api/search) |
| `debounce`      | `0`     | Milliseconds to wait after typing before searching                                   |
| `searchOnEmpty` | `false` | Search when the query is empty, returning every document                             |
| `query`         | `""`    | The initial query                                                                    |

It returns `query`, `results` (the hits), `response` (the full Meilisearch response), `error`, `isSearching`, `total`,
`estimatedTotalHits`, `isTruncated` (more hits than were returned), `hasResults`, `search()` (search again) and
`clear()`.

::: code-group

```vue [Vue]
<template>
	<input v-model="query" type="search" placeholder="Search..." />
	<p v-if="isSearching">Searching...</p>
	<ul>
		<li v-for="hit in results" :key="hit.id">
			<a :href="hit.pl" v-html="hit._formatted.title"></a>
		</li>
	</ul>
	<p v-if="isTruncated">Showing {{ total }} of about {{ estimatedTotalHits }}</p>
</template>

<script setup>
import { useMeilisearch } from "@evo-mark/inertia-wordpress/vue";

// Options can also be refs or getters
const { query, results, isSearching, total, estimatedTotalHits, isTruncated } = useMeilisearch(null, {
	limit: 10,
	debounce: 150,
	params: { attributesToHighlight: ["title"] },
});
</script>
```

```jsx [React]
import { useMeilisearch } from "@evo-mark/inertia-wordpress/react";

export default function Search() {
	const { query, setQuery, results, isSearching } = useMeilisearch("all", {
		limit: 10,
		debounce: 150,
	});

	return (
		<>
			<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
			{isSearching && <p>Searching...</p>}
			<ul>
				{results.map((hit) => (
					<li key={hit.id}>
						<a href={hit.pl}>{hit.title}</a>
					</li>
				))}
			</ul>
		</>
	);
}
```

```svelte [Svelte]
<script>
  import { useMeilisearch } from "@evo-mark/inertia-wordpress/svelte";

  // Options can also be getter functions
  const search = useMeilisearch("all", { limit: 10, debounce: 150 });
</script>

<input type="search" bind:value={search.query} />
{#if search.isSearching}<p>Searching...</p>{/if}
<ul>
  {#each search.results as hit (hit.id)}
    <li><a href={hit.pl}>{hit.title}</a></li>
  {/each}
</ul>
```

:::

Each hit is a document from WP Meilisearch: `id`, `slug`, `title`, `categories`, `tags`, `type`, `excerpt`, `content`,
`author`, `thumbnail`, `pl` (the permalink), `created_at` and `updated_at`.

You can also pass the props to the official [meilisearch](https://www.npmjs.com/package/meilisearch) client or to
[InstantSearch](https://github.com/meilisearch/meilisearch-js-plugins).
