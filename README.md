# knwng.github.io

## Bilingual posts

The site opens in Simplified Chinese at `/`. The English edition is at `/en/`, with matching post, archive, and tag paths.

1. Write new posts in Chinese under `source/_posts/`, using a stable filename for the URL.
2. Add the English title as `translation_title` in the post's front matter. Save the English Markdown body under `source/_translations/` with the same filename, including its `<!-- more -->` marker.
3. For an English original, set `original_lang: en` and use the same fields and folder for the Chinese title and body.
4. Keep tags in English in the original post's front matter. Both editions share the post date, tags, categories, and asset folder.

Run `npm run build` to generate both editions under `docs/`. Use `npm run server` to preview both locally. Commit the source and generated files together for GitHub Pages.

## Gallery

- Put standalone photos in `source/gallery/photos/`. Subfolders are supported. Use JPEG, PNG, WebP, AVIF, or GIF.
- For faster browsing, put smaller copies under `source/gallery/thumbnails/` with the same filenames and subfolder paths as their photos. The grid uses these copies and links to the larger images.
- To make an existing WebP photo open its original JPEG, copy the JPEG to `source/gallery/originals/` with the same subfolder and base filename, using `.jpg`. For example, `photos/underwater-macro/PB210038.webp` can link to `originals/underwater-macro/PB210038.jpg`. Keep the existing photo path in the `pinned` list and tag definitions.
- The home page previews up to four gallery photos that have matching thumbnails.
- Define photo tags in `source/_data/gallery.yml`. Each tag has a URL slug, a display label, and `paths` relative to `source/gallery/photos/`. Use a trailing slash to tag a whole folder, a filename to tag one photo, or an exact published image URL to tag a blog image.
- Use `data_to_be_uploaded/` for local imports. Copy the images you want to publish into `source/gallery/`.
- Images shown in published blog posts are added during the build. Use Markdown image syntax, Hexo's `asset_img` tag, an HTML `<img src="…">` tag, or NexT's `photos` front matter. Add descriptive alt text when inserting an image.
- Set `gallery: false` in a post's front matter to omit its images. For a single HTML image, set `data-gallery="false"` on the `<img>` tag.

To pin photos, add their paths relative to `source/gallery/photos/` to the `pinned` list in `source/_data/gallery.yml`. Use the exact published image URL for a blog photo. The order of the list is the order shown in the gallery and its tag pages. Pinned photos with thumbnails also appear first in the home page preview.

```yaml
pinned:
  - underwater-macro/PC060030.webp
  - underwater-macro/PB210038.webp
```

Commit source photo changes together with the generated files under `docs/`.

### Upload originals to Cloudflare R2

With Python 3.11+ and AWS CLI installed, create an R2 token scoped to `knwng-github-io` with Object Read & Write permission. Configure the access key and secret locally with `aws configure --profile r2` and enter `auto` as the region. Set the account endpoint from the R2 dashboard, using just the `https://<ACCOUNT_ID>.r2.cloudflarestorage.com` part.

```sh
aws configure set endpoint_url 'https://<ACCOUNT_ID>.r2.cloudflarestorage.com' --profile r2
python3 -m venv .venv
.venv/bin/python -m pip install 'boto3>=1.36'
```

```sh
.venv/bin/python tools/upload_gallery_originals.py 'data_to_be_uploaded/Underwater Macro' --album underwater-macro
```

This uploads the original bytes under `gallery/underwater-macro/`. The script checks each object's size and MD5 after upload. It skips previously uploaded files that match and reports conflicts for existing keys whose contents differ. Use `--dry-run` to list the destination keys before uploading.

After uploading an album, add its directory name and public R2 directory URL to `r2_originals` in `source/_data/gallery.yml`. Include the trailing slash. For a WebP gallery photo, the matching R2 object is a `.jpg` with the same basename and subfolder. The gallery and homepage link to the original in R2 and load thumbnails from GitHub Pages.
