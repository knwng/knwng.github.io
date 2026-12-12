{%- import '_macro/gallery.swig' as gallery %}
{%- if page.galleryPhotos.length %}
  {{- gallery.grid(page.galleryPhotos, true) }}
{%- else %}
  <p class="photo-gallery-empty">No photos yet.</p>
{%- endif %}
