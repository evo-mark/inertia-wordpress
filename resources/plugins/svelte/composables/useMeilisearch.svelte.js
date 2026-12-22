import { page } from "@inertiajs/svelte";
import { resolveFilter, resolveIndex, scheduleSearch, searchMeilisearch, shouldSearch } from "../../shared/meilisearch";

const resolve = (value) => (typeof value === "function" ? value() : value);

/**
 * Search a Meilisearch index from WP Meilisearch.
 * Search runs whenever the query (or any option given as a getter) changes.
 * Call it while a component initialises.
 *
 * @param {string|null|(() => string|null)} index Post type to search (or "all"). Leave empty for the current page's index
 * @param {object} [options] Every option except debounce, searchOnEmpty and query can be a getter function
 * @param {number} [options.limit=20] Maximum number of hits
 * @param {string|array} [options.filter] Meilisearch filter. Defaults to the current page's filter when no index is given
 * @param {object} [options.params] Any other Meilisearch search parameters
 * @param {number} [options.debounce=0] Milliseconds to wait after typing before searching
 * @param {boolean} [options.searchOnEmpty=false] Search with an empty query (returning every document)
 * @param {string} [options.query=""] The initial query
 */
export const useMeilisearch = (index = null, options = {}) => {
	let meilisearch = $state.raw(null);
	const unsubscribe = page.subscribe((p) => {
		meilisearch = p?.props?.meilisearch ?? null;
	});

	let query = $state(options.query ?? "");
	let response = $state.raw(null);
	let error = $state.raw(null);
	let isSearching = $state(false);
	let nonce = $state(0);

	$effect(() => unsubscribe);

	$effect(() => {
		const q = query;
		nonce;
		const _index = resolve(index);
		const uid = resolveIndex(meilisearch, _index);
		const params = {
			limit: resolve(options.limit) ?? 20,
			...resolve(options.params),
			filter: resolveFilter(meilisearch, _index, resolve(options.filter)),
		};

		if (!shouldSearch(q, options.searchOnEmpty)) {
			response = null;
			error = null;
			isSearching = false;
			return;
		}
		if (!uid) return;

		const _meilisearch = meilisearch;
		return scheduleSearch({
			debounce: options.debounce ?? 0,
			run: (signal) => searchMeilisearch({ meilisearch: _meilisearch, uid, params: { q, ...params }, signal }),
			onStart: () => (isSearching = true),
			onSuccess: (res) => {
				response = res;
				error = null;
			},
			onError: (e) => (error = e),
			onFinish: () => (isSearching = false),
		});
	});

	const results = $derived(response?.hits ?? []);
	const estimatedTotalHits = $derived(response?.estimatedTotalHits ?? response?.totalHits ?? 0);

	return {
		get query() {
			return query;
		},
		set query(value) {
			query = value;
		},
		get results() {
			return results;
		},
		get response() {
			return response;
		},
		get error() {
			return error;
		},
		get isSearching() {
			return isSearching;
		},
		get total() {
			return results.length;
		},
		get estimatedTotalHits() {
			return estimatedTotalHits;
		},
		get isTruncated() {
			return estimatedTotalHits > results.length;
		},
		get hasResults() {
			return results.length > 0;
		},
		search: () => nonce++,
		clear: () => (query = ""),
	};
};
