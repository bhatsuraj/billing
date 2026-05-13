"""Backend regression tests for Eco Pest Billing API.

Covers:
- Health endpoint
- Idempotent /seed
- Users (seeded Superior present)
- Customer CRUD (no _id leak)
- Bill upsert by billNumber + extra-field round-trip (extra='allow')
- Company profile GET/PUT (default + persistence)
- Services PUT (replace-all) + GET
- Notifications create/list/mark-read/read-all/clear
"""
import os
import uuid
import requests
import pytest

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://billing-preview-12.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------------- Health ----------------
def test_health(client):
    r = client.get(f"{API}/")
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "ok"


# ---------------- Seed ----------------
def test_seed_idempotent(client):
    r1 = client.post(f"{API}/seed")
    assert r1.status_code == 200
    # Could be either True (fresh) or False (already seeded) — second call must be False
    r2 = client.post(f"{API}/seed")
    assert r2.status_code == 200
    assert r2.json().get("seeded") is False
    assert r2.json().get("user") == "test@ecopest.com"


# ---------------- Users ----------------
def test_seeded_superior_present(client):
    r = client.get(f"{API}/users")
    assert r.status_code == 200
    users = r.json()
    assert isinstance(users, list)
    emails = [u.get("email") for u in users]
    assert "test@ecopest.com" in emails
    # _id must not be leaked
    for u in users:
        assert "_id" not in u


# ---------------- Customers CRUD ----------------
class TestCustomers:
    def test_full_crud(self, client):
        # CREATE
        payload = {
            "name": "TEST_Customer_PyTest",
            "phone": "9999900000",
            "email": "TEST_pytest@example.com",
            "address": "Bangalore",
            "gstNumber": "29ABCDE1234F1Z5",
        }
        r = client.post(f"{API}/customers", json=payload)
        assert r.status_code == 200, r.text
        created = r.json()
        assert "_id" not in created
        assert created["name"] == payload["name"]
        assert "id" in created and created["id"]
        cid = created["id"]

        # GET list
        r_list = client.get(f"{API}/customers")
        assert r_list.status_code == 200
        ids = [c["id"] for c in r_list.json()]
        assert cid in ids
        for c in r_list.json():
            assert "_id" not in c

        # GET by id
        r_one = client.get(f"{API}/customers/{cid}")
        assert r_one.status_code == 200
        assert r_one.json()["email"] == payload["email"]

        # UPDATE
        upd = {**payload, "name": "TEST_Customer_PyTest_Updated"}
        r_upd = client.put(f"{API}/customers/{cid}", json=upd)
        assert r_upd.status_code == 200
        assert r_upd.json()["name"] == "TEST_Customer_PyTest_Updated"

        # Verify persisted
        r_check = client.get(f"{API}/customers/{cid}")
        assert r_check.json()["name"] == "TEST_Customer_PyTest_Updated"

        # DELETE
        r_del = client.delete(f"{API}/customers/{cid}")
        assert r_del.status_code == 200
        r_gone = client.get(f"{API}/customers/{cid}")
        assert r_gone.status_code == 404


# ---------------- Bills ----------------
class TestBills:
    BILL_NUMBER = f"TST{uuid.uuid4().hex[:6].upper()}"

    def test_post_creates_then_post_updates_same_doc(self, client):
        bn = self.BILL_NUMBER
        payload = {
            "billNumber": bn,
            "type": "tax",
            "customerName": "TEST_BillCust",
            "rows": [{"desc": "Service", "qty": 1, "rate": 100}],
            "grandTotal": 118,
            "total": 100,
            "status": "pending",
            # extra fields (extra='allow'):
            "createdById": "1701000000001",
            "verificationRequestedTo": ["a1", "a2"],
            "approvedBy": "Superior Admin",
            "customMeta": {"foo": "bar"},
        }
        r1 = client.post(f"{API}/bills", json=payload)
        assert r1.status_code == 200, r1.text
        b1 = r1.json()
        assert "_id" not in b1
        assert b1["billNumber"] == bn
        assert b1.get("createdById") == "1701000000001"
        assert b1.get("verificationRequestedTo") == ["a1", "a2"]
        assert b1.get("approvedBy") == "Superior Admin"
        assert b1.get("customMeta") == {"foo": "bar"}

        # Second POST with same billNumber must NOT create a duplicate
        payload2 = {**payload, "grandTotal": 236, "total": 200}
        r2 = client.post(f"{API}/bills", json=payload2)
        assert r2.status_code == 200
        # Verify only 1 bill with that number exists
        r_all = client.get(f"{API}/bills")
        matches = [b for b in r_all.json() if b["billNumber"] == bn]
        assert len(matches) == 1
        assert matches[0]["grandTotal"] == 236

    def test_put_get_delete_by_number(self, client):
        bn = self.BILL_NUMBER
        # PUT upsert by number
        upd = {
            "billNumber": bn,
            "type": "cash",
            "customerName": "TEST_BillCust_v2",
            "rows": [],
            "grandTotal": 500,
            "total": 500,
            "status": "approved",
        }
        r_put = client.put(f"{API}/bills/number/{bn}", json=upd)
        assert r_put.status_code == 200
        assert r_put.json()["type"] == "cash"

        # GET by number
        r_get = client.get(f"{API}/bills/number/{bn}")
        assert r_get.status_code == 200
        assert r_get.json()["customerName"] == "TEST_BillCust_v2"
        assert "_id" not in r_get.json()

        # DELETE by number
        r_del = client.delete(f"{API}/bills/number/{bn}")
        assert r_del.status_code == 200
        r_gone = client.get(f"{API}/bills/number/{bn}")
        assert r_gone.status_code == 404


# ---------------- Company ----------------
class TestCompany:
    def test_get_default_then_persist_full_profile(self, client):
        """Realistic frontend flow — saveCompanyProfile() sends the full object."""
        r = client.get(f"{API}/company")
        assert r.status_code == 200
        data = r.json()
        assert data.get("name")
        assert "_id" not in data

        new_addr = "TEST_Address_" + uuid.uuid4().hex[:8]
        full_profile = {
            "name": "ECO PEST SOLUTIONS",
            "gstNumber": "29DYSPM4565D2ZS",
            "sacCode": "998531",
            "phone": "9731066971",
            "email": "mge.ecopestsolutions@gmail.com",
            "website": "www.ecopestsolutions.org",
            "address": new_addr,
            "bankHolder": "ECO PEST SOLUTIONS",
            "bankName": "HDFC",
            "bankAccount": "1234567890",
            "ifscCode": "HDFC0000001",
            "micrCode": "560240001",
            "cgst": 9,
            "sgst": 9,
            "logo": "",
        }
        r_put = client.put(f"{API}/company", json=full_profile)
        assert r_put.status_code == 200, r_put.text
        assert r_put.json()["address"] == new_addr

        r_get = client.get(f"{API}/company")
        assert r_get.json()["address"] == new_addr

    def test_partial_put_should_not_500(self, client):
        """Bug witness — PUT with partial body must not 500 (currently fails when
        the persisted doc lacks `name` because response_model=CompanyProfile
        re-validates the merged document)."""
        # First seed a full profile so the partial update has 'name' in the doc
        full = {"name": "ECO PEST SOLUTIONS", "address": "seed"}
        client.put(f"{API}/company", json=full)
        # Now partial PUT (only address) — should succeed because doc already has name
        new_addr = "TEST_PartialAddr_" + uuid.uuid4().hex[:8]
        r = client.put(f"{API}/company", json={"address": new_addr})
        assert r.status_code == 200, r.text
        assert r.json()["address"] == new_addr


# ---------------- Services ----------------
class TestServices:
    def test_replace_and_get(self, client):
        new_list = [
            {"id": "svc1", "name": "TEST_Service1", "description": "desc1"},
            {"id": "svc2", "name": "TEST_Service2", "description": "desc2"},
        ]
        r_put = client.put(f"{API}/services", json=new_list)
        assert r_put.status_code == 200, r_put.text
        saved = r_put.json()
        assert len(saved) == 2
        for s in saved:
            assert "_id" not in s

        r_get = client.get(f"{API}/services")
        names = sorted([s["name"] for s in r_get.json()])
        assert names == ["TEST_Service1", "TEST_Service2"]


# ---------------- Notifications ----------------
class TestNotifications:
    def test_full_flow(self, client):
        uid = f"TEST_user_{uuid.uuid4().hex[:6]}"
        # Create two
        n1 = client.post(f"{API}/notifications", json={
            "userId": uid, "type": "info", "message": "hello1", "billNumber": "EPS000001",
        })
        assert n1.status_code == 200, n1.text
        n2 = client.post(f"{API}/notifications", json={
            "userId": uid, "type": "info", "message": "hello2",
        })
        assert n2.status_code == 200
        nid1 = n1.json()["id"]

        # List for user
        r_list = client.get(f"{API}/notifications/{uid}")
        assert r_list.status_code == 200
        items = r_list.json()
        assert len(items) >= 2
        # sorted desc by createdAt
        if len(items) >= 2:
            assert items[0]["createdAt"] >= items[-1]["createdAt"]
        for n in items:
            assert "_id" not in n

        # Mark one read
        r_read = client.put(f"{API}/notifications/{nid1}/read")
        assert r_read.status_code == 200

        # Mark all read
        r_all = client.put(f"{API}/notifications/user/{uid}/read-all")
        assert r_all.status_code == 200

        r_after = client.get(f"{API}/notifications/{uid}").json()
        for n in r_after:
            assert n.get("read") is True

        # Clear all
        r_clear = client.delete(f"{API}/notifications/{uid}")
        assert r_clear.status_code == 200
        r_empty = client.get(f"{API}/notifications/{uid}").json()
        assert r_empty == []
