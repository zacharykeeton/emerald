import { test } from 'node:test';
import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import { MERMAID_CACHE_LIMIT, diagramErrorLine, installMermaidFence, isMermaidInfo, mermaidDocument, mermaidThemeFor, remember } from './markdown-mermaid.ts';
import type { MermaidSide } from './markdown-mermaid.ts';

function mdWith() {
  const md = new MarkdownIt({ html: false });
  installMermaidFence(md);
  return md;
}

const source = '```mermaid\ngraph TD\n  A-->B & <x>\n```\n';
const src = 'graph TD\n  A--&gt;B &amp; &lt;x&gt;\n';

test('a mermaid fence renders as a box on the diagram side', () => {
  const html = mdWith().render(source);
  assert.equal(
    html,
    '<div class="md-mermaid" data-key="0" data-side="diagram">\n' +
      '<div class="md-mermaid-toggle" role="group" aria-label="Diagram or code"><button type="button" data-side="code">Code</button><button type="button" data-side="diagram" data-active="">Diagram</button></div>\n' +
      `<pre class="md-mermaid-code" hidden><code class="language-mermaid">${src}</code></pre>\n` +
      '<div class="md-mermaid-diagram" data-state="pending"></div>\n' +
      '</div>\n',
  );
});

test('a box remembered on the code side renders the code side', () => {
  const sides = new Map<string, MermaidSide>([['0', 'code']]);
  const html = mdWith().render(source, { mermaid: { next: 0, sides } });
  assert.equal(
    html,
    '<div class="md-mermaid" data-key="0" data-side="code">\n' +
      '<div class="md-mermaid-toggle" role="group" aria-label="Diagram or code"><button type="button" data-side="code" data-active="">Code</button><button type="button" data-side="diagram">Diagram</button></div>\n' +
      `<pre class="md-mermaid-code"><code class="language-mermaid">${src}</code></pre>\n` +
      '<div class="md-mermaid-diagram" data-state="pending" hidden></div>\n' +
      '</div>\n',
  );
});

test('boxes are keyed by their ordinal and other fences are left alone', () => {
  const html = mdWith().render('```mermaid\ngraph TD\n```\n\n```js\nconst x = 1;\n```\n\n```mermaid\ngraph LR\n```\n');
  assert.match(html, /data-key="0"/);
  assert.match(html, /data-key="1"/);
  assert.ok(html.includes('<pre><code class="language-js">const x = 1;\n</code></pre>\n'));
});

test('the info string must start with the word mermaid exactly', () => {
  assert.equal(isMermaidInfo('mermaid'), true);
  assert.equal(isMermaidInfo('mermaid title'), true);
  assert.equal(isMermaidInfo('Mermaid'), false);
  assert.equal(isMermaidInfo('mermaidjs'), false);
  assert.match(mdWith().render('```mermaid title\ngraph TD\n```\n'), /class="md-mermaid"/);
  assert.doesNotMatch(mdWith().render('```Mermaid\ngraph TD\n```\n'), /md-mermaid/);
  assert.doesNotMatch(mdWith().render('```mermaidjs\ngraph TD\n```\n'), /md-mermaid/);
});

test('a .mmd file becomes one fence, its backticks longer than any inside', () => {
  const md = new MarkdownIt();
  const tokens = md.parse(mermaidDocument('graph LR\n  K-->L'), {});
  const fences = tokens.filter((t) => t.type === 'fence');
  assert.equal(fences.length, 1);
  assert.equal(fences[0]!.info, 'mermaid');
  assert.equal(fences[0]!.content, 'graph LR\n  K-->L\n');
  const tricky = 'graph LR\n```\n  A-->B\n';
  const doc = mermaidDocument(tricky);
  assert.ok(doc.startsWith('````mermaid\n'));
  const back = md.parse(doc, {}).filter((t) => t.type === 'fence');
  assert.equal(back.length, 1);
  assert.equal(back[0]!.content, tricky);
});

test('the theme follows the lightness of the ground', () => {
  assert.equal(mermaidThemeFor(null), 'dark');
  assert.equal(mermaidThemeFor('#fdf6e3'), 'default');
  assert.equal(mermaidThemeFor('#282a36'), 'dark');
});

test('the error line is the first line of the message, cut at 200', () => {
  assert.equal(
    diagramErrorLine(new Error('No diagram type detected matching given configuration for text: notadiagram\n  Delta')),
    'Diagram error: No diagram type detected matching given configuration for text: notadiagram',
  );
  const long = diagramErrorLine(new Error('x'.repeat(300)));
  assert.equal(long, `Diagram error: ${'x'.repeat(199)}…`);
  assert.equal(diagramErrorLine('x'), 'Diagram error: x');
});

test('remember drops the oldest past the limit and moves a re-set key to the newest', () => {
  const cache = new Map<string, number>();
  for (let i = 0; i < MERMAID_CACHE_LIMIT; i++) remember(cache, `k${i}`, i);
  remember(cache, 'k0', 0);
  remember(cache, 'extra', 99);
  assert.equal(cache.size, MERMAID_CACHE_LIMIT);
  assert.equal(cache.has('k1'), false);
  assert.equal(cache.has('k0'), true);
  assert.deepEqual([...cache.keys()].slice(-2), ['k0', 'extra']);
});

const fenced = '```mermaid\ngraph TD\n  A-->B\n```\n';

test('a colon block renders the same as the backtick fence', () => {
  assert.equal(mdWith().render(':::mermaid\ngraph TD\n  A-->B\n:::\n'), mdWith().render(fenced));
});

test('a colon block with a space before mermaid renders the same', () => {
  assert.equal(mdWith().render('::: mermaid\ngraph TD\n  A-->B\n:::\n'), mdWith().render(fenced));
});

test('a colon block with no closing line stays text', () => {
  const html = mdWith().render(':::mermaid\ngraph TD\n  A-->B\n');
  assert.doesNotMatch(html, /md-mermaid/);
  assert.match(html, /:::mermaid/);
});

test('other colon blocks and near misses stay text', () => {
  for (const s of [':::note\nbody\n:::\n', ':::Mermaid\ng\n:::\n', ':::mermaidjs\ng\n:::\n', ':::mermaid x\ng\n:::\n']) {
    assert.doesNotMatch(mdWith().render(s), /md-mermaid/, s);
  }
});

test('boxes of both forms are keyed in document order', () => {
  const html = mdWith().render(`${fenced}\n:::mermaid\ngraph LR\n:::\n\n${fenced}`);
  const keys = [...html.matchAll(/data-key="(\d+)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ['0', '1', '2']);
});

test('a colon block right after a paragraph line still renders, and the paragraph stays', () => {
  const html = mdWith().render('some text\n:::mermaid\ngraph TD\n:::\n');
  assert.match(html, /<p>some text<\/p>/);
  assert.match(html, /class="md-mermaid"/);
});

test('a colon block inside a list item renders inside the li', () => {
  const html = mdWith().render('- item\n  :::mermaid\n  graph TD\n  :::\n');
  assert.match(html, /<li>[\s\S]*class="md-mermaid"[\s\S]*<\/li>/);
});

test('a colon block parses to a fence token with its map and content', () => {
  const tokens = mdWith().parse(':::mermaid\ngraph TD\n  A-->B\n:::\n', {});
  const fence = tokens.find((t) => t.type === 'fence')!;
  assert.deepEqual(fence.map, [0, 4]);
  assert.equal(fence.content, 'graph TD\n  A-->B\n');
  assert.equal(fence.info, 'mermaid');
});
