"""Backend tests for PDF ingestion, RAG retrieval, Gemini calls, languages and security.

The Gemini API is replaced by a local HTTP stub. No real Gemini request is
made by these tests. The tests use a temporary ChromaDB directory and a
synthetic fixture PDF with no real scheme facts or amounts.
"""

from __future__ import annotations

import hashlib
import io
import json
import math
import re
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from app import create_app
from app.services.admin_auth import AdminAuthError, SupabaseAdminVerifier
from app.services.gemini import GeminiClient, GeminiError
from app.services.pdf_ingest import (
    PdfValidationError,
    build_chunks,
    chunk_text,
    clean_text,
    extract_financial_scheme_rows,
    extract_pdf_pages,
)
from app.services.rag import (
    INCOME_LIMIT_ANSWERS,
    OFFICIAL_WEB_SOURCES,
    aggregate_sources,
    build_income_limit_answer,
    build_retrieval_query,
    build_uny_rate_answer,
    format_sources_footer,
    mentions_outdated_income_limit,
    sanitize_citations,
    uny_rate_channel,
)
from app.services.vector_store import VectorStore

TEST_KEY = "test-gemini-key-not-real"
OFFICIAL_URL = "https://www.myscheme.gov.in/"
DOCUMENT_NAME = "Synthetic RAG Test PDF Fixture"
SCHEME_NAME = "Synthetic RAG Test Scheme Fixture"

KEYWORDS = {
    "document": ("document", "ஆவண", "दस्तावेज़", "दस्तावेज"),
    "eligibility": ("eligib", "தகுதி", "पात्रता"),
    "loan": ("loan", "கடன்", "ऋण"),
    "repayment": ("repay", "திருப்பிச்", "पुनर्भुगतान"),
    "interest": ("interest", "வட்டி", "ब्याज"),
    "income": ("income", "வருமான", "आय"),
    "business": ("business", "தொழில்", "व्यवसाय"),
    "scheme": ("scheme", "திட்ட", "योजना"),
}


def stub_embedding(text: str, dimensions: int = 16) -> list[float]:
    lower = (text or "").lower()
    words = re.findall(r"[a-z0-9]+", lower)
    vector = [0.0] * dimensions
    keyword_count = min(8, dimensions)

    for index, aliases in enumerate(list(KEYWORDS.values())[:keyword_count]):
        score = 0.0
        for alias in aliases:
            if alias in lower:
                score += 1.0
        vector[index] = score

    for word in words:
        digest = hashlib.md5(word.encode("utf-8")).hexdigest()
        bucket = 8 + (int(digest[:8], 16) % max(1, dimensions - 9))
        if 8 <= bucket < dimensions - 1:
            vector[bucket] += 0.01

    norm = math.sqrt(sum(value * value for value in vector))
    if norm == 0:
        vector[dimensions - 1] = 1.0
        norm = 1.0
    return [round(value / norm, 6) for value in vector]


class StubGeminiHandler(BaseHTTPRequestHandler):
    server_version = "GeminiStub/1.0"
    prompts: list[str] = []
    generate_calls = 0
    embedding_calls = 0

    def log_message(self, format, *args):  # noqa: A002
        return

    def _send(self, status: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):  # noqa: N802
        length = int(self.headers.get("Content-Length", "0") or 0)
        raw = self.rfile.read(length) if length else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8"))
        except ValueError:
            payload = {}

        if self.headers.get("x-goog-api-key") != TEST_KEY:
            self._send(401, {"error": {"message": "bad key"}})
            return

        if self.path.endswith(":embedContent"):
            StubGeminiHandler.embedding_calls += 1
            text = payload.get("content", {}).get("parts", [{}])[0].get("text", "")
            dims = int(payload.get("outputDimensionality", 16))
            self._send(200, {"embedding": {"values": stub_embedding(text, dims)}})
            return

        if self.path.endswith(":batchEmbedContents"):
            StubGeminiHandler.embedding_calls += 1
            embeddings = []
            for item in payload.get("requests", []):
                text = item.get("content", {}).get("parts", [{}])[0].get("text", "")
                dims = int(item.get("outputDimensionality", 16))
                embeddings.append({"values": stub_embedding(text, dims)})
            self._send(200, {"embeddings": embeddings})
            return

        if self.path.endswith(":generateContent"):
            StubGeminiHandler.generate_calls += 1
            user_prompt = ""
            contents = payload.get("contents") or []
            if contents:
                user_prompt = "".join(
                    part.get("text", "")
                    for part in contents[0].get("parts", [])
                    if isinstance(part, dict)
                )
            StubGeminiHandler.prompts.append(user_prompt)
            system_prompt = (
                payload.get("systemInstruction", {}).get("parts", [{}])[0].get("text", "")
            )

            if "Answer in Tamil only" in user_prompt:
                reply = "தமிழ் பதில்: ஆவணங்கள் தேவை [1]."
            elif "Answer in Hindi only" in user_prompt:
                reply = "हिंदी उत्तर: दस्तावेज़ आवश्यक हैं [1]।"
            else:
                reply = "English answer: the required documents are listed [1]."
            if "StartupGrowth" not in system_prompt:
                reply += " (system prompt missing)"
            self._send(
                200,
                {
                    "candidates": [
                        {"content": {"parts": [{"text": reply}]}}
                    ]
                },
            )
            return

        self._send(404, {"error": {"message": "not found"}})


class StubGeminiServer:
    def __init__(self):
        StubGeminiHandler.prompts = []
        StubGeminiHandler.generate_calls = 0
        StubGeminiHandler.embedding_calls = 0
        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), StubGeminiHandler)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)

    @property
    def base_url(self) -> str:
        host, port = self.httpd.server_address
        return f"http://{host}:{port}/v1beta"

    def start(self):
        self.thread.start()
        return self

    def stop(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        self.thread.join(timeout=5)


class FakeAdminVerifier:
    def verify(self, authorization_header):
        if authorization_header == "Bearer admin-token":
            return {"id": "admin-user-id", "role": "admin"}
        if authorization_header == "Bearer user-token":
            raise AdminAuthError(
                403,
                "admin_access_denied",
                "Administrator access is required to upload documents.",
            )
        raise AdminAuthError(
            401,
            "admin_auth_required",
            "Sign in as an administrator to upload documents.",
        )


def make_pdf(pages: list[str]) -> bytes:
    """Create a small valid PDF with selectable text for extraction tests."""

    def escape(text: str) -> str:
        return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    max_id = 3 + len(pages) * 2
    objects: dict[int, bytes] = {}
    page_ids = []
    next_id = 4

    for text in pages:
        page_id = next_id
        content_id = next_id + 1
        next_id += 2
        page_ids.append(page_id)
        objects[page_id] = (
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            f"/Resources << /Font << /F1 3 0 R >> >> "
            f"/Contents {content_id} 0 R >>"
        ).encode("ascii")
        stream = f"BT /F1 11 Tf 50 740 Td ({escape(text)}) Tj ET".encode("ascii")
        objects[content_id] = (
            f"<< /Length {len(stream)} >>\nstream\n".encode("ascii")
            + stream
            + b"\nendstream"
        )

    kids = " ".join(f"{page_id} 0 R" for page_id in page_ids)
    objects[1] = b"<< /Type /Catalog /Pages 2 0 R >>"
    objects[2] = (
        f"<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>"
    ).encode("ascii")
    objects[3] = b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"

    output = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0] * (max_id + 1)
    for object_id in range(1, max_id + 1):
        offsets[object_id] = len(output)
        output.extend(f"{object_id} 0 obj\n".encode("ascii"))
        output.extend(objects[object_id])
        output.extend(b"\nendobj\n")

    xref_offset = len(output)
    output.extend(f"xref\n0 {max_id + 1}\n".encode("ascii"))
    output.extend(b"0000000000 65535 f \n")
    for object_id in range(1, max_id + 1):
        output.extend(f"{offsets[object_id]:010d} 00000 n \n".encode("ascii"))
    output.extend(
        f"trailer\n<< /Size {max_id + 1} /Root 1 0 R >>\nstartxref\n{xref_offset}\n%%EOF\n".encode(
            "ascii"
        )
    )
    return bytes(output)


PAGE_ONE = (
    "Synthetic RAG test PDF for software tests only. This is not a government "
    "file and contains no real scheme details or amounts. "
    "Test keyword section: eligibility. "
    "Test keyword section: loan and interest. "
    "Test keyword section: repayment. "
    "Test keyword section: business and income. " * 5
)
PAGE_TWO = (
    "Synthetic RAG test PDF page two for software tests only. "
    "Required documents test list: identity proof, address proof, "
    "business plan and income certificate. "
    "Eligibility test words: Indian citizen and business. " * 4
)


class RagBackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.stub = StubGeminiServer().start()

    @classmethod
    def tearDownClass(cls):
        cls.stub.stop()

    def make_app(
        self,
        *,
        with_key: bool = True,
        temp_dir: str | None = None,
        overrides: dict | None = None,
    ):
        self._temp = tempfile.TemporaryDirectory()
        self.addCleanup(self._temp.cleanup)
        config = {
            "GEMINI_API_KEY": TEST_KEY if with_key else "",
            "GEMINI_MODEL": "gemini-3.5-flash-lite",
            "GEMINI_EMBEDDING_MODEL": "gemini-embedding-001",
            "GEMINI_EMBEDDING_DIMENSIONS": 16,
            "GEMINI_API_BASE_URL": self.stub.base_url,
            "GEMINI_TIMEOUT_SECONDS": 10,
            "CHROMA_DIR": temp_dir or self._temp.name,
            "CHROMA_COLLECTION": "test_verified_scheme_documents",
            "RAG_TOP_K": 4,
            "RAG_MIN_SIMILARITY": 0.2,
            "CHUNK_SIZE": 500,
            "CHUNK_OVERLAP": 80,
            "MAX_PDF_MB": 2,
            "MAX_PDF_PAGES": 20,
            "FRONTEND_ORIGINS": ["http://localhost:5173"],
            "RATE_LIMIT_ASK_PER_MINUTE": 20,
            "RATE_LIMIT_RETRIEVE_PER_MINUTE": 30,
            "RATE_LIMIT_WINDOW_SECONDS": 60,
            "TRUSTED_CLIENT_IP_HEADER": "",
        }
        if overrides:
            config.update(overrides)
        app = create_app(
            config,
            admin_verifier=FakeAdminVerifier(),
        )
        app.config["TESTING"] = True
        return app

    def upload_pdf(
        self, client, *, headers=None, pdf_bytes=None, metadata=None, filename="guidelines.pdf"
    ):
        data = {
            "document_name": DOCUMENT_NAME,
            "scheme_name": SCHEME_NAME,
            "source_title": "Official Test Guidelines",
            "official_source_url": OFFICIAL_URL,
            "verification_date": "2026-12-01",
            "language": "en",
        }
        if metadata:
            data.update(metadata)
        data["file"] = (
            io.BytesIO(pdf_bytes if pdf_bytes is not None else make_pdf([PAGE_ONE, PAGE_TWO])),
            filename,
        )
        return client.post(
            "/api/documents/upload",
            data=data,
            content_type="multipart/form-data",
            headers=headers or {},
        )

    def test_pdf_extraction_clean_and_chunking(self):
        pages = extract_pdf_pages(make_pdf([PAGE_ONE, PAGE_TWO]), max_pages=10)
        self.assertEqual([page["page"] for page in pages], [1, 2])
        self.assertIn("loan and interest", pages[0]["text"])
        self.assertIn("identity proof", pages[1]["text"])

        with self.assertRaises(PdfValidationError):
            extract_pdf_pages(b"not a pdf")
        with self.assertRaises(PdfValidationError):
            extract_pdf_pages(make_pdf(["   "]))

        chunks = build_chunks(pages, chunk_size=500, overlap=80)
        self.assertGreater(len(chunks), 2)
        self.assertEqual([chunk["chunk_index"] for chunk in chunks], list(range(len(chunks))))
        self.assertTrue(all(chunk["page"] in (1, 2) for chunk in chunks))
        self.assertTrue(all(len(chunk["text"]) <= 500 for chunk in chunks))

        cleaned = clean_text("income-\ncertificate\x00   needed")
        self.assertEqual(cleaned, "incomecertificate needed")

        single = chunk_text("Short text.", 500, 80)
        self.assertEqual(single, ["Short text."])

    def test_financial_table_rows_keep_headings_with_values(self):
        raw = (
            "Interest Rate p.a. for Repayment Period Moratorium Period CAs Beneficiary "
            "SCHEMES TO BE IMPLEMENTED THROUGH SCAs / PSBs / RRBs "
            "Micro Finance Scheme Up to Rs.1.40 lakh Up to Rs.1.25 lakh 2.5% 6.5% "
            "Within 3 years 3 months "
            "Term Loan >Rs.1.40 lakh & upto Rs.50.00 lakh >Rs.1.25 lakh & upto "
            "Rs.45.00 lakh 4% 8% Within 7 years 6 months except for plantation and "
            "construction activities for which it will be 12 months EDUCATION LOAN "
            "Educational Loan Scheme (ELS) Education Loan Scheme (Domestic & Abroad) "
            "Upto Rs. 40.00 Lakh or 90% of course fee, whichever is less 2.5% 6.5% "
            "Upto 12 years where repayment has not started. Upto 10 years, where loan "
            "disbursed and repayment started Course period plus 01 year, where repayment "
            "has not started. Upto 6 months, where loan disbursed and repayment started. "
            "SCHEME TO BE IMPLEMENTED THROUGH NBFC-MFIs Aajeevika Microfinance Yojana "
            "(AMY) Up to Rs.1.40 lakh Rs.1.25 lakh 5% 15% Within 3 Years 3 months "
            "SCHEME TO BE IMPLEMENTED THROUGH CO-OPERATIVE SOCIETIES / CO-OPERATIVE "
            "BANKS Udyam Nidhi Yojana (UNY) Upto Rs.5.00 lakh Rs.4.50 lakh 5% 13% "
            "Within 5 Years 3. Months"
        )
        rows = extract_financial_scheme_rows(raw)
        self.assertEqual(len(rows), 5)
        mfs = next(row for row in rows if "Micro Finance Scheme" in row)
        self.assertIn("Interest Rate p.a. for CAs (Channel Agency): 2.5%", mfs)
        self.assertIn("Interest Rate p.a. for Beneficiary: 6.5%", mfs)
        tl = next(row for row in rows if "Scheme: Term Loan" in row)
        self.assertIn("Interest Rate p.a. for CAs (Channel Agency): 4%", tl)
        self.assertIn("Interest Rate p.a. for Beneficiary: 8%", tl)
        els = next(row for row in rows if "Educational Loan Scheme" in row)
        self.assertIn("Interest Rate p.a. for CAs (Channel Agency): 2.5%", els)
        self.assertIn("Interest Rate p.a. for Beneficiary: 6.5%", els)
        self.assertIn("Course period plus 01 year", els)
        chunks = build_chunks(
            [{"page": 1, "text": "Body text.", "financial_table_rows": rows}],
            chunk_size=500,
            overlap=80,
        )
        self.assertTrue(chunks[0]["text"].startswith("FINANCIAL SCHEME TABLE ROW"))
        self.assertEqual(len([chunk for chunk in chunks if "FINANCIAL SCHEME TABLE ROW" in chunk["text"]]), 5)

    def test_multilingual_query_expansion_and_source_footer(self):
        query, topics = build_retrieval_query("டேர்ம் லோன் வட்டி விகிதம் என்ன?")
        self.assertIn("interest", topics)
        self.assertIn("term_loan", topics)
        self.assertIn("Channel Agency", query)

        hindi_query, hindi_topics = build_retrieval_query("टर्म लोन में लाभार्थी और चैनल एजेंसी का ब्याज?")
        self.assertIn("beneficiary", hindi_topics)
        self.assertIn("channel_agency", hindi_topics)
        self.assertIn("Beneficiary interest rate", hindi_query)

        footer = format_sources_footer(
            [
                {
                    "source_title": "Official Test Guidelines",
                    "official_source_url": OFFICIAL_URL,
                    "pages": [1, 2],
                }
            ],
            "en",
        )
        self.assertIn("Official Test Guidelines", footer)
        self.assertIn(OFFICIAL_URL, footer)
        self.assertIn("page 1, 2", footer)

        cleaned = sanitize_citations("Rate is 8% [1]. Note [7] and [नियम 7].", 1)
        self.assertIn("[1]", cleaned)
        self.assertNotIn("[7]", cleaned)
        self.assertNotIn("नियम", cleaned)

    def test_uny_rate_is_channel_specific_and_income_note_has_effective_date(self):
        self.assertEqual(
            uny_rate_channel("UNY rate for Small Finance Banks?"), "sfb"
        )
        self.assertEqual(
            uny_rate_channel("UNY rate for Co-operative Societies and Banks?"),
            "society",
        )
        self.assertEqual(
            uny_rate_channel("What is the Udyam Nidhi Yojana interest rate?"),
            "no_channel",
        )

        unspecified = build_uny_rate_answer("en", "no_channel", 1, 2)
        self.assertIn("no single confirmed", unspecified)
        self.assertIn("13% p.a.", unspecified)
        self.assertIn("15% p.a.", unspecified)
        self.assertIn("[1] (page 1)", unspecified)
        self.assertIn("[2] (official web page)", unspecified)

        sfb = build_uny_rate_answer("en", "sfb", 1, 2)
        self.assertTrue(
            sfb.startswith(
                "Under Udyam Nidhi Yojana (UNY) through Small Finance Banks"
            )
        )
        self.assertIn("[2] (official web page)", sfb)
        self.assertIn("13% p.a.", sfb)

        for language in ("en", "ta", "hi"):
            answer = build_uny_rate_answer(language, "no_channel", 1, 2)
            self.assertIn("13%", answer)
            self.assertIn("15%", answer)
            self.assertIn("5%", answer)
            income = build_income_limit_answer(language, 1, 2, False)
            self.assertIn("5.00", income)
            self.assertIn("07", income)
            self.assertIn("2026", income)
            self.assertIn("[1] (page 1)", income.replace("பக்கம்", "page").replace("पृष्ठ", "page"))
            self.assertIn("[2]", income)
            self.assertIn("5.00", INCOME_LIMIT_ANSWERS[language])

        self.assertTrue(
            mentions_outdated_income_limit(
                "The Lending Policy says the annual family income limit is Rs.3 lakh."
            )
        )
        self.assertFalse(
            mentions_outdated_income_limit(
                "What is the annual family income limit under NSFDC schemes?"
            )
        )
        outdated = build_income_limit_answer("en", 1, 2, True)
        self.assertIn("Rs.3.00 lakh figure cannot be confirmed", outdated)
        self.assertIn("Rs.5.00 lakh", outdated)

        tamil = build_uny_rate_answer("ta", "no_channel", 1, 2)
        self.assertIn("ஒரே உறுதிப்படுத்தப்பட்ட", tamil)
        hindi = build_uny_rate_answer("hi", "no_channel", 1, 2)
        self.assertIn("एक भी पुष्ट", hindi)

        footer = format_sources_footer([dict(OFFICIAL_WEB_SOURCES["scheme_page"])], "en")
        self.assertIn("https://nsfdc.nic.in/index.php/scheme", footer)
        self.assertIn("official web page", footer)
        self.assertIn("last updated 11.12.2026", footer)
        self.assertNotIn("page N/A", footer)

    def test_public_ai_endpoints_rate_limited_by_ip(self):
        app = self.make_app(
            overrides={
                "RATE_LIMIT_ASK_PER_MINUTE": 2,
                "RATE_LIMIT_RETRIEVE_PER_MINUTE": 1,
            }
        )
        client = app.test_client()

        for _ in range(2):
            allowed = client.post(
                "/api/ask", json={"question": "Explain eligibility.", "language": "en"}
            )
            self.assertEqual(allowed.status_code, 200)

        limited = client.post(
            "/api/ask", json={"question": "Explain eligibility.", "language": "en"}
        )
        self.assertEqual(limited.status_code, 429)
        self.assertEqual(limited.get_json()["error"]["code"], "rate_limited")
        self.assertIn("Retry-After", limited.headers)
        self.assertGreaterEqual(int(limited.headers["Retry-After"]), 1)

        other_ip = client.post(
            "/api/ask",
            json={"question": "Explain eligibility.", "language": "en"},
            environ_base={"REMOTE_ADDR": "203.0.113.7"},
        )
        self.assertEqual(other_ip.status_code, 200)

        first = client.post("/api/retrieve", json={"query": "loan"})
        self.assertEqual(first.status_code, 200)
        second = client.post("/api/retrieve", json={"query": "loan"})
        self.assertEqual(second.status_code, 429)
        self.assertEqual(second.get_json()["error"]["code"], "rate_limited")

    def test_rate_limit_uses_only_trusted_proxy_header(self):
        app = self.make_app(
            overrides={
                "RATE_LIMIT_ASK_PER_MINUTE": 1,
                "TRUSTED_CLIENT_IP_HEADER": "CF-Connecting-IP",
            }
        )
        client = app.test_client()

        def ask(headers, remote_addr="10.0.0.5"):
            return client.post(
                "/api/ask",
                json={"question": "Explain eligibility.", "language": "en"},
                headers=headers,
                environ_base={"REMOTE_ADDR": remote_addr},
            )

        first = ask(
            {
                "CF-Connecting-IP": "203.0.113.7",
                "X-Forwarded-For": "198.51.100.1",
            }
        )
        self.assertEqual(first.status_code, 200)

        spoofed_xff = ask(
            {
                "CF-Connecting-IP": "203.0.113.7",
                "X-Forwarded-For": "198.51.100.2",
            },
            remote_addr="10.0.9.9",
        )
        self.assertEqual(spoofed_xff.status_code, 429)

        other_client = ask(
            {
                "CF-Connecting-IP": "203.0.113.8",
                "X-Forwarded-For": "198.51.100.3",
            }
        )
        self.assertEqual(other_client.status_code, 200)

        invalid_header_app = self.make_app(
            overrides={
                "RATE_LIMIT_ASK_PER_MINUTE": 1,
                "TRUSTED_CLIENT_IP_HEADER": "CF-Connecting-IP",
            }
        )
        invalid_client = invalid_header_app.test_client()
        invalid_values = ["not-an-ip", "198.51.100.4, 203.0.113.9"]
        for index, value in enumerate(invalid_values):
            response = invalid_client.post(
                "/api/ask",
                json={"question": "Explain eligibility.", "language": "en"},
                headers={"CF-Connecting-IP": value},
                environ_base={"REMOTE_ADDR": "10.0.0.7"},
            )
            expected = 200 if index == 0 else 429
            self.assertEqual(response.status_code, expected)

        local_app = self.make_app(
            overrides={
                "RATE_LIMIT_ASK_PER_MINUTE": 1,
                "TRUSTED_CLIENT_IP_HEADER": "X-Forwarded-For",
            }
        )
        self.assertEqual(local_app.config["TRUSTED_CLIENT_IP_HEADER"], "")
        local_client = local_app.test_client()
        first_local = local_client.post(
            "/api/ask",
            json={"question": "Explain eligibility.", "language": "en"},
            headers={
                "X-Forwarded-For": "198.51.100.5",
                "CF-Connecting-IP": "203.0.113.10",
            },
        )
        second_local = local_client.post(
            "/api/ask",
            json={"question": "Explain eligibility.", "language": "en"},
            headers={
                "X-Forwarded-For": "198.51.100.6",
                "CF-Connecting-IP": "203.0.113.11",
            },
        )
        self.assertEqual(first_local.status_code, 200)
        self.assertEqual(second_local.status_code, 429)

    def test_health_status_without_gemini_key_and_empty_index(self):
        app = self.make_app(with_key=False)
        client = app.test_client()
        response = client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["status"], "needs_gemini_key")
        self.assertFalse(data["gemini_configured"])
        self.assertEqual(data["documents_indexed"], 0)
        self.assertEqual(data["supported_languages"], ["en", "ta", "hi"])
        self.assertNotIn(TEST_KEY, response.get_data(as_text=True))

    def test_upload_requires_admin_token(self):
        client = self.make_app().test_client()
        pdf = make_pdf([PAGE_ONE])

        missing = self.upload_pdf(client, pdf_bytes=pdf)
        self.assertEqual(missing.status_code, 401)
        self.assertEqual(missing.get_json()["error"]["code"], "admin_auth_required")

        beneficiary = self.upload_pdf(
            client, pdf_bytes=pdf, headers={"Authorization": "Bearer user-token"}
        )
        self.assertEqual(beneficiary.status_code, 403)
        self.assertEqual(beneficiary.get_json()["error"]["code"], "admin_access_denied")

        listing = client.get("/api/documents", headers={"Authorization": "Bearer user-token"})
        self.assertEqual(listing.status_code, 403)

    def test_upload_validation_rejects_bad_files_and_sample_metadata(self):
        client = self.make_app().test_client()
        admin = {"Authorization": "Bearer admin-token"}

        bad_extension = self.upload_pdf(
            client,
            headers=admin,
            filename="guidelines.txt",
        )
        self.assertEqual(bad_extension.status_code, 400)
        self.assertEqual(bad_extension.get_json()["error"]["code"], "invalid_pdf_type")

        bad_magic = self.upload_pdf(
            client, headers=admin, pdf_bytes=b"this is not a pdf"
        )
        self.assertEqual(bad_magic.status_code, 400)
        self.assertEqual(bad_magic.get_json()["error"]["code"], "invalid_pdf")

        sample_meta = self.upload_pdf(
            client,
            headers=admin,
            metadata={"document_name": "Sample Scheme Guidelines"},
        )
        self.assertEqual(sample_meta.status_code, 400)
        self.assertEqual(sample_meta.get_json()["error"]["code"], "invalid_metadata")

        fake_url = self.upload_pdf(
            client,
            headers=admin,
            metadata={"official_source_url": "https://fake-source.test/guidelines.pdf"},
        )
        self.assertEqual(fake_url.status_code, 400)

        no_text = self.upload_pdf(client, headers=admin, pdf_bytes=make_pdf(["   "]))
        self.assertEqual(no_text.status_code, 422)
        self.assertEqual(no_text.get_json()["error"]["code"], "pdf_text_unavailable")

    def test_upload_index_retrieve_and_duplicate_rejection(self):
        app = self.make_app()
        client = app.test_client()
        admin = {"Authorization": "Bearer admin-token"}

        upload = self.upload_pdf(client, headers=admin)
        self.assertEqual(upload.status_code, 201, upload.get_data(as_text=True))
        data = upload.get_json()
        document = data["document"]
        self.assertEqual(document["document_name"], DOCUMENT_NAME)
        self.assertEqual(document["scheme_name"], SCHEME_NAME)
        self.assertEqual(document["official_source_url"], OFFICIAL_URL)
        self.assertEqual(document["pages"], [1, 2])
        self.assertGreater(data["chunks_indexed"], 0)
        self.assertEqual(len(document["document_id"]), 64)

        duplicate = self.upload_pdf(client, headers=admin)
        self.assertEqual(duplicate.status_code, 409)
        self.assertEqual(duplicate.get_json()["error"]["code"], "duplicate_document")

        listing = client.get("/api/documents", headers=admin)
        self.assertEqual(listing.status_code, 200)
        listing_data = listing.get_json()
        self.assertEqual(listing_data["document_count"], 1)
        self.assertEqual(listing_data["documents"][0]["official_source_url"], OFFICIAL_URL)
        self.assertGreater(listing_data["chunk_count"], 0)

        retrieval = client.post(
            "/api/retrieve",
            json={"query": "What documents are required for this scheme?", "top_k": 3},
        )
        self.assertEqual(retrieval.status_code, 200)
        retrieved = retrieval.get_json()
        self.assertTrue(retrieved["has_documents"])
        self.assertGreater(retrieved["count"], 0)
        self.assertTrue(
            any("identity proof" in chunk["text"] for chunk in retrieved["chunks"])
        )
        self.assertEqual(retrieved["sources"][0]["document_name"], DOCUMENT_NAME)
        self.assertEqual(retrieved["sources"][0]["official_source_url"], OFFICIAL_URL)
        self.assertIn(2, retrieved["sources"][0]["pages"])

        health = client.get("/api/health").get_json()
        self.assertEqual(health["status"], "ready")
        self.assertEqual(health["documents_indexed"], 1)
        self.assertEqual(health["gemini_configured"], True)

    def test_ask_english_tamil_hindi_with_sources(self):
        app = self.make_app()
        client = app.test_client()
        admin = {"Authorization": "Bearer admin-token"}
        self.assertEqual(self.upload_pdf(client, headers=admin).status_code, 201)

        cases = [
            ("en", "What documents are required for this scheme?", "English answer"),
            ("ta", "இந்தத் திட்டத்திற்கு என்ன ஆவணங்கள் தேவை?", "தமிழ் பதில்"),
            ("hi", "इस योजना के लिए कौन से दस्तावेज़ आवश्यक हैं?", "हिंदी उत्तर"),
        ]
        for language, question, marker in cases:
            with self.subTest(language=language):
                response = client.post(
                    "/api/ask", json={"question": question, "language": language}
                )
                self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
                data = response.get_json()
                self.assertEqual(data["language"], language)
                self.assertTrue(data["grounded"])
                self.assertIn(marker, data["answer"])
                self.assertIn("[1]", data["answer"])
                self.assertEqual(data["sources"][0]["document_name"], DOCUMENT_NAME)
                self.assertEqual(data["sources"][0]["scheme_name"], SCHEME_NAME)
                self.assertEqual(data["sources"][0]["official_source_url"], OFFICIAL_URL)
                self.assertTrue(data["sources"][0]["pages"])
                self.assertGreater(data["retrieved_chunks"], 0)
                self.assertFalse(data["application_processing"])
                self.assertNotIn(TEST_KEY, response.get_data(as_text=True))

        self.assertTrue(
            any("Answer in Tamil only" in prompt for prompt in StubGeminiHandler.prompts)
        )
        self.assertTrue(
            any("Answer in Hindi only" in prompt for prompt in StubGeminiHandler.prompts)
        )

    def test_unknown_question_is_not_guessed_and_does_not_call_gemini(self):
        app = self.make_app()
        client = app.test_client()
        admin = {"Authorization": "Bearer admin-token"}
        self.assertEqual(self.upload_pdf(client, headers=admin).status_code, 201)
        calls_before = StubGeminiHandler.generate_calls

        response = client.post(
            "/api/ask",
            json={"question": "Who won the cricket world cup yesterday?", "language": "en"},
        )
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertFalse(data["grounded"])
        self.assertEqual(data["sources"], [])
        self.assertEqual(data["retrieved_chunks"], 0)
        self.assertIn("cannot be verified", data["answer"].lower())
        self.assertEqual(StubGeminiHandler.generate_calls, calls_before)

        tamil = client.post(
            "/api/ask",
            json={"question": "Who won the cricket world cup yesterday?", "language": "ta"},
        ).get_json()
        self.assertFalse(tamil["grounded"])
        self.assertEqual(tamil["language"], "ta")
        self.assertIn("உறுதிப்படுத்த", tamil["answer"])

        hindi = client.post(
            "/api/ask",
            json={"question": "Who won the cricket world cup yesterday?", "language": "hi"},
        ).get_json()
        self.assertFalse(hindi["grounded"])
        self.assertEqual(hindi["language"], "hi")
        self.assertIn("पुष्टि", hindi["answer"])

    def test_ask_without_documents_says_cannot_verify(self):
        client = self.make_app().test_client()
        response = client.post(
            "/api/ask", json={"question": "Explain eligibility.", "language": "en"}
        )
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertFalse(data["grounded"])
        self.assertIn("cannot verify", data["answer"].lower())
        self.assertEqual(data["sources"], [])

    def test_request_validation(self):
        client = self.make_app().test_client()
        self.assertEqual(client.post("/api/ask", json={}).status_code, 400)
        self.assertEqual(
            client.post("/api/ask", json={"question": "x" * 1300}).status_code, 400
        )
        self.assertEqual(
            client.post(
                "/api/ask", json={"question": "Hello", "language": "fr"}
            ).status_code,
            400,
        )
        self.assertEqual(client.post("/api/retrieve", json={}).status_code, 400)
        self.assertEqual(
            client.post("/api/retrieve", json={"query": "loan", "top_k": 50}).status_code,
            400,
        )
        self.assertEqual(client.get("/api/not-a-route").status_code, 404)

    def test_gemini_error_mapping(self):
        bad_key = GeminiClient(
            api_key="wrong-key",
            chat_model="gemini-3.5-flash-lite",
            embedding_model="gemini-embedding-001",
            embedding_dimensions=16,
            base_url=self.stub.base_url,
            timeout=5,
        )
        with self.assertRaises(GeminiError) as context:
            bad_key.embed_query("documents")
        self.assertEqual(context.exception.code, "gemini_auth_failed")
        self.assertNotIn("wrong-key", context.exception.message)

        missing_key = GeminiClient(
            api_key="",
            chat_model="gemini-3.5-flash-lite",
            embedding_model="gemini-embedding-001",
            embedding_dimensions=16,
            base_url=self.stub.base_url,
            timeout=5,
        )
        with self.assertRaises(GeminiError) as context:
            missing_key.embed_documents(["documents"])
        self.assertEqual(context.exception.code, "gemini_not_configured")

    def test_supabase_admin_verifier_flow(self):
        class FakeResponse:
            def __init__(self, status_code, payload):
                self.status_code = status_code
                self._payload = payload

            def json(self):
                return self._payload

        class FakeSession:
            def __init__(self, role="admin", user_status=200):
                self.role = role
                self.user_status = user_status

            def get(self, url, headers=None, params=None, timeout=None):
                if url.endswith("/auth/v1/user"):
                    if self.user_status != 200:
                        return FakeResponse(self.user_status, {})
                    return FakeResponse(200, {"id": "user-123"})
                if url.endswith("/rest/v1/profiles"):
                    self.last_headers = headers
                    self.last_params = params
                    return FakeResponse(200, [{"role": self.role}])
                return FakeResponse(404, {})

        admin_session = FakeSession(role="admin")
        verifier = SupabaseAdminVerifier(
            "https://project.supabase.co", "anon-key", session=admin_session
        )
        result = verifier.verify("Bearer token")
        self.assertEqual(result["role"], "admin")
        self.assertEqual(admin_session.last_params["id"], "eq.user-123")

        beneficiary = SupabaseAdminVerifier(
            "https://project.supabase.co", "anon-key", session=FakeSession(role="beneficiary")
        )
        with self.assertRaises(AdminAuthError) as context:
            beneficiary.verify("Bearer token")
        self.assertEqual(context.exception.status_code, 403)

        invalid = SupabaseAdminVerifier(
            "https://project.supabase.co",
            "anon-key",
            session=FakeSession(user_status=401),
        )
        with self.assertRaises(AdminAuthError) as context:
            invalid.verify("Bearer expired")
        self.assertEqual(context.exception.status_code, 401)

        with self.assertRaises(AdminAuthError) as context:
            verifier.verify(None)
        self.assertEqual(context.exception.status_code, 401)

    def test_vector_store_cosine_query_and_source_aggregation(self):
        with tempfile.TemporaryDirectory() as tmp:
            store = VectorStore(tmp, "test_store")
            chunks = [
                {"page": 1, "chunk_index": 0, "text": "loan interest rate"},
                {"page": 2, "chunk_index": 1, "text": "required documents"},
            ]
            embeddings = [[1.0, 0.0], [0.0, 1.0]]
            metadata = {
                "document_name": DOCUMENT_NAME,
                "scheme_name": SCHEME_NAME,
                "source_title": "Official Test Guidelines",
                "official_source_url": OFFICIAL_URL,
                "verification_date": "Not stated",
                "language": "en",
                "uploaded_at": "2026-12-26T00:00:00+00:00",
                "uploaded_by": "admin",
                "embedding_model": "gemini-embedding-001",
            }
            store.add_chunks("doc-1", chunks, embeddings, metadata)
            self.assertEqual(store.count_chunks(), 2)
            self.assertTrue(store.has_document("doc-1"))
            self.assertEqual(store.query([0.0, 1.0], top_k=1)[0]["document_name"], DOCUMENT_NAME)
            sources = aggregate_sources(
                [
                    {
                        "document_id": "doc-1",
                        "document_name": DOCUMENT_NAME,
                        "scheme_name": SCHEME_NAME,
                        "source_title": "Official Test Guidelines",
                        "official_source_url": OFFICIAL_URL,
                        "verification_date": "Not stated",
                        "page": 1,
                        "similarity": 0.8,
                    },
                    {
                        "document_id": "doc-1",
                        "document_name": DOCUMENT_NAME,
                        "scheme_name": SCHEME_NAME,
                        "source_title": "Official Test Guidelines",
                        "official_source_url": OFFICIAL_URL,
                        "verification_date": "Not stated",
                        "page": 2,
                        "similarity": 0.7,
                    },
                ]
            )
            self.assertEqual(len(sources), 1)
            self.assertEqual(sources[0]["pages"], [1, 2])


if __name__ == "__main__":
    unittest.main()
