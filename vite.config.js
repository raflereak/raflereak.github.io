// index.html holds both languages in data-en and data-ko. Link previews and many
// crawlers do not run scripts, so every address is written in its own language:
//   /      Korean, until the script in index.html sends other visitors on to /en/
//   /ko/   always Korean
//   /en/   always English
const site = 'https://raflereak.github.io';

function localize(html, lang, path) {
  const read = (tag, name) => tag.match(new RegExp(`\\s${name}-${lang}="([^"]*)"`))[1];
  let translated = 0;
  const page = html
    .replace(/(<(\w+)[^>]*\sdata-ko="[^>]*>)[^<]*(?=<\/\2>)/g, (_, tag) => {
      translated += 1;
      return tag + read(tag, 'data');
    })
    .replace(/<[^>]*\sdata-aria-ko="[^>]*>/g, tag => tag.replace(/\saria-label="[^"]*"/, () => ` aria-label="${read(tag, 'data-aria')}"`))
    .replace(/<[^>]*\sdata-content-ko="[^>]*>/g, tag => tag.replace(/\scontent="[^"]*"/, () => ` content="${read(tag, 'data-content')}"`))
    .replace(/(data-language="(\w+)" aria-pressed=")\w+/g, (_, start, button) => start + (button === lang))
    .replace(/(rel="canonical" href="|property="og:url" content=")[^"]*/g, `$1${site}${path}`)
    .replace(/<html lang="\w+">/, `<html lang="${lang}">`);
  // An element whose translation sits next to child tags would be skipped silently.
  const expected = html.match(/\sdata-ko="/g).length;
  if (translated !== expected) throw new Error(`Translated ${translated} of ${expected} data-ko elements for ${path}`);
  return page;
}

export default {
  plugins: [{
    name: 'one-page-per-language',
    transformIndexHtml: {
      order: 'post',
      handler: (html, { originalUrl = '/' }) => (originalUrl.startsWith('/en/') ? localize(html, 'en', '/en/') : localize(html, 'ko', '/')),
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const html = bundle['index.html'].source;
        for (const lang of ['ko', 'en']) {
          this.emitFile({ type: 'asset', fileName: `${lang}/index.html`, source: localize(html, lang, `/${lang}/`) });
        }
      },
    },
  }],
};
