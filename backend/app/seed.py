"""Idempotent initial database seeding for the Autonomous EdTech & IT Sales Engine."""

from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy.orm import Session

from .models import (
    Campaign,
    Conversation,
    KnowledgeDoc,
    Lead,
    Message,
    Order,
    OutboundQueue,
    Product,
)
from .services.order_mailer import dispatch_order_confirmation_email
from .services.timezone_router import queue_lead_for_pkt_window


def seed_initial_data(db: Session) -> None:
    if db.query(Product).count() > 0:
        return

    exam_product = Product(
        slug="smart-exam-platform",
        code="EXAM",
        name="Smart Exam Platform",
        tagline="White-label online mock tests, Word/PDF import & instant student scorecards",
        setup_price_usd=199,
        monthly_price_usd=59,
        offer_summary="$199 White-Label Setup + $59/month (Includes school branding + first 5 PDF mock exams uploaded for you)",
        features=[
            "School branding & custom subdomain (exams.yourschool.org)",
            "First 5 PDF / Word mock exams uploaded & formatted for you",
            "Timed 11+, GCSE, SAT/ACT, and subject mock quizzes",
            "Auto-grading, topic analytics & parent score PDFs",
        ],
        demo_url="/demo/exam-platform",
        checkout_url="/checkout/smart-exam-platform",
        is_active=True,
    )
    sms_product = Product(
        slug="school-management-system",
        code="SMS",
        name="School Management System",
        tagline="Turnkey Parent/Student portal, attendance & automated fee reminders",
        setup_price_usd=299,
        monthly_price_usd=99,
        offer_summary="$299 Turnkey Portal Setup + $99/month (Includes domain setup + existing student/fee Excel sheet migration in 24 hours)",
        features=[
            "Custom school subdomain + white-label logo & colors",
            "24-hour migration of your existing student & fee Excel/CSV sheets",
            "Parent/Student login portal, attendance & report cards",
            "Automated WhatsApp & Email fee reminders via Paddle/Stripe/manual tracking",
        ],
        demo_url="/demo/school-management",
        checkout_url="/checkout/school-management-system",
        is_active=True,
    )
    db.add_all([exam_product, sms_product])
    db.flush()

    kb_docs = [
        KnowledgeDoc(
            product_id=exam_product.id,
            title="Word & PDF Question Import",
            category="Exam Authoring",
            content="You can upload Word (.docx) or PDF exam papers directly. Our parser extracts MCQs, passages, and answer keys in minutes, and our onboarding team uploads your first 5 PDF mock exams free during setup.",
        ),
        KnowledgeDoc(
            product_id=exam_product.id,
            title="Fixed Pricing for 200+ Students",
            category="Pricing",
            content="Smart Exam Platform is a flat $199 one-time White-Label Setup + $59/month for up to 500 active students — no per-student surprises for 200-student academies.",
        ),
        KnowledgeDoc(
            product_id=exam_product.id,
            title="Student Data Security & Regional Compliance",
            category="Security",
            content="All exam attempts and student records are encrypted in transit (TLS 1.3) and at rest (AES-256), with strict tenant isolation compliant with UK GDPR, US FERPA, and the Australian Privacy Act.",
        ),
        KnowledgeDoc(
            product_id=exam_product.id,
            title="Zero-Login 30-Second Interactive Demo",
            category="Demo",
            content="Principals and tutors can test Student Mock Exam, Question Bank, and Analytics screens in 30 seconds without creating an account.",
        ),
        KnowledgeDoc(
            product_id=sms_product.id,
            title="24-Hour Excel & CSV Student/Fee Migration",
            category="Onboarding",
            content="Simply upload your existing student roster and fee Excel/CSV sheet at checkout. We migrate every student, guardian email, and fee balance into your live portal within 24 hours.",
        ),
        KnowledgeDoc(
            product_id=sms_product.id,
            title="Automated WhatsApp & Email Fee Reminders",
            category="Finance",
            content="Admins can trigger scheduled Email and WhatsApp fee reminders before due dates, reducing late tuition follow-ups without manual spreadsheets.",
        ),
        KnowledgeDoc(
            product_id=sms_product.id,
            title="White-Label Subdomain & Pricing for 200 Students",
            category="Pricing",
            content="School Management System is $299 one-time Turnkey Portal Setup + $99/month covering custom subdomain (e.g., portal.yourschool.co.uk), logo branding, and up to 500 students.",
        ),
        KnowledgeDoc(
            product_id=sms_product.id,
            title="Custom $2,000+ Multi-Campus ERP Escalation",
            category="Enterprise",
            content="For multi-campus groups needing custom ERP integrations ($2,000+ scope), our engineering lead holds live architecture calls during 6:00 PM – 10:00 PM PKT.",
        ),
    ]
    db.add_all(kb_docs)

    campaign = Campaign(
        name="EdTech Global Pilot — UK / USA / Australia",
        target_audiences=[
            "Private Schools",
            "Tuition Centers",
            "Test-Prep Academies",
        ],
        countries=["UK", "USA", "Australia"],
        working_window_start="18:00",
        working_window_end="22:00",
        timezone="Asia/Karachi",
        reply_mode="DRAFT",
        daily_limit=180,
        is_active=True,
    )
    db.add(campaign)
    db.flush()

    leads_seed = [
        Lead(
            campaign_id=campaign.id,
            institute_name="St. Jude's 11+ & GCSE Tuition",
            institute_type="11+/GCSE Centre",
            is_government=False,
            country="UK",
            region_slot="UK",
            city="London, UK",
            website="https://stjudes11plus.co.uk",
            contact_name="Dr. Oliver Grant",
            contact_role="Principal",
            contact_email="oliver@stjudes11plus.co.uk",
            status="CONTACTED",
            product_fit="EXAM",
            confidence_score=0.94,
            detected_pain_point="No online mock-test student portal detected; mock papers are currently distributed as downloadable PDFs.",
            audit_signals={
                "has_mock_test_portal": False,
                "has_parent_student_login": False,
                "uses_pdf_admission_forms": True,
                "primary_category": "test_prep",
            },
        ),
        Lead(
            campaign_id=campaign.id,
            institute_name="Westminster Crescent Montessori",
            institute_type="Montessori Private School",
            is_government=False,
            country="UK",
            region_slot="UK",
            city="Leeds, UK",
            website="https://westminstermontessori.co.uk",
            contact_name="Amelia Clarke",
            contact_role="Head Teacher",
            contact_email="a.clarke@westminstermontessori.co.uk",
            status="AUDITED",
            product_fit="SMS",
            confidence_score=0.92,
            detected_pain_point="Admissions rely on a static PDF enrollment form and no Parent/Student portal was detected.",
            audit_signals={
                "has_mock_test_portal": False,
                "has_parent_student_login": False,
                "uses_pdf_admission_forms": True,
                "primary_category": "private_school",
            },
        ),
        Lead(
            campaign_id=campaign.id,
            institute_name="Hudson Valley SAT & ACT Prep",
            institute_type="SAT/ACT Prep Academy",
            is_government=False,
            country="USA",
            region_slot="US_EAST_CENTRAL",
            city="New York, NY",
            website="https://hudsonvalleysat.com",
            contact_name="David Goldstein",
            contact_role="Director",
            contact_email="dgoldstein@hudsonvalleysat.com",
            status="AUDITED",
            product_fit="EXAM",
            confidence_score=0.93,
            detected_pain_point="Test-prep academy offers weekend practice tests without an interactive student mock portal.",
            audit_signals={
                "has_mock_test_portal": False,
                "has_parent_student_login": False,
                "uses_pdf_admission_forms": False,
                "primary_category": "test_prep",
            },
        ),
        Lead(
            campaign_id=campaign.id,
            institute_name="Silicon Valley Islamic & Weekend Academy",
            institute_type="Islamic/Weekend School",
            is_government=False,
            country="USA",
            region_slot="US_WEST",
            city="Santa Clara, CA",
            website="https://svweekendacademy.org",
            contact_name="Zainab Siddiqui",
            contact_role="School Administrator",
            contact_email="zainab@svweekendacademy.org",
            status="AUDITED",
            product_fit="SMS",
            confidence_score=0.91,
            detected_pain_point="Parent communication and tuition tracking rely on PDF forms without a parent login portal.",
            audit_signals={
                "has_mock_test_portal": False,
                "has_parent_student_login": False,
                "uses_pdf_admission_forms": True,
                "primary_category": "private_school",
            },
        ),
        Lead(
            campaign_id=campaign.id,
            institute_name="North Shore Selective Prep",
            institute_type="Tuition Center",
            is_government=False,
            country="Australia",
            region_slot="AUSTRALIA",
            city="Sydney, NSW",
            website="https://northshoreselective.com.au",
            contact_name="Chloe Bennett",
            contact_role="Principal",
            contact_email="chloe@northshoreselective.com.au",
            status="AUDITED",
            product_fit="EXAM",
            confidence_score=0.90,
            detected_pain_point="Selective school coaching lacks automated timed mock exams and instant parent scorecards.",
            audit_signals={
                "has_mock_test_portal": False,
                "has_parent_student_login": False,
                "uses_pdf_admission_forms": True,
                "primary_category": "test_prep",
            },
        ),
        Lead(
            campaign_id=campaign.id,
            institute_name="Oakridge Academy",
            institute_type="Private School",
            is_government=False,
            country="UK",
            region_slot="UK",
            city="Manchester, UK",
            website="https://oakridge.co.uk",
            contact_name="Sarah Jenkins",
            contact_role="Head of Operations",
            contact_email="s.jenkins@oakridge.co.uk",
            status="WON",
            product_fit="SMS",
            confidence_score=0.96,
            detected_pain_point="Relied on PDF enrollment forms and manual Excel fee spreadsheets.",
            audit_signals={
                "has_mock_test_portal": False,
                "has_parent_student_login": False,
                "uses_pdf_admission_forms": True,
                "primary_category": "private_school",
            },
        ),
    ]
    db.add_all(leads_seed)
    db.flush()

    # Queue the audited leads across UK, US East, US West, and Australia so scheduler & UI have live staged items
    for lead in leads_seed[1:5]:
        queue_lead_for_pkt_window(db, lead)

    # Seed 1 conversation needing Draft Mode approval (Week 7 Supervised Beta showcase)
    st_jude = leads_seed[0]
    conv1 = Conversation(
        lead_id=st_jude.id,
        product_code="EXAM",
        status="NEEDS_APPROVAL",
        summary="Principal asked about importing Word/PDF questions & 200-student pricing; AI draft awaiting 1-click approval.",
        updated_at=datetime.now(timezone.utc),
    )
    db.add(conv1)
    db.flush()

    db.add_all(
        [
            Message(
                conversation_id=conv1.id,
                direction="OUTBOUND",
                subject="Quick 30-sec interactive Smart Exam Platform preview for St. Jude's 11+ & GCSE Tuition",
                body=(
                    "Hi Dr. Oliver Grant,\n\n"
                    "I noticed on St. Jude's website that mock papers are currently distributed as downloadable PDFs. "
                    "Explore our zero-login 30-sec interactive demo: http://localhost:3000/demo/exam-platform?lead=1\n\n"
                    "Offer: $199 White-Label Setup + $59/mo (includes first 5 PDF mock exams uploaded)."
                ),
                approval_status="SENT",
                kb_sources=[],
                guardrails_checked={"price_locked": True, "compliance_opt_out_present": True},
            ),
            Message(
                conversation_id=conv1.id,
                direction="INBOUND",
                subject="Re: Quick 30-sec interactive Smart Exam Platform preview",
                body="Can we import Word/PDF questions directly, and how much is it for ~200 students?",
                approval_status="SENT",
                kb_sources=[],
                guardrails_checked={},
            ),
            Message(
                conversation_id=conv1.id,
                direction="OUTBOUND",
                subject="Re: Quick 30-sec interactive Smart Exam Platform preview",
                body=(
                    "Hi Dr. Oliver,\n\n"
                    "Great question — here are the exact details from our Smart Exam Platform documentation:\n\n"
                    "- **Word & PDF Question Import:** You can upload Word (.docx) or PDF exam papers directly, and our onboarding team uploads your first 5 PDF mock exams free during setup.\n"
                    "- **Fixed Pricing for 200+ Students:** It stays a flat **$199 one-time setup + $59/month** for up to 500 students (no per-student fees).\n\n"
                    "You can test the zero-login demo (http://localhost:3000/demo/exam-platform?lead=1) or launch your school's portal here:\n"
                    "http://localhost:3000/checkout/smart-exam-platform?lead=1\n\n"
                    "Best regards,\nEdTech Launch Team\n\n"
                    "---\nUK GDPR Notice: You can unsubscribe in 1 click at any time.\n"
                    "1-Click Opt-Out: http://localhost:8000/api/opt-out/1"
                ),
                approval_status="DRAFT_PENDING",
                kb_sources=[
                    {"id": 1, "title": "Word & PDF Question Import", "category": "Exam Authoring"},
                    {"id": 2, "title": "Fixed Pricing for 200+ Students", "category": "Pricing"},
                ],
                guardrails_checked={
                    "price_locked": True,
                    "kb_grounded": True,
                    "checkout_link_included": True,
                    "high_ticket_calendly_routed": False,
                    "compliance_opt_out_present": True,
                },
            ),
        ]
    )

    # Seed the spec's exact Oakridge Academy confirmed order + Order Deal Email
    oakridge = leads_seed[5]
    sample_order = Order(
        order_code="ORD-OAK-202601",
        lead_id=oakridge.id,
        product_id=sms_product.id,
        institute_name="Oakridge Academy",
        city="Manchester",
        country="UK",
        decision_maker_name="Sarah Jenkins",
        decision_maker_email="s.jenkins@oakridge.co.uk",
        desired_subdomain="portal.oakridge.co.uk",
        student_count=180,
        setup_amount_usd=299,
        monthly_amount_usd=99,
        payment_provider="Paddle",
        payment_status="PAID",
        subscription_status="ACTIVE",
        uploaded_files=[
            {"filename": "Logo.png", "stored_name": "sample-logo.png", "url": ""},
            {"filename": "Students_List_2026.xlsx", "stored_name": "sample-students.xlsx", "url": ""},
        ],
        conversation_summary="Client asked for WhatsApp/Email fee reminders and CSV import; promised 24-hour live portal delivery.",
        provisioned=False,
    )
    db.add(sample_order)
    db.flush()
    dispatch_order_confirmation_email(db, sample_order, sms_product)

    # Ensure outbound queue count is committed
    db.commit()
