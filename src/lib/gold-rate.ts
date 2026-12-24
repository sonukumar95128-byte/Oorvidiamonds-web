// International gold spot price (USD/troy oz) converted to INR/gram for 22kt gold.
// Both upstream responses are cached for an hour, so every caller in that window
// sees the same rate.
export async function fetchLiveGoldRate22(): Promise<number | null> {
  try {
    // goldprice.org's public feed requires browser-like headers, otherwise returns 403
    const goldRes = await fetch("https://data-asg.goldprice.org/dbXRates/USD", {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        Referer: "https://goldprice.org/",
      },
      next: { revalidate: 3600 },
    });
    if (!goldRes.ok) throw new Error("Gold price fetch failed");
    const usdPerTroyOz: number | undefined = (await goldRes.json()).items?.[0]?.xauPrice;
    if (!usdPerTroyOz) throw new Error("Invalid gold price response");

    const fxRes = await fetch("https://open.er-api.com/v6/latest/USD", { next: { revalidate: 3600 } });
    if (!fxRes.ok) throw new Error("Exchange rate fetch failed");
    const inrPerUsd: number | undefined = (await fxRes.json()).rates?.INR;
    if (!inrPerUsd) throw new Error("Invalid exchange rate response");

    // 1 troy oz = 31.1035 grams; 22kt purity = 22/24 = 0.9167
    return Math.round(((usdPerTroyOz * inrPerUsd) / 31.1035) * 0.9167);
  } catch (err) {
    console.error("Gold rate fetch error:", err);
    return null;
  }
}
