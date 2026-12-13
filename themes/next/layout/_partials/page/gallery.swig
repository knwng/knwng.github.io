{%- import '_macro/gallery.swig' as gallery %}
{%- if page.galleryTags.length %}
  <nav class="gallery-tags" aria-label="{{ __('gallery.tags') }}">
    {%- for tag in page.galleryTags %}
      <a href="{{ url_for(tag.path) }}"{% if tag.path === page.activeGalleryTag %} aria-current="page"{% endif %}>{{ tag.label | escape }}</a>
    {%- endfor %}
  </nav>
{%- endif %}
{%- if page.galleryPhotos.length %}
  {{- gallery.grid(page.galleryPhotos, true) }}
{%- else %}
  <p class="photo-gallery-empty">{{ __('gallery.empty') }}</p>
{%- endif %}
