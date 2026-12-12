{%- if page.galleryPhotos.length %}
  <div class="photo-gallery">
    {%- for photo in page.galleryPhotos %}
      <figure>
        <a class="photo-gallery-image" href="{{ photo.src | escape }}">
          <img src="{{ (photo.thumbnail or photo.src) | escape }}" alt="{{ photo.alt | escape }}" loading="lazy" decoding="async">
        </a>
        {%- if photo.article %}
          <figcaption>
            <a href="{{ photo.article.url | escape }}">{{ photo.article.title | escape }}</a>
          </figcaption>
        {%- endif %}
      </figure>
    {%- endfor %}
  </div>
{%- else %}
  <p class="photo-gallery-empty">No photos yet.</p>
{%- endif %}
