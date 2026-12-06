"""Append $GHOSTLHQ CA / links page to frontend/public/litepaper.pdf."""
from pathlib import Path

import fitz

SRC = Path(__file__).resolve().parents[1] / "frontend" / "public" / "litepaper.pdf"


def main() -> None:
  doc = fitz.open(SRC)
  # Replace prior token addendum page if present.
  while doc.page_count > 0 and "iViPLHa1g7CLPUEZpVgKmWNwXpQFgwKfknzY5GYpump" in doc[-1].get_text():
    doc.delete_page(-1)

  page = doc.new_page(width=doc[0].rect.width, height=doc[0].rect.height)
  w, h = page.rect.width, page.rect.height
  margin = 54

  title = "12. Token ($GHOSTLHQ)"
  body = """Ticker: GHOSTLHQ
Mint (CA): iViPLHa1g7CLPUEZpVgKmWNwXpQFgwKfknzY5GYpump
Pair: EtfHb9q4gnnj2ue9RKaGBUmeQEnxSeeEZL2tRX4SZmHD

Buy / trade
- Pump.fun: https://pump.fun/coin/iViPLHa1g7CLPUEZpVgKmWNwXpQFgwKfknzY5GYpump
- DexScreener: https://dexscreener.com/solana/EtfHb9q4gnnj2ue9RKaGBUmeQEnxSeeEZL2tRX4SZmHD
- Solscan: https://solscan.io/token/iViPLHa1g7CLPUEZpVgKmWNwXpQFgwKfknzY5GYpump

Utility (planned)
- Term-lock staking once staking contracts ship.
- Gas notes and staking remain separate: gas credits sponsor Solana fees; staking is a treasury lock for term yield.

Site: https://ghostlabshq.xyz/stake
"""

  page.insert_textbox(
    fitz.Rect(margin, margin, w - margin, margin + 36),
    title,
    fontsize=16,
    fontname="helv",
    color=(0.05, 0.05, 0.05),
  )
  page.insert_textbox(
    fitz.Rect(margin, margin + 48, w - margin, h - margin),
    body,
    fontsize=10.5,
    fontname="helv",
    color=(0.12, 0.12, 0.12),
    align=fitz.TEXT_ALIGN_LEFT,
  )
  page.insert_text(
    (margin, h - 28),
    "Ghost Labs · litepaper addendum · token CA live",
    fontsize=8,
    fontname="helv",
    color=(0.35, 0.35, 0.35),
  )

  out = SRC.with_suffix(".token.pdf")
  doc.save(out)
  doc.close()
  out.replace(SRC)
  print("wrote", SRC, "pages", fitz.open(SRC).page_count)


if __name__ == "__main__":
  main()
