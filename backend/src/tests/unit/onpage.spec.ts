import { describe, it, expect } from 'vitest';
import { OnPageAnalyzer } from '../../checks/onpage';
import { ContentAnalyzer } from '../../checks/content';

describe('OnPageAnalyzer & ContentAnalyzer', () => {
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Complete Production SEO Testing Page</title>
  <meta name="description" content="A comprehensive SEO test page demonstrating title, meta descriptions, headings, images, and schema markup extraction.">
  <link rel="canonical" href="https://example.com/test">
</head>
<body>
  <header>
    <h1>Main Article Heading</h1>
  </header>
  <main>
    <h2>Secondary Topic</h2>
    <p>
      Search engine optimization (SEO) is the process of improving the quality and quantity of website traffic to a website or a web page from search engines.
      SEO targets unpaid traffic rather than direct traffic or paid traffic.
      Unpaid traffic may originate from different kinds of searches, including image search, video search, academic search, news search, and industry-specific vertical search engines.
      As an Internet marketing strategy, SEO considers how search engines work, the computer-programmed algorithms that dictate search engine behavior, what people search for, the actual search terms or keywords typed into search engines, and which search engines are preferred by their targeted audience.
      Optimizing a website may involve editing its content, adding content, and modifying HTML and associated coding to both increase its relevance to specific keywords and remove barriers to the indexing activities of search engines.
      Promoting a site to increase the number of backlinks, or inbound links, is another SEO tactic. By May 2015, mobile search had surpassed desktop search.
      In 2015, it was reported that Google is developing and promoting mobile search as a key feature within future products.
      In response, many brands are beginning to take a different approach to their Internet marketing strategies.
      The algorithms of leading search engines such as Google, Bing, and Yahoo are proprietary and closely guarded.
      Search engine crawlers analyze factors such as domain authority, page speed, mobile friendliness, content depth, and user interaction signals.
      Properly structured HTML headings, descriptive anchor text, semantic metadata, and structured data schemas play a critical role in search visibility.
    </p>
    <img src="/image-1.webp" alt="Valid descriptive alt text" width="800" height="600" loading="lazy">
    <img src="/image-2.jpg" role="presentation">
    <img src="/image-3.png">
    <a href="/internal-link" rel="nofollow">Internal Nofollow Link</a>
    <a href="https://external.com/resource">External Resource</a>
  </main>
</body>
</html>
`;

  it('extracts metadata, headings, images and links accurately', () => {
    const { metadata, images, links } = OnPageAnalyzer.extractMetadataAndElements(
      html,
      'https://example.com/test',
      'example.com'
    );

    expect(metadata.title).toBe('Complete Production SEO Testing Page');
    expect(metadata.titleLength).toBeGreaterThan(0);
    expect(metadata.descriptionLength).toBeGreaterThan(50);
    expect(metadata.h1).toEqual(['Main Article Heading']);
    expect(metadata.h2Count).toBe(1);
    expect(metadata.canonical).toBe('https://example.com/test');
    expect(metadata.language).toBe('en');

    expect(images).toHaveLength(3);
    expect(images[0].hasAlt).toBe(true);
    expect(images[1].isDecorative).toBe(true);
    expect(images[2].hasAlt).toBe(false);

    expect(links).toHaveLength(2);
    expect(links[0].isInternal).toBe(true);
    expect(links[0].isNofollow).toBe(true);
    expect(links[1].isInternal).toBe(false);
  });

  it('computes word count, reading ease, and keyword density', () => {
    const stats = ContentAnalyzer.analyze(html);

    expect(stats.wordCount).toBeGreaterThan(150);
    expect(stats.readingEaseScore).toBeGreaterThanOrEqual(0);
    expect(stats.topKeywords.length).toBeGreaterThan(0);
    expect(stats.contentHash).toBeDefined();
  });
});
