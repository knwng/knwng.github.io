# knwng.github.io

## Gallery

- Put standalone photos in `source/gallery/photos/`. Subfolders are supported. Use JPEG, PNG, WebP, AVIF, or GIF.
- Images shown in published blog posts are added during the build. Use Markdown image syntax, Hexo's `asset_img` tag, an HTML `<img src="…">` tag, or NexT's `photos` front matter. Add descriptive alt text when inserting an image.
- Set `gallery: false` in a post's front matter to omit its images. For a single HTML image, set `data-gallery="false"` on the `<img>` tag.

Run `TZ=Asia/Shanghai npm run build` to regenerate `docs/` with the same post URLs as the published site. Commit the source photos or post changes together with the generated files under `docs/` for GitHub Pages.
