<?php

namespace EvoMark\InertiaWordpress\Modules\SmartCrawl;

use DOMDocument;
use DOMNodeList;
use EvoMark\InertiaWordpress\Inertia;
use EvoMark\InertiaWordpress\Modules\BaseModule;
use SmartCrawl\Controllers\OnPage;

class Module extends BaseModule
{
    protected string $title = "SmartCrawl";
    protected string $class = "SmartCrawl\SmartCrawl";
    protected string $slug = "smartcrawl";
    protected array|string $entry = [
        'smartcrawl-seo/wpmu-dev-seo.php',
        'smartcrawl-wordpress-seo/wpmu-dev-seo.php',
    ];
    protected bool $isInternal = true;

    public function register()
    {
        add_action('after_setup_theme', function () {
            remove_theme_support('title-tag');
        }, PHP_INT_MAX);
    }

    /**
     * Called via action hook
     */
    public function boot(): void
    {
        $onPage = OnPage::get();
        $isOnPageActive = $onPage->is_onpage_module_active();

        // SmartCrawl's social (OpenGraph, Twitter, Pinterest) and schema printers
        // output during this call too, and only print once per request
        ob_start();
        if ($isOnPageActive) {
            $onPage->smartcrawl_head();
        } else {
            $onPage->smartcrawl_head_extras();
        }
        $tags = ob_get_clean();

        // The tags are rendered by the frontend, so stop SmartCrawl writing them to the page
        remove_action('wp_head', [$onPage, 'smartcrawl_head'], 10);
        remove_action('wp_head', [$onPage, 'smartcrawl_head_extras'], 10);

        $dom = new DOMDocument();
        libxml_use_internal_errors(true);
        $dom->loadHTML('<?xml encoding="UTF-8">' . $tags);
        libxml_clear_errors();

        $title = $isOnPageActive ? $onPage->smartcrawl_title('') : '';

        $seo = [
            'title' => html_entity_decode($title ?: wp_get_document_title(), ENT_QUOTES | ENT_HTML5, 'UTF-8'),
            'links' => $this->parseAttributes($dom->getElementsByTagName('link')),
            'meta' => $this->parseAttributes($dom->getElementsByTagName('meta')),
            'schema' => $this->parseSchema($dom->getElementsByTagName('script')),
        ];

        Inertia::share('seo', $seo);
    }

    private function parseAttributes(DOMNodeList $elements): array
    {
        $results = [];

        foreach ($elements as $element) {
            $attributes = [];
            foreach ($element->attributes as $attr) {
                $attributes[$attr->nodeName] = $attr->nodeValue;
            }
            $results[] = $attributes;
        }
        return $results;
    }

    private function parseSchema(DOMNodeList $elements): array
    {
        $results = [];
        /** @var \DOMElement $script */
        foreach ($elements as $script) {
            if ($script->getAttribute('type') !== 'application/ld+json') {
                continue;
            }

            $json = json_decode($script->nodeValue, true);
            if (json_last_error() === JSON_ERROR_NONE && isset($json['@graph']) && is_array($json['@graph'])) {
                $results = array_merge($results, $json['@graph']);
            }
        }
        return $results;
    }
}
