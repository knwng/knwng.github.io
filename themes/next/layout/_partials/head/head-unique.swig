{{ open_graph() }}

{{ canonical() }}
{%- set editions = site_language_urls(true) %}
<link rel="alternate" hreflang="zh-CN" href="{{ editions.zh }}">
<link rel="alternate" hreflang="en" href="{{ editions.en }}">
<link rel="alternate" hreflang="x-default" href="{{ editions.zh }}">

{% if page.type === 'gallery' or (is_home_first_page() and site.galleryPreview.length) -%}
<link rel="stylesheet" href="{{ url_for('gallery/gallery.css') }}">

{% endif -%}
{# Exports some front-matter variables to Front-End #}
<script id="page-configurations">
  // https://hexo.io/docs/variables.html
  CONFIG.page = {
    sidebar: {{ page.sidebar | json }},
    isHome : {{ is_home() }},
    isPost : {{ is_post() }},
    lang   : '{{ page.lang }}'
  };
</script>
