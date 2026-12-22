import { usePage } from "@inertiajs/react";
import { useEffect, useState } from "react";
import { resolveFilter, resolveIndex, scheduleSearch, searchMeilisearch, shouldSearch } from "../../shared/meilisearch";

/**
 * Search a Meilisearch index from WP Meilisearch.
 * Search runs whenever the query (or any option) changes
 *
 * @param {string|null} index Post type to search (or "all"). Leave empty for the current page's index
 * @param {object} [options]
 * @param {number} [options.limit=20] Maximum number of hits
 * @param {string|array} [options.filter] Meilisearch filter. Defaults to the current page's filter when no index is given
 * @param {object} [options.params] Any other Meilisearch search parameters
 * @param {number} [options.debounce=0] Milliseconds to wait after typing before searching
 * @param {boolean} [options.searchOnEmpty=false] Search with an empty query (returning every document)
 * @param {string} [options.query=""] The initial query
 */
export const useMeilisearch = (index = null, options = {}) => {
	const meilisearch = usePage().props.meilisearch ?? null;

	const [query, setQuery] = useState(options.query ?? "");
	const [response, setResponse] = useState(null);
	const [error, setError] = useState(null);
	const [isSearching, setIsSearching] = useState(false);
	const [nonce, setNonce] = useState(0);

	const uid = resolveIndex(meilisearch, index);
	const params = JSON.stringify({
		limit: options.limit ?? 20,
		...options.params,
		filter: resolveFilter(meilisearch, index, options.filter),
	});

	useEffect(() => {
		if (!shouldSearch(query, options.searchOnEmpty)) {
			setResponse(null);
			setError(null);
			setIsSearching(false);
			return;
		}
		if (!uid) return;

		return scheduleSearch({
			debounce: options.debounce ?? 0,
			run: (signal) =>
				searchMeilisearch({
					meilisearch,
					uid,
					params: { q: query, ...JSON.parse(params) },
					signal,
				}),
			onStart: () => setIsSearching(true),
			onSuccess: (res) => {
				setResponse(res);
				setError(null);
			},
			onError: setError,
			onFinish: () => setIsSearching(false),
		});
	}, [query, uid, params, meilisearch?.url, meilisearch?.searchKey, nonce]);

	const results = response?.hits ?? [];
	const total = results.length;
	const estimatedTotalHits = response?.estimatedTotalHits ?? response?.totalHits ?? 0;

	return {
		query,
		setQuery,
		results,
		response,
		error,
		isSearching,
		total,
		estimatedTotalHits,
		isTruncated: estimatedTotalHits > total,
		hasResults: total > 0,
		search: () => setNonce((n) => n + 1),
		clear: () => setQuery(""),
	};
};
