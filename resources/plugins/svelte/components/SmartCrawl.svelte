<script>
	import { page } from "@inertiajs/svelte";

	let seo = $derived({ links: [], meta: [], schema: [], ...$page.props.seo });

	let schema = $derived.by(() => {
		if (!seo.schema.length) return "";
		return `&lt;script type="application/ld+json">${JSON.stringify({
			"@context": "https://schema.org",
			"@graph": seo.schema,
		})}&lt;/script>`.replaceAll("&lt;", "<");
	});
</script>

<svelte:head>
	{#if seo.title}
		<title>{seo.title}</title>
	{/if}
	{#each seo.links as link}
		<link {...link} />
	{/each}
	{#each seo.meta as meta}
		<meta {...meta} />
	{/each}
	{@html schema}
</svelte:head>
