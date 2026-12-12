/* global hexo */

'use strict';

const { basename, extname } = require('node:path');
const { parseDocument, DomUtils } = require('htmlparser2');

const photoDirectory = 'gallery/photos/';
const thumbnailDirectory = 'gallery/thumbnails/';
const photoExtension = /\.(?:avif|gif|jpe?g|png|webp)$/i;

function imageUrl(source, postUrl, siteUrl) {
  if (!source || source.startsWith('#')) return;

  let url;
  try {
    url = new URL(source.startsWith('//') ? `https:${source}` : source, postUrl);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (url.host === siteUrl.host) return `${url.pathname}${url.search}${url.hash}`;
  return url.href;
}

hexo.locals.set('galleryPhotos', () => {
  const posts = hexo.locals.get('posts');
  const siteUrl = new URL(hexo.config.url);
  const urlFor = hexo.extend.helper.get('url_for');
  const photos = new Map();

  for (const post of posts.sort('-date').toArray()) {
    if (!post.published || post.gallery === false) continue;

    const postUrl = new URL(post.permalink);
    const article = { url: postUrl.pathname, title: post.title };
    const document = parseDocument(post.content || '');
    const images = DomUtils.getElementsByTagName('img', document.children).map(image => image.attribs);
    for (const path of post.photos || []) {
      images.push({ src: urlFor.call({ config: hexo.config, path: post.path }, path) });
    }

    for (const image of images) {
      if (image['data-gallery'] === 'false') continue;

      const src = imageUrl(image['data-src']?.trim() || image.src?.trim(), postUrl, siteUrl);
      if (!src || photos.has(src)) continue;

      const alt = image.alt?.trim() || image.title?.trim() || `Image from ${post.title}`;
      photos.set(src, { src, alt, article });
    }
  }

  const assetPaths = new Set(hexo.model('Asset').sort('path').map(asset => asset.path));
  for (const path of assetPaths) {
    if (!path.startsWith(photoDirectory) || !photoExtension.test(path)) continue;

    const relativePath = path.slice(photoDirectory.length);
    const encodedPath = relativePath.split('/').map(encodeURIComponent).join('/');
    const src = hexo.config.root + photoDirectory + encodedPath;

    if (!photos.has(src)) {
      const alt = basename(path, extname(path)).replace(/[-_]+/g, ' ').trim() || 'Photo';
      photos.set(src, { src, alt });
    }

    if (assetPaths.has(thumbnailDirectory + relativePath)) {
      photos.get(src).thumbnail = hexo.config.root + thumbnailDirectory + encodedPath;
    }
  }

  return Array.from(photos.values());
});

hexo.locals.set('galleryPreview', () => (
  hexo.locals.get('galleryPhotos').filter(photo => photo.thumbnail).slice(0, 4)
));

hexo.extend.generator.register('gallery', ({ galleryPhotos }) => ({
  path: 'gallery/index.html',
  layout: 'page',
  data: { title: 'Gallery', type: 'gallery', galleryPhotos }
}));
