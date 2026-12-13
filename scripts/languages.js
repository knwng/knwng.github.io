/* global hexo */

'use strict';

const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

function originalLanguage(page) {
  return page.original_lang || 'zh-CN';
}

// The companion file is outside Hexo's rendered sources, so Hexo's cache
// does not track changes to the translation.
hexo.extend.filter.register('before_generate', () => {
  for (const model of ['Post', 'Page']) {
    for (const page of hexo.model(model).toArray()) {
      if (page.translation_title && originalLanguage(page) !== hexo.config.language) {
        page.content = undefined;
      }
    }
  }
}, 5);

hexo.extend.filter.register('before_post_render', async page => {
  page.lang = originalLanguage(page);
  if (!page.translation_title || page.lang === hexo.config.language) return;

  if (page.content.trim()) {
    const file = join(hexo.source_dir, '_translations', page.source.replace(/^_posts\//, ''));
    page.content = await readFile(file, 'utf8');
  }
  page.title = page.translation_title;
  page.lang = hexo.config.language;
}, 5);

hexo.extend.helper.register('site_language_urls', function(absolute = false) {
  const path = this.path.replace(/(^|\/)index\.html$/, '$1');
  const origin = absolute ? new URL(hexo.config.url).origin : '';
  return { zh: origin + '/' + path, en: origin + '/en/' + path };
});
