import { NextRequest, NextResponse } from 'next/server';

// Stubbed search endpoint: returns no results (no third‑party search).
export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }
    return NextResponse.json({ results: [] });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to perform search' }, { status: 500 });
  }
}
