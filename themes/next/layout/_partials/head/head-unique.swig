{{ open_graph() }}

{{ canonical() }}

{% if page.type === 'gallery' -%}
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
