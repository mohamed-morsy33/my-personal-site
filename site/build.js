import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import MarkdownIt from 'markdown-it';
import katexPlugin from '@vscode/markdown-it-katex';
import {parse as parseToml} from 'smol-toml';

const SITE = "Big Mo's Blog";
const GITHUB = 'https://github.com/mohamed-morsy33';
const BASE = process.env.BASE ?? '';
const NAV = [
    { id: 'home', label: 'Home', url: '/' },
    { id: 'problems', label: 'Problems', url: '/problems/' },
    { id: 'github', label: 'Github', url: GITHUB, icon: '/img/github.png' },
    { id: 'ramblings', label: 'ramblings', url: '/ramblings/' },
];

const CONTENT = '../content';
const FOLDERS = { problems: 'posts', ramblings: 'ramblings' };
const SECTIONS = Object.keys(FOLDERS);

const md = new MarkdownIt({html: true, linkify: true, typographer: true})
.use(katexPlugin.default ?? katexPlugin, {strict: false} );

const plainImage = md.renderer.rules.image;
md.renderer.rules.image = (tokens, i, ...rest) => {
    const caption = tokens[i].attrGet('title');
    const img = plainImage(tokens, i, ...rest);
    return caption && tokens.length === 1
    ? `<span class="figure">${img}<span class="caption">${esc(caption)}</span></span>`
    : img;
};

const esc = s => String(s).replace(/[&<>"]/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const template = name => fs.readFileSync(`templates/${name}.html`, 'utf8');

const fill = (html, vars) => html.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in vars)) throw new Error(`template uses unknown {{${k}}}`);
  return vars[k];
});

const nav = active => NAV.map(n =>
  `<a href="${n.url}"${n.id === active ? ' class="active"' : ''}>` +
  (n.icon ? `<img src="${n.icon}" alt="">` : '') + `${n.label}</a>`).join('\n');

function write(url, html) {
    html = html.replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}/`);
    const file = path.join('dist', url, 'index.html');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
}

function page(url, section, title, description, body) {
    write(url, fill(template('base'), {
        title: esc(title), description: esc(description), nav: nav(section), body, 
    }));
}

function readPost(section, file) {
    const where = `${CONTENT}/${FOLDERS[section]}/${file}`;
    const m = fs.readFileSync(where, 'utf8').replace(/\r\n/g, '\n')
        .match(/^\+\+\+\n([\s\S]*?)\n\+\+\+\n?([\s\S]*)$/); // splitting the +++ parts with regex 
    if (!m) throw new Error(`${where}: missing +++ block at the top`);
    let meta;
    try { meta = parseToml(m[1]); } catch (e) { throw new Error(`${where}: ${e.message}`); }
    for (const k of ['title', 'posted']) if (!meta[k]) throw new Error(`${where}: missing "${k}"`);

    const slug = file.replace(/\.md$/, '');
    const post = {
        ...meta, section, slug, 
        url: `/${section}/${slug}/`,
        date: String(meta.posted.toISOString?.() ?? meta.posted).slice(0, 10), 
        description: meta.description ?? '',
        body: md.render(m[2]),
        problemHtml: meta.problem ? md.render(meta.problem.trim().replace(/\n/g, '  \n')) : '',
    };

    if ((post.body + post.problemHtml).includes('katex-error')) console.warn(`! ${where}: some LaTeX did not parse`);
    return post;
}

const tagList = p => (p.tags ?? []).map(t => `<span class="tag">${esc(t)}</span>`).join(' ');

const findImg = slug => ['gif', 'png', 'jpg', 'webp']
  .map(ext => `prob-img/${slug}.${ext}`)
  .find(f => fs.existsSync(`static/${f}`));

const listItem = p => {
  const img = findImg(p.slug);
  return fill(template('list-item'), {
    url: p.url, title: esc(p.title), date: p.date, description: esc(p.description),
    image: img ? `<img src="/${img}" alt="" loading="lazy">` : '',
    status: p.status && p.status !== 'solved' ? `<span class="status">${esc(p.status)}</span>` : '',
    tags: tagList(p),
  });
};

function build() {
  fs.rmSync('dist', { recursive: true, force: true });
  fs.cpSync('static', 'dist', { recursive: true });
  fs.mkdirSync('dist/katex');
  fs.copyFileSync('node_modules/katex/dist/katex.min.css', 'dist/katex/katex.min.css');
  fs.cpSync('node_modules/katex/dist/fonts', 'dist/katex/fonts', { recursive: true });

  const all = [];
  for (const section of SECTIONS) {
    const posts = fs.readdirSync(`${CONTENT}/${FOLDERS[section]}`).filter(f => f.endsWith('.md'))
      .map(f => readPost(section, f)).sort((a, b) => b.date.localeCompare(a.date));
    all.push(...posts);

    for (const p of posts) {
      page(p.url, section, `${p.title} | ${SITE}`, p.description, fill(template('post'), {
        title: esc(p.title), date: p.date, tags: tagList(p), body: p.body,
        status: p.status ? `<span class="status">${esc(p.status)}</span>` : '',
        problem: p.problemHtml ? `<section class="problem">${p.problemHtml}</section>` : '',
      }));
    }
    const heading = section[0].toUpperCase() + section.slice(1);
    page(`/${section}/`, section, `${heading} | ${SITE}`, heading,
      fill(template('list'), { heading, items: posts.map(listItem).join('\n') }));
  }

    const newest = all.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const latest = newest.map(listItem).join('\n');
  const tiles = newest.map(p => {
    const img = findImg(p.slug);
    return `<a class="tile" href="${p.url}">
      <span class="pic">${img ? `<img src="/${img}" alt="">` : ''}</span>
      <span class="label">${esc(p.title)}</span>
    </a>`;
  }).join('\n');
  write('/', fill(template('home'), { title: SITE, nav: nav('home'), latest, tiles }));
  
  
  //console.log(`built ${all.length} posts`);
}

build();

// dev serve arg
if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
    '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2' };
  http.createServer((req, res) => {
    let file = path.join('dist', path.normalize(decodeURIComponent(req.url.split('?')[0])));
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  }).listen(8000, '127.0.0.1', () => console.log('http://localhost:8000'));

  let timer;
  for (const dir of [CONTENT, 'templates', 'static']) fs.watch(dir, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => { try { build(); } catch (e) { console.error(e.message); } }, 100);
  });
}