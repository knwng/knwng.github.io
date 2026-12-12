# knwng.github.io

## Gallery

- Put standalone photos in `source/gallery/photos/`. Subfolders are supported. Use JPEG, PNG, WebP, AVIF, or GIF.
- For faster browsing, put smaller copies under `source/gallery/thumbnails/` with the same filenames and subfolder paths as their photos. The grid uses these copies and links to the larger images.
- The home page previews up to four gallery photos that have matching thumbnails.
- Define photo tags in `source/_data/gallery.yml`. Each tag has a URL slug, a display label, and `paths` relative to `source/gallery/photos/`. Use a trailing slash to tag a whole folder, a filename to tag one photo, or an exact published image URL to tag a blog image.
- Keep camera originals in `data_to_be_uploaded/` for local use and put web exports under `source/gallery/` for publishing.
- Images shown in published blog posts are added during the build. Use Markdown image syntax, Hexo's `asset_img` tag, an HTML `<img src="…">` tag, or NexT's `photos` front matter. Add descriptive alt text when inserting an image.
- Set `gallery: false` in a post's front matter to omit its images. For a single HTML image, set `data-gallery="false"` on the `<img>` tag.

To pin photos, add their paths relative to `source/gallery/photos/` to the `pinned` list in `source/_data/gallery.yml`. Use the exact published image URL for a blog photo. The order of the list is the order shown in the gallery and its tag pages. Pinned photos with thumbnails also appear first in the home page preview.

```yaml
pinned:
  - underwater-macro/PC060030.webp
  - underwater-macro/PB210038.webp
```

Run `TZ=Asia/Shanghai npm run build` to regenerate `docs/` with the same post URLs as the published site. Commit the source photos or post changes together with the generated files under `docs/` for GitHub Pages.
