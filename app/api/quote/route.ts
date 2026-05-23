import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  try {
    // 1. Grab the ticker from the URL parameters
    const { searchParams } = new URL(req.url);
    const ticker = searchParams.get('ticker');

    if (!ticker) {
      return NextResponse.json({ error: "Ticker symbol is required" }, { status: 400 });
    }

    // 2. Fetch live market data from Yahoo Finance's free public chart API
    const response = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${ticker.toUpperCase()}?interval=1d&range=1d`,
      { cache: 'no-store' } // Ensure we get the live price, not a cached version
    );

    if (!response.ok) {
      throw new Error("Failed to fetch from market data provider");
    }

    const data = await response.json();

    // 3. Check if the ticker actually exists
    if (!data.chart.result || data.chart.result.length === 0) {
      return NextResponse.json({ error: "Invalid ticker symbol" }, { status: 404 });
    }

    // 4. Extract the exact current market price
    const currentPrice = data.chart.result[0].meta.regularMarketPrice;

    return NextResponse.json({ currentPrice });

  } catch (error) {
    console.error("Market Data Error:", error);
    return NextResponse.json({ error: "Failed to retrieve live market data" }, { status: 500 });
  }
}