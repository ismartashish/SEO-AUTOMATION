import * as cheerio from 'cheerio';
import { IPageMetadata, IPageImage, IPageLink } from './types';

export class OnPageAnalyzer {
  public static extractMetadataAndElements(
    html: string,
    currentUrl: string,
    baseHost: string
  ): {
    metadata: IPageMetadata;
    images: IPageImage[];
    links: IPageLink[];
  } {
    const $ = cheerio.load(html);

    // Title analysis
    const titleElements = $('title');
    const titleText = titleElements.first().text().trim();
    const titleLength = titleText.length;

    // Meta description
    const descEl = $('meta[name="description"], meta[property="og:description"]');
    const descriptionText = descEl.attr('content')?.trim() || '';
    const descriptionLength = descriptionText.length;

    // Headings
    const h1Array: string[] = [];
    $('h1').each((_, el) => {
      const text = $(el).text().trim();
      if (text) h1Array.push(text);
    });

    const h2Count = $('h2').length;
    const h3Count = $('h3').length;
    const h4Count = $('h4').length;

    // Canonical
    const canonical = $('link[rel="canonical"]').attr('href')?.trim();

    // Robots directives
    const robotsContent = $('meta[name="robots"]').attr('content')?.toLowerCase() || '';
    const robotsDirectives = robotsContent.split(',').map(s => s.trim()).filter(Boolean);

    // Viewport, charset, language
    const viewport = $('meta[name="viewport"]').attr('content')?.trim();
    const charset = $('meta[charset]').attr('charset')?.trim() || $('meta[http-equiv="Content-Type"]').attr('content')?.trim();
    const language = $('html').attr('lang')?.trim();

    // Social Open Graph & Twitter
    const ogTitle = $('meta[property="og:title"]').attr('content')?.trim();
    const ogDescription = $('meta[property="og:description"]').attr('content')?.trim();
    const ogImage = $('meta[property="og:image"]').attr('content')?.trim();
    const ogUrl = $('meta[property="og:url"]').attr('content')?.trim();
    const twitterCard = $('meta[name="twitter:card"]').attr('content')?.trim();

    // Favicon
    const favicon = $('link[rel="icon"], link[rel="shortcut icon"]').attr('href')?.trim();

    // Structured data types found in HTML
    const structuredDataTypes: string[] = [];
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const raw = $(el).html();
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed['@type']) {
            if (Array.isArray(parsed['@type'])) {
              structuredDataTypes.push(...parsed['@type']);
            } else {
              structuredDataTypes.push(parsed['@type']);
            }
          }
        }
      } catch {
        // Handled in structured data checker
      }
    });

    // Images Analysis
    const images: IPageImage[] = [];
    $('img').each((_, el) => {
      const src = $(el).attr('src') || $(el).attr('data-src') || '';
      if (!src) return;

      const altAttr = $(el).attr('alt');
      const hasAlt = typeof altAttr === 'string';
      const isDecorative = $(el).attr('role') === 'presentation' || (hasAlt && altAttr.trim() === '');
      const width = parseInt($(el).attr('width') || '0', 10) || undefined;
      const height = parseInt($(el).attr('height') || '0', 10) || undefined;
      const loading = $(el).attr('loading')?.toLowerCase();
      const isLazyLoaded = loading === 'lazy';

      let format = 'unknown';
      if (src.endsWith('.webp')) format = 'webp';
      else if (src.endsWith('.avif')) format = 'avif';
      else if (src.endsWith('.png')) format = 'png';
      else if (src.endsWith('.jpg') || src.endsWith('.jpeg')) format = 'jpg';
      else if (src.endsWith('.svg')) format = 'svg';

      images.push({
        src,
        alt: altAttr,
        hasAlt,
        isDecorative,
        width,
        height,
        hasDimensions: Boolean(width && height),
        isLazyLoaded,
        format,
      });
    });

    // Links Analysis
    const links: IPageLink[] = [];
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href')?.trim();
      if (!href || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) {
        return;
      }

      let normalizedUrl = '';
      let isInternal = false;
      try {
        const resolved = new URL(href, currentUrl);
        normalizedUrl = resolved.toString();
        isInternal = resolved.hostname === baseHost || resolved.hostname.endsWith(`.${baseHost}`);
      } catch {
        return;
      }

      const rel = $(el).attr('rel')?.toLowerCase() || '';
      const text = $(el).text().trim() || $(el).attr('title')?.trim() || '';

      links.push({
        href,
        normalizedUrl,
        text,
        isInternal,
        isNofollow: rel.includes('nofollow'),
        isSponsored: rel.includes('sponsored'),
        isUgc: rel.includes('ugc'),
      });
    });

    const metadata: IPageMetadata = {
      title: titleText || undefined,
      titleLength,
      description: descriptionText || undefined,
      descriptionLength,
      h1: h1Array,
      h2Count,
      h3Count,
      h4Count,
      canonical,
      robotsDirectives,
      viewport,
      charset,
      language,
      ogTitle,
      ogDescription,
      ogImage,
      ogUrl,
      twitterCard,
      favicon,
      structuredDataTypes,
    };

    return { metadata, images, links };
  }
}
