/* global hexo */

'use strict';

const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

function originalLanguage(page) {
  return page.original_lang || 'zh-CN';
}

// The companion file is outside Hexo's rendered sources, so Hexo's cache
// does not track changes to the translation.
hexo.extend.filter.register('before_generate', async () => {
  const pages = [...hexo.model('Post').toArray(), ...hexo.model('Page').toArray()];
  const translations = pages.filter(page => (
    page.translation_title && originalLanguage(page) !== hexo.config.language
  ));
  await Promise.all(translations.map(page => page.update({ $unset: { content: true } })));
}, 5);

hexo.extend.filter.register('before_post_render', async page => {
  page.lang = originalLanguage(page);
  if (!page.translation_title || page.lang === hexo.config.language) return;

  if (page.type !== 'tags' && page.type !== 'categories') {
    const file = join(hexo.source_dir, '_translations', page.source.replace(/^_posts\//, ''));
    // Hexo's word counter reads the Markdown source from _content.
    page._content = await readFile(file, 'utf8');
    page.content = page._content;
  }
  page.title = page.translation_title;
  page.lang = hexo.config.language;
}, 5);

hexo.extend.helper.register('site_language_urls', function(absolute = false) {
  const path = this.path.replace(/(^|\/)index\.html$/, '$1');
  const origin = absolute ? new URL(hexo.config.url).origin : '';
  return { zh: origin + '/' + path, en: origin + '/en/' + path };
});
