<?php

namespace EvoMark\InertiaWordpress\Modules\Meilisearch\RestApi;

use WP_REST_Request;
use EvoWpRestRegistration\BaseRestController;
use EvoMark\InertiaWordpress\Modules\Meilisearch\Module;
use EvoMark\WpMeilisearch\Meilisearch;
use EvoMark\WpMeilisearch\MeilisearchError;

defined('ABSPATH') or exit;

class StatusGet extends BaseRestController
{
    protected $path = 'modules/meilisearch/status';
    protected $methods = 'GET';

    public function authorise()
    {
        return current_user_can('manage_options');
    }

    public function handler(WP_REST_Request $request)
    {
        if (class_exists('\EvoMark\WpMeilisearch\Meilisearch') === false) {
            return wp_send_json_error("WP Meilisearch is not installed");
        }

        $url = Module::getUrl();
        $searchKey = (string) get_option(WP_MEILISEARCH_OPTION_PREFIX . 'site_key');
        $adminKey = (string) get_option(WP_MEILISEARCH_OPTION_PREFIX . 'admin_key');

        $status = [
            'url' => $url,
            'hasSearchKey' => !empty($searchKey),
            'hasAdminKey' => !empty($adminKey),
            'healthy' => false,
            'error' => null,
            'searchKey' => null,
            'indexes' => [],
        ];

        if (empty($url)) {
            return wp_send_json_success($status);
        }

        $mei = Meilisearch::getInstance();

        $health = $mei->get('/health');
        if ($health instanceof MeilisearchError) {
            $status['error'] = $health->getMessage();
            return wp_send_json_success($status);
        }
        $status['healthy'] = ($health->status ?? null) === 'available';

        $status['searchKey'] = $this->checkSearchKey($mei, $searchKey, $adminKey);

        foreach (Module::getIndexes() as $type => $index) {
            $stats = $mei->get('/indexes/' . rawurlencode($index) . '/stats');
            $status['indexes'][] = [
                'type' => $type,
                'index' => $index,
                'documents' => $stats instanceof MeilisearchError ? null : ($stats->numberOfDocuments ?? null),
                'error' => $stats instanceof MeilisearchError ? $stats->getMessage() : null,
            ];
        }

        return wp_send_json_success($status);
    }

    /**
     * The search key is sent to every visitor, so it must only be able to search
     *
     * @return array{state: string, actions: array|null}
     */
    private function checkSearchKey(Meilisearch $mei, string $searchKey, string $adminKey): array
    {
        if (empty($searchKey)) {
            return ['state' => 'missing', 'actions' => null];
        }

        if ($searchKey === $adminKey) {
            return ['state' => 'admin', 'actions' => null];
        }

        $key = $mei->get('/keys/' . rawurlencode($searchKey));
        if ($key instanceof MeilisearchError || !isset($key->actions)) {
            return ['state' => 'unknown', 'actions' => null];
        }

        $actions = (array) $key->actions;

        return [
            'state' => $actions === ['search'] ? 'ok' : 'unsafe',
            'actions' => $actions,
        ];
    }
}
