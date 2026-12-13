'use strict';

const { mkdir } = require('node:fs/promises');
const { join, resolve } = require('node:path');
const Hexo = require('hexo');

// Hexo's date-based permalinks depend on the build timezone. Match the
// timezone used for the existing published URLs.
process.env.TZ = 'Asia/Shanghai';

const root = resolve(__dirname, '..');

async function build(english) {
  const args = { _: ['generate'] };
  if (english) {
    args.config = '_config.yml,_config.en.yml';
    args.output = join(root, 'public', 'hexo-en');
    await mkdir(args.output, { recursive: true });
  }

  const hexo = new Hexo(root, args);
  hexo.env.init = true;
  await hexo.init();

  if (english) {
    hexo.extend.filter.register('after_generate', () => {
      for (const route of hexo.route.list()) {
        // Both editions use the same photographs and screenplay reader.
        if (route === 'CNAME' || /^(gallery\/(originals|photos|thumbnails)|reading)\//.test(route)) {
          hexo.route.remove(route);
        }
      }
    });
  }

  hexo.log.info('Building %s edition', hexo.config.language);
  await hexo.call('generate', { bail: true });
  await hexo.exit();
}

async function main() {
  await build(false);
  await build(true);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
