import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer';

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url) {
      return NextResponse.json({ success: false, error: 'URL is required' }, { status: 400 });
    }

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
    if (process.env.USER_AGENT) {
      await page.setUserAgent(process.env.USER_AGENT);
    }
    await page.goto(url, { waitUntil: 'networkidle2', timeout: Number(process.env.CONVERT_NAV_TIMEOUT_MS) || 10000 });
    const b64Raw = await page.screenshot({ type: 'png', fullPage: false, encoding: 'base64' });
    await browser.close();
    const b64 = `data:image/png;base64,${b64Raw}`;
    return NextResponse.json({ success: true, screenshot: b64 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message || 'Failed to capture screenshot' }, { status: 500 });
  }
}
