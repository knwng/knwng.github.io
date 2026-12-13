{% extends '_layout.swig' %}
{% import '_macro/sidebar.swig' as sidebar_template with context %}
{% import '_macro/gallery.swig' as gallery %}

{% block title %}{{ title }}{%- if theme.index_with_subtitle and subtitle %} - {{ subtitle }}{%- endif %}{% endblock %}

{% block class %}index posts-expand{% endblock %}

{% block content %}

  {%- if is_home_first_page() and site.galleryPreview.length %}
    <section class="gallery-preview" aria-labelledby="gallery-preview-title">
      <header class="gallery-preview-header">
        <h2 id="gallery-preview-title">{{ __('menu.gallery') }}</h2>
        <a href="{{ url_for('gallery/') }}">{{ __('gallery.view_all') }}</a>
      </header>
      {{- gallery.grid(site.galleryPreview) }}
    </section>
  {%- endif %}

  {%- for post in page.posts.toArray() %}
    {{ partial('_macro/post.swig', {post: post, is_index: true}) }}
  {%- endfor %}

  {% include '_partials/pagination.swig' %}

{% endblock %}

{% block sidebar %}
  {{ sidebar_template.render(false) }}
{% endblock %}
