{% macro grid(photos, showArticle) %}
  <div class="photo-gallery">
    {%- for photo in photos %}
      <figure>
        <a class="photo-gallery-image" href="{{ photo.src | escape }}">
          <img src="{{ (photo.thumbnail or photo.src) | escape }}" alt="{{ photo.alt | escape }}" loading="lazy" decoding="async">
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
