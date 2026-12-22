<template>
	<Head :title="seo.title">
		<link v-for="link in seo.links" :key="link.href" v-bind="link" />
		<meta v-for="meta in seo.meta" :key="meta.name ?? meta.property" v-bind="meta" />
		<component is="script" v-if="seo.schema.length" type="application/ld+json">
			{{ schema }}
		</component>
	</Head>
</template>

<script setup>
import { computed } from "vue";
import { Head, usePage } from "@inertiajs/vue3";

const seo = computed(() => ({ links: [], meta: [], schema: [], ...usePage().props.seo }));
const schema = computed(() => {
	return JSON.stringify({
		"@context": "https://schema.org",
		"@graph": seo.value.schema,
	});
});
</script>
