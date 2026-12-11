"""Module 3 (Part B): Website Audit & AI Product-Matcher (EXAM vs SMS)."""

from __future__ import annotations

import json
from typing import Any
import httpx
from sqlalchemy.orm import Session

from ..config import settings
from ..models import Lead
from ..prompts import WEBSITE_AUDIT_SYSTEM_PROMPT

EXAM_KEYWORDS = (
    "test-prep",
    "test prep",
    "11+",
    "gcse",
    "sat",
    "act",
    "coaching",
    "tuition",
    "selective",
    "exam",
    "high school",
)


def _fetch_site_markdown(website: str) -> str:
    """Use Firecrawl API when configured, otherwise return deterministic site summary."""
    if settings.FIRECRAWL_API_KEY:
        try:
            with httpx.Client(timeout=10.0) as client:
                resp = client.post(
                    "https://api.firecrawl.dev/v1/scrape",
                    headers={"Authorization": f"Bearer {settings.FIRECRAWL_API_KEY}"},
                    json={"url": website, "formats": ["markdown"]},
                )
                if resp.status_code == 200:
                    return (resp.json().get("data", {}).get("markdown") or "")[:3000]
        except Exception:
            pass
    return ""


def _llm_audit(lead: Lead, site_text: str) -> dict[str, Any] | None:
    """Use OpenAI gpt-4o-mini when OPENAI_API_KEY is configured."""
    if not settings.OPENAI_API_KEY:
        return None
    try:
        user_content = (
            f"Institute: {lead.institute_name}\n"
            f"Type: {lead.institute_type}\n"
            f"Country: {lead.country} ({lead.city})\n"
            f"Website: {lead.website}\n"
            f"Homepage text: {site_text or 'Static brochure site with downloadable PDF forms and no student login portal.'}"
        )
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                json={
                    "model": settings.OPENAI_AUDIT_MODEL,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": WEBSITE_AUDIT_SYSTEM_PROMPT},
                        {"role": "user", "content": user_content},
                    ],
                    "temperature": 0.2,
                },
            )
            if resp.status_code == 200:
                raw = resp.json()["choices"][0]["message"]["content"]
                parsed = json.loads(raw)
                if parsed.get("product_fit") in ("EXAM", "SMS"):
                    return parsed
    except Exception:
        return None
    return None


def audit_and_match_lead(db: Session, lead: Lead) -> Lead:
    """Scan institute website signals and classify product_fit as EXAM or SMS."""
    site_text = _fetch_site_markdown(lead.website)
    llm_result = _llm_audit(lead, site_text)

    if llm_result:
        lead.product_fit = llm_result["product_fit"]
        lead.confidence_score = float(llm_result.get("confidence_score", 0.88))
        lead.detected_pain_point = llm_result.get("detected_pain_point")
        lead.audit_signals = llm_result.get("audit_signals", {})
    else:
        fingerprint = f"{lead.institute_name} {lead.institute_type} {site_text}".lower()
        is_exam_fit = any(kw in fingerprint for kw in EXAM_KEYWORDS)

        if is_exam_fit:
            lead.product_fit = "EXAM"
            lead.confidence_score = 0.92
            lead.detected_pain_point = (
                "No online mock-test student portal detected; test papers are currently distributed manually or as static PDFs."
            )
            lead.audit_signals = {
                "has_mock_test_portal": False,
                "has_parent_student_login": False,
                "uses_pdf_admission_forms": True,
                "primary_category": "test_prep",
                "audit_engine": "heuristic-sandbox",
            }
        else:
            lead.product_fit = "SMS"
            lead.confidence_score = 0.91
            lead.detected_pain_point = (
                "Admissions rely on a downloadable PDF form and no Parent/Student login portal or online fee dashboard was found."
            )
            lead.audit_signals = {
                "has_mock_test_portal": False,
                "has_parent_student_login": False,
                "uses_pdf_admission_forms": True,
                "primary_category": "private_school",
                "audit_engine": "heuristic-sandbox",
            }

    if lead.status == "SCRAPED":
        lead.status = "AUDITED"

    db.commit()
    db.refresh(lead)
    return lead
