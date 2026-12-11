import os
import sys
from pathlib import Path

# Point test suite to an isolated SQLite DB before importing app modules
TEST_DB_PATH = Path(__file__).resolve().parent / "test_sales_engine.db"
if TEST_DB_PATH.exists():
    TEST_DB_PATH.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_PATH.as_posix()}"

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402


def test_pkt_routing_windows():
    with TestClient(app) as client:
        # 6:30 PM PKT -> UK Active
        r_uk = client.get("/api/router/status?simulated_pkt_hour=18.5").json()
        assert "UK" in r_uk["active_regions"]
        assert "US_WEST" not in r_uk["active_regions"]
        assert r_uk["in_working_window"] is True

        # 7:30 PM PKT -> UK + US_EAST_CENTRAL overlap
        r_overlap = client.get("/api/router/status?simulated_pkt_hour=19.5").json()
        assert set(r_overlap["active_regions"]) == {"UK", "US_EAST_CENTRAL"}

        # 9:30 PM PKT -> US_WEST Active
        r_west = client.get("/api/router/status?simulated_pkt_hour=21.5").json()
        assert r_west["active_regions"] == ["US_WEST"]

        # 5:00 AM PKT -> Australia Auto-Queue Background Mode
        r_au = client.get("/api/router/status?simulated_pkt_hour=5.0").json()
        assert r_au["active_regions"] == ["AUSTRALIA"]
        assert r_au["routing_state"] == "AUSTRALIA_AUTO_QUEUE"

        # 11:00 AM PKT -> Idle
        r_idle = client.get("/api/router/status?simulated_pkt_hour=11.0").json()
        assert r_idle["active_regions"] == []
        assert r_idle["routing_state"] == "IDLE_PREPARATION"


def test_scraper_excludes_government_schools_and_matcher_classifies():
    with TestClient(app) as client:
        res = client.post(
            "/api/leads/scrape",
            json={
                "countries": ["UK", "USA", "Australia"],
                "audiences": ["Private Schools", "Test-Prep Academies"],
                "limit": 10,
                "auto_audit": True,
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["filtered_government_count"] >= 2
        assert data["added_count"] >= 4
        for lead in data["leads"]:
            assert lead["is_government"] is False
            assert lead["product_fit"] in ("EXAM", "SMS")
            assert lead["detected_pain_point"]

        # Verify specific matching logic
        kensington = next(
            (l for l in data["leads"] if "11+" in l["institute_name"]), None
        )
        assert kensington is not None
        assert kensington["product_fit"] == "EXAM"

        montessori = next(
            (l for l in data["leads"] if "Montessori" in l["institute_name"]), None
        )
        assert montessori is not None
        assert montessori["product_fit"] == "SMS"


def test_scheduler_dispatch_ai_closer_guardrails_and_draft_to_auto():
    with TestClient(app) as client:
        # Dispatch UK staged leads at 6:30 PM PKT
        tick = client.post("/api/router/tick", json={"simulated_pkt_hour": 18.5})
        assert tick.status_code == 200
        assert tick.json()["dispatched_count"] >= 1

        convs = client.get("/api/conversations").json()
        assert len(convs) >= 1
        conv_id = convs[0]["id"]

        # Simulate high-ticket custom ERP call inquiry in default DRAFT mode
        sim = client.post(
            f"/api/conversations/{conv_id}/simulate-reply",
            json={"reply_text": "We want a $3,500 custom ERP for 1000 students, can we book a call?"},
        )
        assert sim.status_code == 200
        sim_data = sim.json()
        assert sim_data["mode"] == "DRAFT"
        assert sim_data["outbound_message"]["approval_status"] == "DRAFT_PENDING"
        assert sim_data["outbound_message"]["guardrails_checked"]["high_ticket_calendly_routed"] is True
        assert "calendly" in sim_data["outbound_message"]["body"].lower()
        assert "opt-out" in sim_data["outbound_message"]["body"].lower()

        # Approve the draft
        msg_id = sim_data["outbound_message"]["id"]
        app_res = client.post(f"/api/messages/{msg_id}/approve", json={})
        assert app_res.status_code == 200
        assert app_res.json()["approval_status"] == "APPROVED_SENT"

        # Switch campaign to AUTO mode and test instant auto-reply
        camps = client.get("/api/campaigns").json()
        camp_id = camps[0]["id"]
        client.patch(f"/api/campaigns/{camp_id}", json={"reply_mode": "AUTO"})

        sim_auto = client.post(
            f"/api/conversations/{conv_id}/simulate-reply",
            json={"reply_text": "Is student data secure under UK GDPR?"},
        )
        assert sim_auto.status_code == 200
        assert sim_auto.json()["mode"] == "AUTO"
        assert sim_auto.json()["outbound_message"]["approval_status"] == "SENT"


def test_checkout_upload_order_email_format_and_provisioning():
    with TestClient(app) as client:
        res = client.post(
            "/api/checkout/submit",
            data={
                "product_slug": "school-management-system",
                "institute_name": "Crescent Vale Academy",
                "city": "London",
                "country": "UK",
                "decision_maker_name": "Emma Watson",
                "decision_maker_email": "emma@crescentvale.co.uk",
                "desired_subdomain": "portal.crescentvale.co.uk",
                "student_count": "220",
                "payment_provider": "Paddle",
            },
            files=[
                ("files", ("Logo.png", b"fake-png-bytes", "image/png")),
                ("files", ("Students_List_2026.xlsx", b"fake-xlsx-bytes", "application/octet-stream")),
            ],
        )
        assert res.status_code == 200
        order = res.json()
        assert order["payment_status"] == "PAID"
        assert order["subscription_status"] == "ACTIVE"
        assert len(order["uploaded_files"]) == 2

        # Verify exact Order Deal Email format
        emails = client.get(f"/api/emails?order_id={order['id']}").json()
        assert len(emails) == 1
        email = emails[0]
        assert "[NEW ORDER CONFIRMED] $299 Setup + $99/mo — Crescent Vale Academy (UK)" == email["subject"]
        assert "portal.crescentvale.co.uk" in email["body_text"]
        assert "[Logo.png], [Students_List_2026.xlsx]" in email["body_text"]
        assert "1-Click Provision Workspace" in email["body_text"]

        # Verify 1-Click Provisioning
        prov = client.post(f"/api/orders/{order['id']}/provision")
        assert prov.status_code == 200
        prov_data = prov.json()
        assert prov_data["provisioned"] is True
        assert prov_data["provisioned_url"] == "https://portal.crescentvale.co.uk"
        assert prov_data["provisioned_credentials"]["admin_email"] == "emma@crescentvale.co.uk"
