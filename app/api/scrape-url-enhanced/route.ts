import { NextRequest, NextResponse } from 'next/server';

function sanitizeQuotes(text: string): string {
  return text
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u00AB\u00BB]/g, '"')
    .replace(/[\u2039\u203A]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2026]/g, '...')
    .replace(/[\u00A0]/g, ' ');
}

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    if (!url) {
      return NextResponse.json({ success: false, error: 'URL is required' }, { status: 400 });
    }

    // Fetch HTML directly (no third‑party scraping services)
    const res = await fetch(url, { headers: { 'User-Agent': process.env.USER_AGENT || 'OpenLovableBot/1.0' } });
    if (!res.ok) {
      throw new Error(`Fetch failed: ${res.status} ${res.statusText}`);
    }
    const html = await res.text();

    // Minimal metadata extraction
    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const title = titleMatch ? sanitizeQuotes(titleMatch[1].trim()) : '';
    const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i) || html.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
    const description = descMatch ? sanitizeQuotes(descMatch[1].trim()) : '';

    const formattedContent = `Title: ${title}\nDescription: ${description}\nURL: ${url}\n\nHTML:\n${html}`;

    return NextResponse.json({
      success: true,
      url,
      content: formattedContent,
      screenshot: null,
      structured: {
        title,
        description,
        content: '',
        url,
        screenshot: null
      },
      metadata: {
        scraper: 'native-fetch',
        timestamp: new Date().toISOString(),
        contentLength: formattedContent.length
      },
      message: 'Fetched page HTML without external scraping services'
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
