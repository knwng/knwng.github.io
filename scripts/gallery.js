/* global hexo */

'use strict';

const { basename, extname } = require('node:path');
const { parseDocument, DomUtils } = require('htmlparser2');

const photoDirectory = 'gallery/photos/';
const thumbnailDirectory = 'gallery/thumbnails/';
const originalDirectory = 'gallery/originals/';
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

function assetUrl(path) {
  return '/' + path.split('/').map(encodeURIComponent).join('/');
}

function matchesPhoto(photo, path) {
  return path === photo.galleryPath || path === photo.src || path === photo.original || path === photo.localOriginal;
}

hexo.locals.set('galleryPhotos', () => {
  const posts = hexo.locals.get('posts');
  const galleryConfig = hexo.locals.get('data').gallery;
  const r2Originals = new Map(Object.entries(galleryConfig?.r2_originals || {}));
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
    const src = assetUrl(path);
    const originalRelativePath = relativePath.replace(/\.webp$/i, '.jpg');
    const originalPath = originalDirectory + originalRelativePath;
    const localOriginal = assetPaths.has(originalPath) ? assetUrl(originalPath) : undefined;
    const [album, ...objectKey] = originalRelativePath.split('/');
    const r2Base = r2Originals.get(album);
    const original = r2Base && objectKey.length
      ? new URL(objectKey.map(encodeURIComponent).join('/'), r2Base).href
      : localOriginal;

    const blogPhoto = photos.get(src) || photos.get(original) || photos.get(localOriginal);
    const alt = blogPhoto?.alt || basename(path, extname(path)).replace(/[-_]+/g, ' ').trim() || 'Photo';
    const photo = { ...blogPhoto, src, alt, galleryPath: relativePath, original, localOriginal };

    const thumbnailPath = thumbnailDirectory + relativePath;
    if (assetPaths.has(thumbnailPath)) photo.thumbnail = assetUrl(thumbnailPath);

    photos.set(src, photo);
    if (original) photos.delete(original);
    if (localOriginal && localOriginal !== original) photos.delete(localOriginal);
  }

  const photoList = Array.from(photos.values());
  const pinnedPaths = galleryConfig?.pinned ?? [];
  if (!Array.isArray(pinnedPaths)) {
    throw new Error('Gallery pinned photos must be a list in source/_data/gallery.yml');
  }

  const pinnedPhotos = new Set();
  for (const path of pinnedPaths) {
    const photo = photoList.find(photo => matchesPhoto(photo, path));
    if (!photo) {
      hexo.log.warn(`Pinned gallery photo not found: ${path}`);
      continue;
    }

    photo.pinned = true;
    pinnedPhotos.add(photo);
  }

  return [...pinnedPhotos, ...photoList.filter(photo => !photo.pinned)];
});

hexo.locals.set('galleryPreview', () => (
  hexo.locals.get('galleryPhotos').filter(photo => photo.thumbnail).slice(0, 4)
));

hexo.extend.generator.register('gallery', ({ galleryPhotos, data }) => {
  const english = hexo.config.language === 'en';
  const title = english ? 'Gallery' : '摄影';
  const allPhotos = { path: 'gallery/', label: english ? 'All photos' : '全部照片', photos: galleryPhotos };
  const tags = [];

  for (const [slug, { label, paths }] of Object.entries(data.gallery?.tags || {})) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`Invalid gallery tag slug: ${slug}`);
    }

    const photos = galleryPhotos.filter(photo => paths.some(path => (
      matchesPhoto(photo, path) ||
      (path.endsWith('/') && photo.galleryPath?.startsWith(path))
    )));
    if (photos.length) tags.push({ path: `gallery/tags/${slug}/`, label, photos });
  }

  const pages = [allPhotos, ...tags];
  const galleryTags = tags.length ? pages.map(({ path, label }) => ({ path, label })) : [];

  return pages.map(({ path, label, photos }) => ({
    path: `${path}index.html`,
    layout: 'page',
    data: {
      title: path === allPhotos.path ? title : `${title} · ${label}`,
      type: 'gallery',
      galleryPhotos: photos,
      galleryTags,
      activeGalleryTag: path
    }
  }));
});
