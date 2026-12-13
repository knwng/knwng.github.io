{% macro grid(photos, showArticle) %}
  <div class="photo-gallery">
    {%- for photo in photos %}
      <figure>
        <a class="photo-gallery-image" href="{{ (photo.original or photo.src) | escape }}">
          <img src="{{ (photo.thumbnail or photo.src) | escape }}" alt="{{ photo.alt | escape }}" loading="lazy" decoding="async">
          {%- if photo.pinned %}
            <span class="photo-gallery-pin" role="img" aria-label="Pinned" title="Pinned"><i class="fa fa-thumb-tack" aria-hidden="true"></i></span>
          {%- endif %}
        </a>
        {%- if showArticle and photo.article %}
          <figcaption>
            <a href="{{ photo.article.url | escape }}">{{ photo.article.title | escape }}</a>
          </figcaption>
        {%- endif %}
      </figure>
    {%- endfor %}
  </div>
{%- endmacro %}
