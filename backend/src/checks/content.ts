import * as cheerio from 'cheerio';
import crypto from 'crypto';
import { IPageContentStats } from './types';

// Common English stop words
const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'can', 'did', 'do',
  'does', 'doing', 'don', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into',
  'is', 'it', 'its', 'itself', 'just', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of',
  'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she',
  'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then',
  'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was',
  'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'with', 'would', 'you', 'your'
]);

export class ContentAnalyzer {
  public static analyze(html: string): IPageContentStats {
    const $ = cheerio.load(html);

    // Remove script, style, noscript, svg, nav, footer for visible content extraction
    $('script, style, noscript, svg, nav, footer, header').remove();

    const visibleText = $('body').text().replace(/\s+/g, ' ').trim();
    const htmlLength = html.length || 1;
    const textLength = visibleText.length;
    const textToHtmlRatio = Math.round((textLength / htmlLength) * 1000) / 10; // e.g. 15.4%

    // Word tokens
    const words = visibleText
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2);

    const wordCount = words.length;
    const isThinContent = wordCount < 300;

    // Flesch Reading Ease Formula
    // 206.835 - 1.015 * (total words / total sentences) - 84.6 * (total syllables / total words)
    const sentences = visibleText.split(/[.!?]+/).filter(s => s.trim().length > 0).length || 1;
    let totalSyllables = 0;
    for (const w of words) {
      totalSyllables += this.countSyllables(w);
    }

    const wordsPerSentence = wordCount / sentences;
    const syllablesPerWord = wordCount > 0 ? totalSyllables / wordCount : 1;
    let readingEaseScore = Math.round(206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord);
    readingEaseScore = Math.max(0, Math.min(100, readingEaseScore));

    // Keyword Frequency & Density
    const wordFreq: Record<string, number> = {};
    for (const w of words) {
      if (!STOP_WORDS.has(w) && isNaN(Number(w))) {
        wordFreq[w] = (wordFreq[w] || 0) + 1;
      }
    }

    const topKeywords = Object.entries(wordFreq)
      .map(([word, count]) => ({
        word,
        count,
        density: Math.round((count / (wordCount || 1)) * 1000) / 10,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Bigrams
    const bigramFreq: Record<string, number> = {};
    for (let i = 0; i < words.length - 1; i++) {
      const w1 = words[i];
      const w2 = words[i + 1];
      if (!STOP_WORDS.has(w1) && !STOP_WORDS.has(w2)) {
        const phrase = `${w1} ${w2}`;
        bigramFreq[phrase] = (bigramFreq[phrase] || 0) + 1;
      }
    }
    const bigrams = Object.entries(bigramFreq)
      .map(([phrase, count]) => ({ phrase, count }))
      .filter(b => b.count > 1)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Trigrams
    const trigramFreq: Record<string, number> = {};
    for (let i = 0; i < words.length - 2; i++) {
      const w1 = words[i];
      const w2 = words[i + 1];
      const w3 = words[i + 2];
      if (!STOP_WORDS.has(w1) && !STOP_WORDS.has(w3)) {
        const phrase = `${w1} ${w2} ${w3}`;
        trigramFreq[phrase] = (trigramFreq[phrase] || 0) + 1;
      }
    }
    const trigrams = Object.entries(trigramFreq)
      .map(([phrase, count]) => ({ phrase, count }))
      .filter(t => t.count > 1)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Content Hash for duplicate detection
    const normalizedContent = words.slice(0, 500).join(' ');
    const contentHash = crypto.createHash('sha256').update(normalizedContent).digest('hex');

    return {
      wordCount,
      textToHtmlRatio,
      readingEaseScore,
      isThinContent,
      topKeywords,
      bigrams,
      trigrams,
      contentHash,
    };
  }

  private static countSyllables(word: string): number {
    word = word.toLowerCase();
    if (word.length <= 3) return 1;
    word = word.replace(/(?:[^laeiouy]|ed|es|e)$/, '');
    word = word.replace(/^y/, '');
    const matches = word.match(/[aeiouy]{1,2}/g);
    return matches ? matches.length : 1;
  }
}
