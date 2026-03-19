import requests
import json
import sys
from datetime import datetime

BASE = "http://localhost:3099/api"
PASS = True

def log(label, ok, detail=""):
    global PASS
    status = "✓" if ok else "✗"
    if not ok:
        PASS = False
    print(f"  {status}  {label}")
    if detail:
        print(f"       {detail}")

def api(method, path, token=None, body=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    r = requests.request(method, f"{BASE}{path}", headers=headers, json=body)
    try:
        return r.status_code, r.json()
    except Exception:
        return r.status_code, {}

# ─────────────────────────────────────────────────────────────────
# Unique run tag so tests are idempotent
ts = datetime.now().strftime("%H%M%S")
EMPLOYER_EMAIL = f"e2e.employer.{ts}@hired.test"
EMPLOYEE_EMAIL = f"e2e.employee.{ts}@hired.test"
PASSWORD = "testpass123"

print(f"\n{'═'*55}")
print(f"  hired. End-to-End Test — {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print(f"{'═'*55}\n")

# ─────────────────────────────────────────────────────────────────
print("1. REGISTRATION")

code, res = api("POST", "/auth/register", body={"email": EMPLOYER_EMAIL, "password": PASSWORD, "role": "employer"})
log("Register employer account", code == 201 and res.get("success"), f"email={EMPLOYER_EMAIL}")
employer_token = res.get("data", {}).get("token")
employer_id    = res.get("data", {}).get("user", {}).get("id")

code, res = api("POST", "/auth/register", body={"email": EMPLOYEE_EMAIL, "password": PASSWORD, "role": "employee"})
log("Register employee account", code == 201 and res.get("success"), f"email={EMPLOYEE_EMAIL}")
employee_token = res.get("data", {}).get("token")
employee_id    = res.get("data", {}).get("user", {}).get("id")

# ─────────────────────────────────────────────────────────────────
print("\n2. LOGIN (verify credentials work)")

code, res = api("POST", "/auth/login", body={"email": EMPLOYER_EMAIL, "password": PASSWORD})
log("Employer can log in", code == 200 and res.get("success"))
employer_token = res.get("data", {}).get("token", employer_token)

code, res = api("POST", "/auth/login", body={"email": EMPLOYEE_EMAIL, "password": PASSWORD})
log("Employee can log in", code == 200 and res.get("success"))
employee_token = res.get("data", {}).get("token", employee_token)

# ─────────────────────────────────────────────────────────────────
print("\n3. /auth/me (token validation)")

code, res = api("GET", "/auth/me", token=employer_token)
log("Employer /me returns correct role", code == 200 and res.get("data", {}).get("role") == "employer")

code, res = api("GET", "/auth/me", token=employee_token)
log("Employee /me returns correct role", code == 200 and res.get("data", {}).get("role") == "employee")

# ─────────────────────────────────────────────────────────────────
print("\n4. PROFILE CREATION")

code, res = api("POST", "/profiles/employer", token=employer_token, body={
    "company_name": "E2E Tech Corp",
    "company_description": "A test company for e2e testing",
    "industry": "Technology",
    "company_size": "51-200",
    "location": "San Francisco, CA"
})
log("Employer creates company profile", code == 201 and res.get("success"),
    f"company={res.get('data', {}).get('company_name')}")
employer_profile_id = res.get("data", {}).get("id")

code, res = api("POST", "/profiles/employee", token=employee_token, body={
    "first_name": "Alex",
    "last_name": "E2E",
    "headline": "Senior Full Stack Engineer",
    "bio": "Passionate about building great products. Test candidate.",
    "location": "San Francisco, CA",
    "years_of_experience": 6,
    "open_to_work": True
})
log("Employee creates candidate profile", code == 201 and res.get("success"),
    f"name={res.get('data', {}).get('first_name')} {res.get('data', {}).get('last_name')}")
employee_profile_id = res.get("data", {}).get("id")

# ─────────────────────────────────────────────────────────────────
print("\n5. SKILLS")

# Create a skill
code, res = api("POST", "/skills", token=employee_token, body={"name": f"TypeScript-{ts}", "category": "Frontend"})
log("Create skill in catalog", code == 201 and res.get("success"))
skill_id = res.get("data", {}).get("id")

# Add to employee profile
code, res = api("POST", "/profiles/employee/skills", token=employee_token, body={
    "skill_id": skill_id,
    "proficiency_level": "expert",
    "years_used": 4
})
log("Add skill to employee profile", code == 200 and res.get("success"))

# Verify it appears on profile
code, res = api("GET", "/profiles/employee", token=employee_token)
skills = res.get("data", {}).get("skills") or []
has_skill = any(s.get("id") == skill_id for s in skills)
log("Skill appears on employee profile GET", code == 200 and has_skill)

# ─────────────────────────────────────────────────────────────────
print("\n6. DISCOVERY (employer browses candidates)")

code, res = api("GET", "/discover", token=employer_token)
log("Employer hits /discover endpoint", code == 200 and res.get("success"))
candidates = res.get("data", {}).get("results", [])
log(f"Employee appears in discover results", any(c.get("user_id") == employee_id for c in candidates),
    f"{len(candidates)} candidate(s) returned")

# ─────────────────────────────────────────────────────────────────
print("\n7. SWIPE")

# Employer swipes right on employee
code, res = api("POST", "/swipes", token=employer_token, body={
    "swiped_id": employee_id,
    "direction": "like"
})
log("Employer swipes right (like) on employee", code == 200 and res.get("success"))
is_match_yet = res.get("data", {}).get("is_match", False)
log("No match yet (employee hasn't swiped back)", not is_match_yet)

# Employee swipes right on employer → should create match
code, res = api("POST", "/swipes", token=employee_token, body={
    "swiped_id": employer_id,
    "direction": "like"
})
log("Employee swipes right (like) on employer", code == 200 and res.get("success"))
is_match = res.get("data", {}).get("is_match", False)
match_data = res.get("data", {}).get("match")
log("Mutual like creates a match ✨", is_match, f"match_id={match_data.get('id') if match_data else 'N/A'}")
match_id = match_data.get("id") if match_data else None

# ─────────────────────────────────────────────────────────────────
print("\n8. MATCH VERIFICATION")

code, res = api("GET", "/matches", token=employer_token)
employer_matches = res.get("data", [])
found = any(m.get("id") == match_id for m in employer_matches)
log("Match appears in employer's match list", code == 200 and found,
    f"{len(employer_matches)} match(es) for employer")

code, res = api("GET", "/matches", token=employee_token)
employee_matches = res.get("data", [])
found = any(m.get("id") == match_id for m in employee_matches)
log("Match appears in employee's match list", code == 200 and found,
    f"{len(employee_matches)} match(es) for employee")

# ─────────────────────────────────────────────────────────────────
print("\n9. CONVERSATION")

# Get conversation from employer
code, res = api("GET", "/conversations", token=employer_token)
conversations = res.get("data", [])
conv = next((c for c in conversations if c.get("match_id") == match_id), None)
log("Conversation auto-created for match", code == 200 and conv is not None,
    f"conversation_id={conv.get('id') if conv else 'NOT FOUND'}")
conv_id = conv.get("id") if conv else None

# Same conversation visible to employee
code, res = api("GET", "/conversations", token=employee_token)
employee_convs = res.get("data", [])
emp_conv = next((c for c in employee_convs if c.get("id") == conv_id), None)
log("Same conversation visible to employee", code == 200 and emp_conv is not None)

# ─────────────────────────────────────────────────────────────────
print("\n10. MESSAGING")

# Employer sends first message
code, res = api("POST", f"/conversations/{conv_id}/messages", token=employer_token, body={
    "content": "Hi Alex! I came across your profile and I'm really impressed with your background. Would love to chat about an opportunity at E2E Tech Corp."
})
log("Employer sends first message", code == 201 and res.get("success"))
msg1_id = res.get("data", {}).get("id")

# Employee replies
code, res = api("POST", f"/conversations/{conv_id}/messages", token=employee_token, body={
    "content": "Thanks so much! I'd love to hear more about the role. When would be a good time to connect?"
})
log("Employee replies to message", code == 201 and res.get("success"))
msg2_id = res.get("data", {}).get("id")

# Employee fetches thread first — this marks the employer's message as read
code, res = api("GET", f"/conversations/{conv_id}/messages", token=employee_token)
messages = res.get("data", [])
has_msg1 = any(m.get("id") == msg1_id for m in messages)
has_msg2 = any(m.get("id") == msg2_id for m in messages)
log("Both messages appear in thread (employee view)", code == 200 and has_msg1 and has_msg2,
    f"{len(messages)} message(s) in thread")

# Employer re-fetches — employer's msg should now show is_read=true (employee read it above)
# Employee's reply (msg2) should be marked read when employer fetches
code, res = api("GET", f"/conversations/{conv_id}/messages", token=employer_token)
messages = res.get("data", [])
msg1 = next((m for m in messages if m.get("id") == msg1_id), None)
msg2 = next((m for m in messages if m.get("id") == msg2_id), None)
log("Employer's message is_read after employee fetched thread", msg1 and msg1.get("is_read"),
    f"is_read={msg1.get('is_read') if msg1 else 'N/A'}")
log("Employee's reply is_read after employer fetched thread", msg2 and msg2.get("is_read"),
    f"is_read={msg2.get('is_read') if msg2 else 'N/A'}")

# ─────────────────────────────────────────────────────────────────
print("\n11. NOTIFICATIONS")

code, res = api("GET", "/notifications", token=employee_token)
notifs = res.get("data", {}).get("notifications", [])
unread = res.get("data", {}).get("unread_count", 0)
match_notif = any(n.get("type") == "match" for n in notifs)
msg_notif   = any(n.get("type") == "message" for n in notifs)
log("Employee has match notification", match_notif, f"{unread} unread notification(s)")
log("Employee has message notification", msg_notif)

# Mark all read
code, res = api("POST", "/notifications/read", token=employee_token, body={})
log("Mark all notifications read", code == 200 and res.get("success"))

code, res = api("GET", "/notifications", token=employee_token)
unread_after = res.get("data", {}).get("unread_count", 0)
log("Unread count drops to 0 after marking read", unread_after == 0)

# ─────────────────────────────────────────────────────────────────
print("\n12. PUBLIC PROFILE")

code, res = api("GET", f"/profiles/{employee_id}")
log("Public profile accessible without auth", code == 200 and res.get("success"))
log("Public profile returns employee role", res.get("data", {}).get("role") == "employee")

# ─────────────────────────────────────────────────────────────────
print(f"\n{'═'*55}")
if PASS:
    print("  ✅  ALL TESTS PASSED")
else:
    print("  ❌  SOME TESTS FAILED")
print(f"{'═'*55}\n")

sys.exit(0 if PASS else 1)
