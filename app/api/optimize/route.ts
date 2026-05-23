import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { ticker, strike, callPremium, putPremium, currentIV } = body;
    const totalCost = (parseFloat(callPremium) + parseFloat(putPremium)).toFixed(2);

    // 1. Structure the prompt to explicitly optimize for POP
    const prompt = `
      You are an expert quantitative options analyst. The user is currently looking at a Long Straddle trade, which typically has a low probability of profit (POP) due to the high upfront debit and required underlying movement.
      
      Original Trade Data for ${ticker}:
      - Original Strike: $${strike}
      - Total Premium Paid (Max Risk): $${totalCost}
      - Current Implied Volatility: ${(parseFloat(currentIV) * 100).toFixed(1)}%
      
      Your goal is to suggest ONE alternative options strategy that significantly increases the mathematical Probability of Profit (POP). Depending on the IV, you might suggest an Iron Condor, an Iron Butterfly, or converting to a Vertical Spread.
      
      Respond strictly in JSON format with no markdown, backticks, or extra text. It must be a raw, parseable JSON object using exactly these keys:
      {
        "recommended_strategy": "(String) Name of the new strategy (e.g., Iron Condor)",
        "suggested_strikes": "(String) E.g., Buy $140 Put, Sell $145 Put, Sell $155 Call, Buy $160 Call",
        "cost_profile": "(String) E.g., $150 Credit Received",
        "why_it_increases_pop": "(String) A 2-sentence plain-English explanation of how this mathematically improves the probability of profit compared to the original Long Straddle."
      }
    `;

    // 2. Query the Hugging Face Router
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
          messages: [
            { "role": "user", "content": prompt }
          ],
          max_tokens: 300,
          temperature: 0.2, // Keep it low for logical consistency
        }),
      }
    );

    if (!hfResponse.ok) {
      return NextResponse.json({ error: "AI Network Failure" }, { status: hfResponse.status });
    }

    const hfData = await hfResponse.json();
    const responseText = hfData.choices[0].message.content.trim();
    const cleanJsonText = responseText.replace(/```json|```/g, '').trim();
    
    const aiOptimization = JSON.parse(cleanJsonText);
    return NextResponse.json(aiOptimization);

  } catch (error) {
    console.error("Optimization Pipeline Error:", error);
    return NextResponse.json({ error: "Internal Server Processing Error" }, { status: 500 });
  }
}