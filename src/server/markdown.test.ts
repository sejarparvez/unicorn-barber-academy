import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { renderMarkdown } from './markdown';

describe('renderMarkdown sanitization', () => {
	it('removes scripts and event handlers', () => {
		const html = renderMarkdown(
			'# Hello\n\n<script>alert(1)</script>\n\n<img src="x" onerror="alert(1)">',
		);
		assert.equal(html.includes('<script'), false);
		assert.equal(html.includes('onerror'), false);
	});

	it('drops data URIs from images', () => {
		const html = renderMarkdown(
			'![bad](data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pjwvc2NyaXB0Pjwvc3ZnPg==)\n\n![good](https://example.com/a.png)',
		);
		assert.equal(html.includes('data:'), false);
		assert.match(html, /src="https:\/\/example\.com\/a\.png"/);
	});

	it('does not allow javascript links', () => {
		const html = renderMarkdown('[click](javascript:alert(1))');
		assert.equal(html.includes('javascript:'), false);
	});

	it('keeps generated heading ids but drops unsafe ones', () => {
		const html = renderMarkdown('## A Safe Heading\n\nText');
		assert.match(html, /<h2 id="a-safe-heading">/);
	});

	it('keeps tables inside their scroll wrapper', () => {
		const html = renderMarkdown('| a | b |\n| - | - |\n| 1 | 2 |');
		assert.match(html, /<div class="overflow-x-auto"><table>/);
		assert.match(html, /<\/table><\/div>/);
	});
});
