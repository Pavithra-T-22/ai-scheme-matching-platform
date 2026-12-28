"""PDF validation, text extraction, cleaning and chunking helpers."""

from __future__ import annotations

import io
import re
import unicodedata
from typing import Any

from pypdf import PdfReader

ALLOWED_MIME_TYPES = {"application/pdf", "application/octet-stream"}
CONTROL_CHARACTERS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
WHITESPACE = re.compile(r"\s+")
FINANCIAL_TABLE_ROW_PREFIX = "FINANCIAL SCHEME TABLE ROW"


class PdfValidationError(ValueError):
    """Raised when an uploaded file is not a usable text PDF."""


def clean_text(text: str) -> str:
    text = unicodedata.normalize("NFKC", text or "")
    text = text.replace("\u00ad", "")
    # Join words split with a hyphen at the end of a line.
    text = re.sub(r"(?<=\w)-\s*\n\s*(?=\w)", "", text)
    text = CONTROL_CHARACTERS.sub(" ", text)
    return WHITESPACE.sub(" ", text).strip()


def validate_pdf_bytes(
    pdf_bytes: bytes,
    max_bytes: int,
) -> None:
    if not pdf_bytes:
        raise PdfValidationError("The uploaded file is empty.")
    if len(pdf_bytes) > max_bytes:
        raise PdfValidationError("The PDF file is larger than the allowed limit.")
    if b"%PDF-" not in pdf_bytes[:1024]:
        raise PdfValidationError("The uploaded file is not a valid PDF.")


def _normalize_table_text(value: str) -> str:
    value = unicodedata.normalize("NFKC", value or "")
    value = re.sub(r"[\ue000-\uf8ff]", " ", value)
    value = WHITESPACE.sub(" ", value).strip()
    return re.sub(r"\s+([.,;])", r"\1", value)


def extract_financial_scheme_rows(raw_text: str) -> list[str]:
    """Turn the NSFDC scheme table into rows that repeat their column headings.

    The PDF places column headings in one group of merged cells and row values in
    another. Plain text extraction loses that relationship. These labelled rows
    use only exact values and headings from the page text. If the page does not
    match the expected table layout, no rows are returned and normal extraction
    continues unchanged.
    """
    flat = _normalize_table_text(raw_text)
    required = (
        "Interest Rate p.a. for",
        "CAs",
        "Beneficiary",
        "Repayment Period",
        "Moratorium Period",
        "SCHEMES TO BE IMPLEMENTED THROUGH SCAs / PSBs / RRBs",
        "SCHEME TO BE IMPLEMENTED THROUGH NBFC-MFIs",
        "SCHEME TO BE IMPLEMENTED THROUGH CO-OPERATIVE SOCIETIES / CO-OPERATIVE BANKS",
    )
    if not all(token in flat for token in required):
        return []

    channel_sca = "SCHEMES TO BE IMPLEMENTED THROUGH SCAs / PSBs / RRBs"
    channel_nbfc = "SCHEME TO BE IMPLEMENTED THROUGH NBFC-MFIs"
    channel_coop = (
        "SCHEME TO BE IMPLEMENTED THROUGH CO-OPERATIVE SOCIETIES / "
        "CO-OPERATIVE BANKS"
    )
    start = flat.find(channel_sca)
    nbfc_start = flat.find(channel_nbfc, start)
    coop_start = flat.find(channel_coop, nbfc_start)
    if not (0 <= start < nbfc_start < coop_start):
        return []
    sca_segment = flat[start:nbfc_start]
    nbfc_segment = flat[nbfc_start:coop_start]
    coop_segment = flat[coop_start:]

    def label_row(
        scheme: str,
        channel: str,
        project_cost: str,
        max_loan: str,
        ca_rate: str,
        beneficiary_rate: str,
        repayment: str,
        moratorium: str,
    ) -> str:
        return (
            f"{FINANCIAL_TABLE_ROW_PREFIX} — Scheme: {scheme}; "
            f"Channel group: {channel}; "
            f"Project Cost: {project_cost}; "
            f"Maximum Loan limit up to 90% of Project Cost: {max_loan}; "
            f"Interest Rate p.a. for CAs (Channel Agency): {ca_rate}; "
            f"Interest Rate p.a. for Beneficiary: {beneficiary_rate}; "
            f"Repayment Period: {repayment}; "
            f"Moratorium Period: {moratorium}."
        )

    rows: list[str] = []
    mfs = re.search(
        r"Micro\s+Finance\s+Scheme\s+"
        r"(Up\s+to\s+Rs\.?\s*1\.40\s*lakh)\s+"
        r"(Up\s+to\s+Rs\.?\s*1\.25\s*lakh)\s+"
        r"([\d.]+%)\s+([\d.]+%)\s+"
        r"(Within\s+3\s+years)\s+(3\s+months)",
        sca_segment,
        flags=re.IGNORECASE,
    )
    if mfs:
        rows.append(label_row("Micro Finance Scheme", channel_sca, *mfs.groups()))

    tl = re.search(
        r"Term\s+Loan\s+"
        r"(>\s*Rs\.?\s*1\.40\s*lakh\s*&\s*upto\s*Rs\.?\s*50\.00\s*lakh)\s+"
        r"(>\s*Rs\.?\s*1\.25\s*lakh\s*&\s*upto\s*Rs\.?\s*45\.00\s*lakh)\s+"
        r"([\d.]+%)\s+([\d.]+%)\s+"
        r"(Within\s+7\s+years)\s+"
        r"(6\s+months\s+except\s+for\s+plantation\s+and\s+construction\s+"
        r"activities\s+for\s+which\s+it\s+will\s+be\s+12\s+months)",
        sca_segment,
        flags=re.IGNORECASE,
    )
    if tl:
        rows.append(label_row("Term Loan", channel_sca, *tl.groups()))

    els = re.search(
        r"Educational\s+Loan\s+Scheme\s+\(ELS\)\s+"
        r"(Education\s+Loan\s+Scheme\s*\(Domestic\s*&\s*Abroad\).*?whichever\s+is\s+less)\s+"
        r"([\d.]+%)\s+([\d.]+%)\s+"
        r"(.*?)\s+Course\s+period\s+plus\s+01\s+year,\s+where\s+repayment\s+has\s+not\s+"
        r"started\.?\s+"
        r"(Upto\s+6\s+months,\s+where\s+loan\s+disbursed\s+and\s+repayment\s+started\.?)",
        sca_segment,
        flags=re.IGNORECASE,
    )
    if els:
        merged_cost, ca_rate, beneficiary_rate, repayment, moratorium = els.groups()
        rows.append(
            f"{FINANCIAL_TABLE_ROW_PREFIX} — Scheme: Educational Loan Scheme (ELS); "
            f"Channel group: {channel_sca}; "
            "Project Cost and Maximum Loan limit up to 90% of Project Cost "
            f"(merged cell in source): {merged_cost}; "
            f"Interest Rate p.a. for CAs (Channel Agency): {ca_rate}; "
            f"Interest Rate p.a. for Beneficiary: {beneficiary_rate}; "
            f"Repayment Period: {repayment}; "
            "Moratorium Period: Course period plus 01 year, where repayment has not "
            f"started; {moratorium.rstrip('.')}."
        )

    amy = re.search(
        r"Aajeevika\s+Microfinance\s+Yojana\s*\(AMY\)\s+"
        r"(Up\s+to\s+Rs\.?\s*1\.40\s*lakh)\s+"
        r"(Rs\.?\s*1\.25\s*lakh)\s+"
        r"([\d.]+%)\s+([\d.]+%)\s+"
        r"(Within\s+3\s+Years)\s+(3\s+months)",
        nbfc_segment,
        flags=re.IGNORECASE,
    )
    if amy:
        rows.append(label_row("Aajeevika Microfinance Yojana (AMY)", channel_nbfc, *amy.groups()))

    uny = re.search(
        r"Udyam\s+Nidhi\s+Yojana\s*\(UNY\)\s+"
        r"(Upto\s+Rs\.?\s*5\.00\s*lakh)\s+"
        r"(Rs\.?\s*4\.50\s*lakh)\s+"
        r"([\d.]+%)\s+([\d.]+%)\s+"
        r"(Within\s+5\s+Years)\s*(3\.?\s*Months)",
        coop_segment,
        flags=re.IGNORECASE,
    )
    if uny:
        rows.append(label_row("Udyam Nidhi Yojana (UNY)", channel_coop, *uny.groups()))

    if len(rows) != 5:
        return []
    return rows


def extract_pdf_pages(pdf_bytes: bytes, max_pages: int = 200) -> list[dict[str, Any]]:
    """Return cleaned text for each page that has readable text."""
    try:
        reader = PdfReader(io.BytesIO(pdf_bytes), strict=False)
    except Exception as exc:  # pypdf raises several exception types.
        raise PdfValidationError("The PDF file could not be read.") from exc

    if getattr(reader, "is_encrypted", False):
        raise PdfValidationError("Password-protected PDFs are not supported.")

    try:
        page_count = len(reader.pages)
    except Exception as exc:
        raise PdfValidationError("The PDF file could not be read.") from exc

    if page_count == 0:
        raise PdfValidationError("The PDF file has no pages.")
    if page_count > max_pages:
        raise PdfValidationError(
            f"The PDF has more than {max_pages} pages and was not processed."
        )

    pages: list[dict[str, Any]] = []
    for index, page in enumerate(reader.pages):
        try:
            raw_text = page.extract_text() or ""
        except Exception:
            raw_text = ""
        cleaned = clean_text(raw_text)
        if cleaned:
            entry: dict[str, Any] = {"page": index + 1, "text": cleaned}
            table_rows = extract_financial_scheme_rows(raw_text)
            if table_rows:
                entry["financial_table_rows"] = table_rows
            pages.append(entry)

    if not pages:
        raise PdfValidationError(
            "This PDF has no extractable text. Scanned image PDFs are not supported."
        )

    return pages


def chunk_text(text: str, chunk_size: int = 1100, overlap: int = 180) -> list[str]:
    if not text:
        return []
    text = text.strip()
    if len(text) <= chunk_size:
        return [text]

    overlap = max(0, min(overlap, chunk_size - 1))
    chunks: list[str] = []
    start = 0
    text_length = len(text)

    while start < text_length:
        hard_end = min(start + chunk_size, text_length)
        end = hard_end

        if hard_end < text_length:
            window = text[start:hard_end]
            # Prefer to stop at a sentence or word boundary.
            cut = max(window.rfind(". "), window.rfind("? "), window.rfind("! "))
            if cut >= int(chunk_size * 0.55):
                end = start + cut + 1
            else:
                space = window.rfind(" ")
                if space >= int(chunk_size * 0.6):
                    end = start + space

        piece = text[start:end].strip()
        if piece:
            chunks.append(piece)

        if end >= text_length:
            break

        next_start = max(end - overlap, start + 1)
        # Do not start the next chunk in the middle of a word when possible.
        if next_start > 0 and text[next_start - 1] != " ":
            space = text.find(" ", next_start, min(next_start + 40, text_length))
            if space != -1:
                next_start = space + 1
        start = next_start

    return chunks


def build_chunks(
    pages: list[dict[str, Any]],
    chunk_size: int = 1100,
    overlap: int = 180,
) -> list[dict[str, Any]]:
    chunks: list[dict[str, Any]] = []
    chunk_index = 0

    for page in pages:
        # Keep each financial table row as its own chunk so column headings stay
        # attached to their values even when the body text is split.
        for row in page.get("financial_table_rows", []):
            chunks.append(
                {
                    "page": page["page"],
                    "chunk_index": chunk_index,
                    "text": row,
                }
            )
            chunk_index += 1
        for piece in chunk_text(page["text"], chunk_size=chunk_size, overlap=overlap):
            chunks.append(
                {
                    "page": page["page"],
                    "chunk_index": chunk_index,
                    "text": piece,
                }
            )
            chunk_index += 1

    return chunks
