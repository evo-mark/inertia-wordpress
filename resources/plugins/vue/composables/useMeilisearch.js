import { usePage } from "@inertiajs/vue3";
import { computed, onScopeDispose, ref, shallowRef, toValue, watch } from "vue";
import { resolveFilter, resolveIndex, scheduleSearch, searchMeilisearch, shouldSearch } from "../../shared/meilisearch";

/**
 * Search a Meilisearch index from WP Meilisearch.
 * Search runs whenever the query (or any reactive option) changes
 *
 * @param {string|null|import("vue").MaybeRefOrGetter<string|null>} index Post type to search (or "all"). Leave empty for the current page's index
 * @param {object} [options]
 * @param {number|import("vue").MaybeRefOrGetter<number>} [options.limit=20] Maximum number of hits
 * @param {string|array|import("vue").MaybeRefOrGetter} [options.filter] Meilisearch filter. Defaults to the current page's filter when no index is given
 * @param {object|import("vue").MaybeRefOrGetter<object>} [options.params] Any other Meilisearch search parameters
 * @param {number} [options.debounce=0] Milliseconds to wait after typing before searching
 * @param {boolean} [options.searchOnEmpty=false] Search with an empty query (returning every document)
 * @param {string} [options.query=""] The initial query
 */
export const useMeilisearch = (index = null, options = {}) => {
	const page = usePage();
	const meilisearch = computed(() => page.props.meilisearch ?? null);

	const query = ref(options.query ?? "");
	const response = shallowRef(null);
	const error = shallowRef(null);
	const isSearching = ref(false);

	const uid = computed(() => resolveIndex(meilisearch.value, toValue(index)));
	const params = computed(() => ({
		limit: toValue(options.limit) ?? 20,
		...toValue(options.params),
		filter: resolveFilter(meilisearch.value, toValue(index), toValue(options.filter)),
	}));

	const results = computed(() => response.value?.hits ?? []);
	const total = computed(() => results.value.length);
	const estimatedTotalHits = computed(() => response.value?.estimatedTotalHits ?? response.value?.totalHits ?? 0);
	const isTruncated = computed(() => estimatedTotalHits.value > total.value);
	const hasResults = computed(() => total.value > 0);

	let cancel = () => {};

	const search = () => {
		cancel();

		if (!shouldSearch(query.value, options.searchOnEmpty)) {
			response.value = null;
			error.value = null;
			isSearching.value = false;
			return;
		}
		if (!uid.value) return;

		cancel = scheduleSearch({
			debounce: options.debounce ?? 0,
			run: (signal) =>
				searchMeilisearch({
					meilisearch: meilisearch.value,
					uid: uid.value,
					params: { q: query.value, ...params.value },
					signal,
				}),
			onStart: () => (isSearching.value = true),
			onSuccess: (res) => {
				response.value = res;
				error.value = null;
			},
			onError: (e) => (error.value = e),
			onFinish: () => (isSearching.value = false),
		});
	};

	watch([query, uid, () => JSON.stringify(params.value)], search, { immediate: Boolean(options.searchOnEmpty) });
	onScopeDispose(() => cancel());

	return {
		query,
		results,
		response,
		error,
		isSearching,
		total,
		estimatedTotalHits,
		isTruncated,
		hasResults,
		search,
		clear: () => (query.value = ""),
	};
};
