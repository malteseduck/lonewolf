// @vitest-environment jsdom
// The reply sanitizer (tools/admin/chat/markdown.js, rule 8) and the prompt button's source test (rule 7).
// DOMPurify needs a document to parse into.
import { describe, expect, it } from 'vitest';
import { renderMarkdown } from '../../tools/admin/chat/markdown.js';
import { promptSource } from '../../tools/admin/chat/input.js';

describe('renderMarkdown', () => {
  it('renders ordinary markdown and tables', () => {
    expect(renderMarkdown('A **bold** word.')).toContain('<strong>bold</strong>');
    const table = renderMarkdown('| H | R |\n|---|---|\n| Row | 80% |');
    expect(table).toContain('<th>H</th>');
    expect(table).toContain('<td>80%</td>');
    expect(renderMarkdown('')).toBe('');
  });
  it('removes script, iframe, form, object and embed', () => {
    for (const md of ['<script>alert(1)</script>', '<iframe src="https://example.com"></iframe>', '<form action="/x"><input name="p"></form>', '<object data="x"></object><embed src="y">']) {
      const html = renderMarkdown(`before\n\n${md}\n\nafter`);
      expect(html).not.toMatch(/<(script|iframe|form|input|object|embed)/);
      expect(html).not.toContain('alert(1)');
      expect(html).toContain('before');
    }
  });
  it('shows an image as its alt text in brackets and fetches nothing', () => {
    const html = renderMarkdown('![a chart](https://tracker.example/pixel.png)\n\n<img src=x onerror=alert(1)>');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('tracker.example');
    expect(html).not.toContain('onerror');
    expect(html).toContain('[a chart]');
  });
  it("shows a picture from this server's data/ folder, by path or same-origin address, linked to itself", () => {
    for (const md of ['![map](C:\\Projects\\lone-wolf\\data\\projectaon\\01fftd\\work\\a.png)',
      '![map](/data/projectaon/01fftd/work/a.png)', `![map](${location.origin}/data/projectaon/01fftd/work/a.png)`]) {
      const html = renderMarkdown(md);
      expect(html).toContain('<img src="/data/projectaon/01fftd/work/a.png" alt="map">');
      expect(html).toContain('href="/data/projectaon/01fftd/work/a.png"');
    }
  });
  it('keeps out a data/ picture on another server, up a folder, or not a picture', () => {
    for (const md of ['![x](https://evil.example/data/a.png)', '![x](/data/../serve.py.png)', '![x](/data/a.svg)',
      '<img src="https://evil.example/data/a.png">']) {
      expect(renderMarkdown(md)).not.toContain('<img');
    }
  });
  it('keeps the words of a javascript or data link and drops the link', () => {
    for (const href of ['javascript:alert(1)', '  javascript:alert(1)', 'jav&#09;ascript:alert(1)', 'data:text/html;base64,PHNjcmlwdD4=']) {
      const html = renderMarkdown(`<a href="${href}" target="x" rel="opener">words</a>`);
      expect(html).not.toMatch(/javascript|data:|href|target=|rel=/);
      expect(html).toContain('words');
    }
  });
  it('opens an http link in a new tab with no referrer back', () => {
    const html = renderMarkdown('[docs](https://example.com/page)');
    expect(html).toContain('href="https://example.com/page"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
  it('strips style, class, id, name and data attributes, so a reply cannot dress as the drawer', () => {
    const html = renderMarkdown('<div class="chat-refusals" id="chat-status" name="q" style="position:fixed" data-chat-prompt="x"><p>Refused 1 action.</p></div>');
    expect(html).not.toMatch(/class=|id=|name=|style=|data-chat-prompt/);
    expect(html).toContain('Refused 1 action.');
  });
  it('turns a button into its words and keeps code blocks as text', () => {
    const html = renderMarkdown('<button onclick="run()">Send</button>\n\n```\n<script>x</script>\n```');
    expect(html).not.toMatch(/<button|onclick|<script/);
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
  });
});

describe('promptSource (rule 7)', () => {
  const page = (html) => { document.body.innerHTML = html; };
  it('acts on a button, a click inside it, and role=button', () => {
    page('<button data-chat-prompt="p"><span id="in">Ask</span></button><div role="button" data-chat-prompt="q" id="d">x</div>');
    expect(promptSource(document.getElementById('in')).tagName).toBe('BUTTON');
    expect(promptSource(document.getElementById('d'))).not.toBeNull();
  });
  it('never acts on a link, or on something that is not a button', () => {
    page('<div role="button" data-chat-prompt="p"><a id="l" href="/x">L</a></div><tr data-chat-prompt="p"><td id="c">c</td></tr>');
    expect(promptSource(document.getElementById('l'))).toBeNull();
    expect(promptSource(document.getElementById('c'))).toBeNull();
    expect(promptSource(null)).toBeNull();
  });
});
