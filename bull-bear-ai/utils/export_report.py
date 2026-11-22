"""PDF report (reportlab): overview, metrics, SEC references, Bull/Bear arguments, Judge evaluation, verdict."""
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from utils.helpers import fmt_money

_SS = getSampleStyleSheet()
H1 = ParagraphStyle("h1", parent=_SS["Title"], fontSize=20, textColor=colors.HexColor("#111827"))
H2 = ParagraphStyle("h2", parent=_SS["Heading2"], textColor=colors.HexColor("#1D4ED8"), spaceBefore=10)
B = ParagraphStyle("b", parent=_SS["BodyText"], fontSize=9.5, leading=13)
SM = ParagraphStyle("sm", parent=B, fontSize=8, leading=10, textColor=colors.HexColor("#475569"))


def _t(s) -> str:
    return escape(str(s if s is not None else "")).encode("latin-1", "replace").decode("latin-1")


def P(s, st=B):
    return Paragraph(_t(s), st)


def _args(side_name, side):
    out = [P(f"{side_name} - opening", H2), P(side.get("opening_statement"))]
    for a in side.get("key_arguments", []):
        link = a.get("source", {})
        ref = (f'<link href="{escape(link["url"])}" color="blue">{_t(link["source_id"])}</link>'
               if link.get("verified") and link.get("url") else "UNVERIFIED source")
        out += [Paragraph(f"<b>{_t(a['title'])}</b> (confidence {a['confidence']}%)", B), P(a["argument"]),
                Paragraph(f"<i>Evidence:</i> {_t(a['evidence'])} - Source: {ref}", SM), Spacer(1, 4)]
    out += [P("Closing: " + side.get("closing_statement", ""))]
    return out


def build_pdf(result: dict) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=letter, leftMargin=.75 * inch, rightMargin=.75 * inch, topMargin=.7 * inch, bottomMargin=.7 * inch,
                            title=f'{result["ticker"]} Bull vs Bear AI report')
    co, j = result["company"], result["judge"]
    mk = co.get("market") or {}
    s = [P("BULL vs BEAR AI - Debate Report", H1),
         P(f'{co["company_name"]} ({co["ticker"]}) | CIK {co["cik"]:010d} | {co.get("exchange") or "n/a"} | {co.get("sector") or "n/a"}'),
         P(f'Debate: {result["mode"]} | Generated {result["created_at"]} | Model {result.get("model", "n/a")}', SM),
         P("Company overview", H2),
         P(f'Price: {mk.get("price", "n/a")} {mk.get("currency", "")} (as of {mk.get("as_of", "n/a")}); market cap {fmt_money(mk.get("market_cap"))}; '
           f'P/E {mk.get("pe_ratio") if mk.get("pe_ratio") is not None else "n/a"}. {mk.get("note", "Market data unavailable.")}')]
    rows = [["Metric", "Value", "Period end", "Form", "Source"]]
    for m in co["metrics"]:
        if m["scope"] == "Quarter (10-Q)":
            continue
        rows.append([P(m["label"], SM), P(fmt_money(m["value"], m["unit"]) if m["available"] else "Unavailable", SM),
                     P(m.get("period_end") or "-", SM), P(m.get("form") or "-", SM), P(m.get("accession") or "-", SM)])
    t = Table(rows, colWidths=[1.8 * inch, 1.1 * inch, 1 * inch, .7 * inch, 1.9 * inch], repeatRows=1)
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E2E8F0")), ("GRID", (0, 0), (-1, -1), .3, colors.grey),
                           ("FONTSIZE", (0, 0), (-1, -1), 8), ("VALIGN", (0, 0), (-1, -1), "TOP")]))
    s += [P("Financial metrics (SEC XBRL)", H2), t, P("SEC filing references", H2)]
    for f in co["filings"]:
        s.append(Paragraph(f'{_t(f["form"])} filed {_t(f["filed"])} (period {_t(f["report_date"] or "n/a")}) - '
                           f'<link href="{escape(f["url"])}" color="blue">{_t(f["accession"])}</link>', SM))
    s += _args("BULL", result["bull"]) + _args("BEAR", result["bear"])
    s += [P("Judge evaluation", H2), P(f'Scores - Bull {j["bull_score"]}/100, Bear {j["bear_score"]}/100. Winner: {j["winner"]}'),
          P("Bull feedback: " + j["bull_feedback"]), P("Bear feedback: " + j["bear_feedback"]),
          P("Evidence comparison: " + j["evidence_comparison"]), P("Reasoning: " + j["reasoning"]),
          P("Final verdict", H2), P(j["final_verdict"]),
          P("Key risks: " + "; ".join(j["key_risks"])), P("Limitations: " + "; ".join(j["limitations"])),
          Spacer(1, 10), P("Disclaimer: " + result["disclaimer"], SM)]
    doc.build(s)
    return buf.getvalue()
