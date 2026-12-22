<template>
	<header>
		<VRow>
			<VCol>
				<div class="flex items-center gap-4">
					<SmartCrawlLogo class="h-12" />
					<h2 class="font-bold">SmartCrawl</h2>
				</div>
			</VCol>
			<VCol align="right">
				<ModuleExternalLink href="https://wpmudev.com/docs/wpmu-dev-plugins/smartcrawl/" />
			</VCol>
		</VRow>
	</header>
	<main>
		<VRow>
			<VCol>
				<ModuleStatus :enabled="isEnabled" />
				<div class="prose dark:prose-invert">
					<p>
						SmartCrawl is an SEO plugin from WPMU DEV. It generates titles, meta descriptions, canonical
						links, social tags for OpenGraph, Twitter and Pinterest, and schema markup for every page of
						your site, with per-post overrides from the editor.
					</p>
					<h2 class="text-xl mt-0">Module Features</h2>
					<ul>
						<li>Compiles the SEO title, links, meta tags (including social tags) and JSON schema</li>
						<li>Prevents the SEO tags from being directly written to the page</li>
						<li>Redirects the tags to <code>$page.props.seo</code></li>
						<li>Helper components for all frameworks</li>
					</ul>
					<h2 class="text-xl mt-0">Settings</h2>
					<VEmptyState :icon="mdiCogOffOutline" text="There are no settings available for this module" />
				</div>
			</VCol>
			<VCol>
				<DocumentationLink href="https://inertia-wordpress.evomark.co.uk/modules/smartcrawl">
					SmartCrawl
				</DocumentationLink>
			</VCol>
		</VRow>
	</main>
	<footer class="mt-4">
		<BackToSettingsLink />
	</footer>
</template>

<script setup>
import { computed } from "vue";
import { useSettings } from "composables/useSettings";
import ModuleStatus from "components/ModuleStatus.vue";
import ModuleExternalLink from "components/ModuleExternalLink.vue";
import BackToSettingsLink from "components/BackToSettingsLink.vue";
import { mdiCogOffOutline } from "@mdi/js";
import DocumentationLink from "components/DocumentationLink.vue";
import SmartCrawlLogo from "components/SmartCrawlLogo.vue";

const { settings } = useSettings(["modules"]);
const isEnabled = computed(() => settings.value?.modules && settings.value.modules.includes("smartcrawl"));
</script>
