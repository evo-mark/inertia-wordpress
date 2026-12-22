/**
 * Get the Meilisearch index to search.
 * With no index given, the index for the page being viewed is used (`$page.props.meilisearch.current`)
 *
 * @param {object|null} meilisearch The `meilisearch` page prop
 * @param {string|null} index A post type (or "all"), as configured in WP Meilisearch
 * @returns {string|null}
 */
export const resolveIndex = (meilisearch, index) => {
	if (!meilisearch) return null;
	if (!index) return meilisearch.current?.index ?? null;
	return meilisearch.indexes?.[index] ?? null;
};

/**
 * Get the filter to search with.
 * An explicit filter always wins; otherwise the current page's filter is used when searching its index
 */
export const resolveFilter = (meilisearch, index, filter) => {
	if (filter !== undefined && filter !== null) return filter;
	if (!index) return meilisearch?.current?.filter ?? [];
	return [];
};

/**
 * Send a search request to Meilisearch
 *
 * @param {object} options
 * @param {object} options.meilisearch The `meilisearch` page prop
 * @param {string} options.uid The index name (see resolveIndex)
 * @param {object} options.params The search parameters (q, limit, filter, etc.)
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<object>} The Meilisearch search response
 */
export const searchMeilisearch = async ({ meilisearch, uid, params, signal }) => {
	const response = await fetch(`${meilisearch.url}/indexes/${encodeURIComponent(uid)}/search`, {
		method: "POST",
		headers: {
			Accept: "application/json",
			"Content-Type": "application/json",
			Authorization: `Bearer ${meilisearch.searchKey}`,
		},
		body: JSON.stringify(params),
		signal,
	});

	const json = await response.json().catch(() => null);
	if (!response.ok) {
		const error = new Error(json?.message ?? `Meilisearch error (${response.status})`);
		error.code = json?.code ?? null;
		error.status = response.status;
		throw error;
	}

	return json;
};

/**
 * Schedule a search, after an optional debounce.
 * Returns a function that cancels the search (clearing the timer and aborting the request)
 */
export const scheduleSearch = ({ debounce = 0, run, onStart, onSuccess, onError, onFinish }) => {
	const controller = new AbortController();

	const timer = setTimeout(() => {
		onStart();
		run(controller.signal)
			.then((response) => {
				if (!controller.signal.aborted) onSuccess(response);
			})
			.catch((e) => {
				if (!controller.signal.aborted) onError(e);
			})
			.finally(() => {
				if (!controller.signal.aborted) onFinish();
			});
	}, debounce);

	return () => {
		clearTimeout(timer);
		controller.abort();
	};
};

/**
 * Should a search run for this query?
 */
export const shouldSearch = (query, searchOnEmpty) => {
	if (typeof window === "undefined") return false;
	return Boolean(query) || Boolean(searchOnEmpty);
};
