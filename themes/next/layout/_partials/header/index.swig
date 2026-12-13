{{ partial('_partials/header/brand.swig', {}, {cache: theme.cache.enable}) }}

{% set editions = site_language_urls() %}
<nav class="site-editions" aria-label="{{ __('menu.language') }}">
  <a href="{{ editions.zh }}" lang="zh-CN" hreflang="zh-CN"{% if config.language === 'zh-CN' %} aria-current="page"{% endif %}>中文</a>
  <a href="{{ editions.en }}" lang="en" hreflang="en"{% if config.language === 'en' %} aria-current="page"{% endif %}>English</a>
</nav>

{{ partial('_partials/header/menu.swig', {}, {cache: theme.cache.enable}) }}

{{ partial('_partials/search/index.swig', {}, {cache: theme.cache.enable}) }}

{{- next_inject('header') }}
