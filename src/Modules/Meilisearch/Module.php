<?php

namespace EvoMark\InertiaWordpress\Modules\Meilisearch;

use EvoMark\InertiaWordpress\Inertia;
use EvoWpRestRegistration\RestApi;
use EvoMark\InertiaWordpress\Helpers\HookFilters;
use EvoMark\InertiaWordpress\Modules\BaseModule;
use EvoMark\WpMeilisearch\IndexName;

class Module extends BaseModule
{
    protected string $title = "WP Meilisearch";
    protected string $class = "EvoMark\WpMeilisearch\Meilisearch";
    protected string $slug = "meilisearch";
    protected array|string $entry = [
        'evo-meilisearch/evo-meilisearch.php',
    ];
    protected bool $isInternal = true;

    public function init()
    {
        new RestApi([
            'namespace' => 'EvoMark\InertiaWordpress\Modules\Meilisearch\RestApi',
            'version' => 1,
            'directory' => __DIR__ . '/RestApi',
            'base_url' => 'inertia-wordpress',
        ]);
    }

    /**
     * Called via action hook
     */
    public function boot(): void
    {
        Inertia::share('meilisearch', function () {
            $url = self::getUrl();
            $searchKey = get_option(WP_MEILISEARCH_OPTION_PREFIX . 'site_key');

            if (empty($url) || empty($searchKey)) {
                return null;
            }

            $indexes = self::getIndexes();

            return [
                'url' => $url,
                'searchKey' => $searchKey,
                'indexes' => (object) $indexes,
                'current' => $this->getCurrent($indexes),
            ];
        });
    }

    /**
     * The Meilisearch server's URL, built the same way as the plugin's own client
     */
    public static function getUrl(): ?string
    {
        $host = get_option(WP_MEILISEARCH_OPTION_PREFIX . 'host');

        return !empty($host) ? "https://" . $host : null;
    }

    /**
     * The index name for each indexed post type (and "all", if enabled)
     *
     * @return array<string, string>
     */
    public static function getIndexes(): array
    {
        $types = (array) (get_option(WP_MEILISEARCH_OPTION_PREFIX . 'indexable_types') ?: []);
        $indexes = [];

        foreach ($types as $type) {
            $indexes[$type] = IndexName::fromType($type);
        }

        return $indexes;
    }

    /**
     * The index (and any filter) that matches the archive being viewed, or null if there isn't one
     *
     * @param array<string, string> $indexes
     */
    private function getCurrent(array $indexes): ?array
    {
        $type = null;
        $filter = [];

        if (is_home()) {
            $type = 'post';
        } elseif (is_post_type_archive()) {
            $postType = get_query_var('post_type');
            $type = is_array($postType) ? reset($postType) : $postType;
        } elseif (is_category()) {
            $type = 'post';
            $filter[] = 'categories = ' . self::quote(get_queried_object()->name);
        } elseif (is_tax()) {
            $taxonomy = get_taxonomy(get_queried_object()->taxonomy);
            $type = $taxonomy->object_type[0] ?? null;
        } elseif (is_archive()) {
            $type = 'post';
        }

        $current = !empty($type) && isset($indexes[$type]) ? [
            'type' => $type,
            'index' => $indexes[$type],
            'filter' => $filter,
        ] : null;

        /**
         * Filter the index and filter that match the page being viewed
         *
         * @since 0.11.0
         *
         * @param array|null $current Array of 'type', 'index' and 'filter' (Meilisearch filter expressions), or null
         * @param array $indexes The index name for each indexed post type
         * @param \WP_Term|\WP_Post_Type|\WP_Post|\WP_User|null $queried The queried object
         */
        return apply_filters(HookFilters::MEILISEARCH_CURRENT, $current, $indexes, get_queried_object());
    }

    /**
     * Quote a value for use in a Meilisearch filter expression
     */
    public static function quote(string $value): string
    {
        return '"' . addcslashes($value, '"\\') . '"';
    }
}
