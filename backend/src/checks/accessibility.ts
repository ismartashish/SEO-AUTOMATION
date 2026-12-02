import * as cheerio from 'cheerio';
import { IAccessibilityViolation } from './types';

export class AccessibilityAuditor {
  /**
   * Static DOM accessibility auditor using standard WCAG 2.1 AA / axe-core rule definitions
   */
  public static auditHtml(html: string): IAccessibilityViolation[] {
    const $ = cheerio.load(html);
    const violations: IAccessibilityViolation[] = [];

    // Rule: document-title
    if ($('title').length === 0 || !$('title').text().trim()) {
      violations.push({
        id: 'document-title',
        impact: 'serious',
        description: 'Documents must have <title> element to aid in navigation',
        help: 'Add a non-empty <title> element inside <head>',
        helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/document-title',
        nodesCount: 1,
        selectors: ['html'],
      });
    }

    // Rule: html-has-lang
    const htmlLang = $('html').attr('lang');
    if (!htmlLang || !htmlLang.trim()) {
      violations.push({
        id: 'html-has-lang',
        impact: 'serious',
        description: '<html> element must have a lang attribute',
        help: 'Provide a valid language attribute, e.g. <html lang="en">',
        helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/html-has-lang',
        nodesCount: 1,
        selectors: ['html'],
      });
    }

    // Rule: image-alt
    const missingAltSelectors: string[] = [];
    $('img').each((i, el) => {
      const alt = $(el).attr('alt');
      const role = $(el).attr('role');
      if (typeof alt === 'undefined' && role !== 'presentation' && role !== 'none') {
        const src = $(el).attr('src') || `img[${i}]`;
        missingAltSelectors.push(`img[src="${src}"]`);
      }
    });

    if (missingAltSelectors.length > 0) {
      violations.push({
        id: 'image-alt',
        impact: 'critical',
        description: 'Images must have alternate text',
        help: 'Add an alt attribute describing the image or alt="" if decorative',
        helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/image-alt',
        nodesCount: missingAltSelectors.length,
        selectors: missingAltSelectors.slice(0, 5),
      });
    }

    // Rule: label (form controls have accessible label)
    const missingLabels: string[] = [];
    $('input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select').each((i, el) => {
      const id = $(el).attr('id');
      const ariaLabel = $(el).attr('aria-label') || $(el).attr('aria-labelledby');
      const title = $(el).attr('title');

      let hasAssociatedLabel = false;
      if (id && $(`label[for="${id}"]`).length > 0) {
        hasAssociatedLabel = true;
      } else if ($(el).closest('label').length > 0) {
        hasAssociatedLabel = true;
      }

      if (!hasAssociatedLabel && !ariaLabel && !title) {
        const identifier = id ? `#${id}` : `input[${i}]`;
        missingLabels.push(identifier);
      }
    });

    if (missingLabels.length > 0) {
      violations.push({
        id: 'label',
        impact: 'critical',
        description: 'Form elements must have accessible labels',
        help: 'Associate a <label for="id"> or add aria-label attribute',
        helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/label',
        nodesCount: missingLabels.length,
        selectors: missingLabels.slice(0, 5),
      });
    }

    // Rule: button-name
    const emptyButtons: string[] = [];
    $('button').each((i, el) => {
      const text = $(el).text().trim();
      const ariaLabel = $(el).attr('aria-label') || $(el).attr('aria-labelledby');
      const title = $(el).attr('title');
      if (!text && !ariaLabel && !title && $(el).find('img[alt]').length === 0) {
        emptyButtons.push(`button[${i}]`);
      }
    });

    if (emptyButtons.length > 0) {
      violations.push({
        id: 'button-name',
        impact: 'serious',
        description: 'Buttons must have discernible text',
        help: 'Provide visible text or aria-label for button elements',
        helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/button-name',
        nodesCount: emptyButtons.length,
        selectors: emptyButtons.slice(0, 5),
      });
    }

    // Rule: link-name
    const emptyLinks: string[] = [];
    $('a[href]').each((i, el) => {
      const text = $(el).text().trim();
      const ariaLabel = $(el).attr('aria-label') || $(el).attr('aria-labelledby');
      const title = $(el).attr('title');
      if (!text && !ariaLabel && !title && $(el).find('img[alt]').length === 0) {
        emptyLinks.push(`a[href="${$(el).attr('href')}"]` || `a[${i}]`);
      }
    });

    if (emptyLinks.length > 0) {
      violations.push({
        id: 'link-name',
        impact: 'serious',
        description: 'Links must have discernible text',
        help: 'Provide descriptive link anchor text or aria-label',
        helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/link-name',
        nodesCount: emptyLinks.length,
        selectors: emptyLinks.slice(0, 5),
      });
    }

    // Rule: landmark-one-main
    if ($('main, [role="main"]').length === 0) {
      violations.push({
        id: 'landmark-one-main',
        impact: 'moderate',
        description: 'Document should have one main landmark',
        help: 'Ensure page structure includes a <main> element',
        helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/landmark-one-main',
        nodesCount: 1,
        selectors: ['body'],
      });
    }

    return violations;
  }
}
