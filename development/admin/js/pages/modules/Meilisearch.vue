<template>
	<header>
		<VRow>
			<VCol>
				<div class="flex items-center gap-4">
					<img
						src="https://raw.githubusercontent.com/meilisearch/meilisearch/main/assets/logo.svg"
						alt=""
						class="h-12"
					/>
					<h2 class="font-bold">WP Meilisearch</h2>
				</div>
			</VCol>
			<VCol align="right">
				<ModuleExternalLink href="https://github.com/evo-mark/evo-meilisearch__wp-plugin" />
			</VCol>
		</VRow>
	</header>
	<main>
		<VRow>
			<VCol>
				<ModuleStatus :enabled="isEnabled" />
				<div class="prose dark:prose-invert">
					<p>
						WP Meilisearch syncs your posts to a Meilisearch server, giving your site fast, typo-tolerant
						search. Each post type you choose to index gets its own index, with an optional combined index
						for searching across all of them.
					</p>
					<h2 class="text-xl mt-0">Module Features</h2>
					<ul>
						<li>Shares the Meilisearch server URL and your search-only API key</li>
						<li>Shares the index name for each indexed post type</li>
						<li>Works out the index (and category filter) for the archive being viewed</li>
						<li>
							Available as <code>$page.props.meilisearch</code> for querying Meilisearch from the frontend
						</li>
						<li>Helper composables for all frameworks</li>
					</ul>
					<h2 class="text-xl mt-0">Settings</h2>
					<p>
						Your Meilisearch server, keys and indexed post types are managed on the
						<a href="options-general.php?page=evo-meilisearch">WP Meilisearch settings page</a>.
					</p>
				</div>
			</VCol>
			<VCol>
				<DocumentationLink href="https://inertia-wordpress.evomark.co.uk/modules/meilisearch">
					WP Meilisearch
				</DocumentationLink>
				<div class="flex items-center justify-between mt-4 mb-2">
					<h2 class="text-xl font-bold">Status</h2>
					<VBtn
						variant="text"
						size="small"
						:loading="isLoading"
						:icon="mdiRefresh"
						title="Refresh"
						@click="loadStatus"
					/>
				</div>
				<VAlert v-if="loadError" type="error" variant="tonal" class="mb-4">{{ loadError }}</VAlert>
				<template v-else-if="status">
					<VAlert
						v-for="(alert, i) in alerts"
						:key="i"
						:type="alert.type"
						variant="tonal"
						density="compact"
						class="mb-2 max-w-prose"
					>
						{{ alert.text }}
					</VAlert>
					<VTable v-if="status.indexes.length" class="not-prose mt-4" density="comfortable">
						<thead>
							<tr class="bg-teal-500 text-white">
								<th>Post Type</th>
								<th>Index</th>
								<th class="text-right">Documents</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="index in status.indexes" :key="index.index">
								<td>{{ index.type }}</td>
								<td>
									<code>{{ index.index }}</code>
								</td>
								<td class="text-right">
									<span v-if="index.error" class="text-error">{{ index.error }}</span>
									<span v-else>{{ index.documents }}</span>
								</td>
							</tr>
						</tbody>
					</VTable>
				</template>
				<VSkeletonLoader v-else type="list-item-two-line, table-heading, table-tbody" />
			</VCol>
		</VRow>
	</main>
	<footer class="mt-4">
		<BackToSettingsLink />
	</footer>
</template>

<script setup>
import { computed, ref } from "vue";
import { useSettings } from "composables/useSettings";
import { useApi } from "composables/useApi";
import ModuleStatus from "components/ModuleStatus.vue";
import ModuleExternalLink from "components/ModuleExternalLink.vue";
import BackToSettingsLink from "components/BackToSettingsLink.vue";
import DocumentationLink from "components/DocumentationLink.vue";
import { mdiRefresh } from "@mdi/js";

const { settings } = useSettings(["modules"]);
const isEnabled = computed(() => settings.value?.modules && settings.value.modules.includes("meilisearch"));

const api = useApi();
const status = ref(null);
const isLoading = ref(false);
const loadError = ref(null);

const loadStatus = () => {
	isLoading.value = true;
	loadError.value = null;
	api.get("modules/meilisearch/status")
		.then((res) => {
			if (res.success === true) status.value = res.data;
			else loadError.value = res.data ?? "Unable to load the Meilisearch status";
		})
		.catch(() => (loadError.value = "Unable to load the Meilisearch status"))
		.finally(() => (isLoading.value = false));
};
loadStatus();

const alerts = computed(() => {
	const s = status.value;
	if (!s) return [];
	if (!s.url) return [{ type: "warning", text: "No Meilisearch host has been set" }];
	if (s.error) return [{ type: "error", text: s.error }];

	const list = [
		s.healthy
			? { type: "success", text: `Connected to ${s.url}` }
			: { type: "error", text: `${s.url} is not available` },
	];

	switch (s.searchKey?.state) {
		case "ok":
			list.push({ type: "success", text: "The search key can only search" });
			break;
		case "missing":
			list.push({
				type: "warning",
				text: "No search key has been set, so nothing is shared with your frontend",
			});
			break;
		case "admin":
			list.push({
				type: "error",
				text: "The search key is the same as the admin key. It is sent to every visitor, so anyone could change your indexes. Create a search-only key in Meilisearch.",
			});
			break;
		case "unsafe":
			list.push({
				type: "error",
				text: `The search key can do more than search (${s.searchKey.actions.join(", ")}). It is sent to every visitor, so replace it with a search-only key.`,
			});
			break;
		default:
			list.push({ type: "info", text: "Unable to check the search key's permissions with your admin key" });
	}

	return list;
});
</script>
