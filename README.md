# knwng.github.io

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

Run `TZ=Asia/Shanghai npm run build` to regenerate `docs/` with the same post URLs as the published site. Commit the source photos or post changes together with the generated files under `docs/` for GitHub Pages.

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
