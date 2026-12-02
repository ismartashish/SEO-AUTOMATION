import * as cheerio from 'cheerio';

export interface ISchemaItem {
  type: string;
  context?: string;
  data: any;
  errors: string[];
  warnings: string[];
}

export class StructuredDataAuditor {
  public static audit(html: string): {
    schemas: ISchemaItem[];
    typesFound: string[];
    hasInvalidJson: boolean;
    invalidJsonErrors: string[];
  } {
    const $ = cheerio.load(html);
    const schemas: ISchemaItem[] = [];
    const typesFound: string[] = [];
    const invalidJsonErrors: string[] = [];

    // Parse JSON-LD scripts
    $('script[type="application/ld+json"]').each((_, elem) => {
      const raw = $(elem).html()?.trim();
      if (!raw) return;

      try {
        const parsed = JSON.parse(raw);
        const items = Array.isArray(parsed) ? parsed : [parsed];

        for (const item of items) {
          const type = item['@type'];
          if (type) {
            const typeStr = Array.isArray(type) ? type.join(', ') : String(type);
            typesFound.push(typeStr);

            const errors: string[] = [];
            const warnings: string[] = [];

            this.validateSchemaFields(typeStr, item, errors, warnings);

            schemas.push({
              type: typeStr,
              context: item['@context'],
              data: item,
              errors,
              warnings,
            });
          }
        }
      } catch (err: any) {
        invalidJsonErrors.push(`Invalid JSON-LD syntax: ${err.message}`);
      }
    });

    return {
      schemas,
      typesFound: Array.from(new Set(typesFound)),
      hasInvalidJson: invalidJsonErrors.length > 0,
      invalidJsonErrors,
    };
  }

  private static validateSchemaFields(type: string, data: any, errors: string[], warnings: string[]) {
    const lowerType = type.toLowerCase();

    if (lowerType.includes('organization') || lowerType.includes('localbusiness')) {
      if (!data.name) errors.push('Organization/LocalBusiness missing required "name" property');
      if (!data.url) warnings.push('Organization/LocalBusiness recommended property "url" is missing');
    } else if (lowerType.includes('product')) {
      if (!data.name) errors.push('Product missing required "name" property');
      if (!data.offers) warnings.push('Product missing "offers" (price/availability) property required for rich snippets');
      if (!data.image) warnings.push('Product missing recommended "image" property');
    } else if (lowerType.includes('article') || lowerType.includes('blogposting')) {
      if (!data.headline) errors.push('Article missing required "headline" property');
      if (!data.author) warnings.push('Article recommended "author" property is missing');
      if (!data.datePublished) warnings.push('Article recommended "datePublished" property is missing');
    } else if (lowerType.includes('breadcrumblist')) {
      if (!data.itemListElement || !Array.isArray(data.itemListElement)) {
        errors.push('BreadcrumbList missing required "itemListElement" array');
      }
    } else if (lowerType.includes('faqpage')) {
      if (!data.mainEntity || !Array.isArray(data.mainEntity)) {
        errors.push('FAQPage missing required "mainEntity" question array');
      }
    }
  }
}
