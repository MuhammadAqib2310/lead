"""
Export Service - CSV, Excel, JSON, PDF
"""
import csv
import json
import io
from typing import List
from reportlab.lib.pagesizes import letter, landscape
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib import colors
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment


COMPANY_FIELDS = [
    "id", "name", "website", "email", "phone", "linkedin",
    "city", "state", "country", "postal_code", "industry",
    "employee_count", "employee_range", "revenue_range",
    "description", "ai_lead_score", "buying_intent_score",
]


def companies_to_dicts(companies) -> List[dict]:
    result = []
    for c in companies:
        row = {f: getattr(c, f, None) for f in COMPANY_FIELDS}
        result.append(row)
    return result


def export_csv(companies) -> bytes:
    data = companies_to_dicts(companies)
    output = io.StringIO()
    if not data:
        return b""
    writer = csv.DictWriter(output, fieldnames=COMPANY_FIELDS)
    writer.writeheader()
    writer.writerows(data)
    return output.getvalue().encode("utf-8")


def export_json(companies) -> bytes:
    data = companies_to_dicts(companies)
    return json.dumps(data, default=str, indent=2).encode("utf-8")


def export_excel(companies) -> bytes:
    data = companies_to_dicts(companies)
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Leads"

    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="3B82F6", end_color="3B82F6", fill_type="solid")

    # Headers
    for col_idx, field in enumerate(COMPANY_FIELDS, start=1):
        cell = ws.cell(row=1, column=col_idx, value=field.replace("_", " ").title())
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")

    # Data rows
    for row_idx, row in enumerate(data, start=2):
        for col_idx, field in enumerate(COMPANY_FIELDS, start=1):
            ws.cell(row=row_idx, column=col_idx, value=row.get(field))

    # Auto-width
    for col in ws.columns:
        max_len = max((len(str(cell.value or "")) for cell in col), default=10)
        ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 40)

    output = io.BytesIO()
    wb.save(output)
    return output.getvalue()


def export_pdf(companies) -> bytes:
    data = companies_to_dicts(companies)
    output = io.BytesIO()
    doc = SimpleDocTemplate(output, pagesize=landscape(letter))
    styles = getSampleStyleSheet()
    elements = []

    elements.append(Paragraph("LeadGen SaaS - Exported Leads", styles["Title"]))
    elements.append(Spacer(1, 12))

    visible_fields = ["name", "email", "phone", "city", "country", "industry",
                      "employee_range", "revenue_range", "ai_lead_score"]
    headers = [f.replace("_", " ").title() for f in visible_fields]
    table_data = [headers]

    for row in data:
        table_data.append([str(row.get(f) or "") for f in visible_fields])

    t = Table(table_data, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#3B82F6")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F1F5F9")]),
        ("FONTSIZE", (0, 1), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]))
    elements.append(t)
    doc.build(elements)
    return output.getvalue()
