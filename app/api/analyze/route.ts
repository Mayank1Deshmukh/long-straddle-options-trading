import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { ticker, currentIV, historicalVolatility, daysToExpiry, upcomingEarnings, currentStockPrice } = body;

    console.log("📊 Received inputs:", { ticker, currentStockPrice, currentIV, historicalVolatility, daysToExpiry, upcomingEarnings });

    const prompt = `
      You are an expert quantitative options analyst. I will provide you with data for a potential Long Straddle trade.
      Evaluate the trade based on the Volatility Edge (Implied Volatility vs Historical Volatility) and earnings proximity.
      
      Data for ${ticker}:
      - Current Stock Price: $${currentStockPrice}
      - Current Implied Volatility (IV): ${(currentIV * 100).toFixed(1)}%
      - 52-Week Historical Volatility (HV): ${(historicalVolatility * 100).toFixed(1)}%
      - Days to Expiry: ${daysToExpiry}
      - Upcoming Earnings within Expiry: ${upcomingEarnings ? 'Yes' : 'No'}

      Respond strictly in JSON format with the following keys. Do not include any markdown formatting, backticks, or conversational text before/after the JSON. It must be a raw, parseable JSON object:
      {
        "score": (integer 0-100, higher is better for a long straddle),
        "volatility_edge": (float, current IV subtracted from HV),
        "explanation": (A 2-sentence plain-English explanation for a beginner on why this scored what it did)
      }
    `;

    const hfResponse = await fetch(
      "https://router.huggingface.co/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "meta-llama/Meta-Llama-3-8B-Instruct",
          messages: [{ role: "user", content: prompt }],
          max_tokens: 250,
          temperature: 0.1,
        }),
      }
    );

    if (!hfResponse.ok) {
      const errText = await hfResponse.text();
      console.error("Hugging Face Router Engine error:", errText);
      return NextResponse.json({ error: `AI Network Failure: ${hfResponse.statusText}` }, { status: hfResponse.status });
    }

    const hfData = await hfResponse.json();
    const responseText = hfData.choices[0].message.content.trim();
    const cleanJsonText = responseText.replace(/```json|```/g, '').trim();
    const aiAnalysis = JSON.parse(cleanJsonText);

    return NextResponse.json(aiAnalysis);

  } catch (error) {
    console.error("API Pipeline Error:", error);
    return NextResponse.json({ error: "Internal Server Processing Error" }, { status: 500 });
  }
}