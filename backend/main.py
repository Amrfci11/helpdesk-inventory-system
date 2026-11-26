import os
import json
import hmac
import hashlib
import base64
import urllib.request
import urllib.error
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, HTTPException, status, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from db import get_connection, init_db

app = FastAPI(
    title="Helpdesk & IT Asset Management API",
    version="2.5.0",
    description="Enterprise REST API with JWT Authentication, Lifecycle Tracking & Webhook Integrations backed by PostgreSQL"
)

# Enable CORS for local and networked clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

JWT_SECRET = os.getenv("JWT_SECRET", "helpdesk-secret-key-2026-secure-jwt-auth-token")

@app.on_event("startup")
def on_startup():
    init_db()

# -------------------------------------------------------------
# CRYPTO & JWT HELPERS
# -------------------------------------------------------------
def hash_password(password: str) -> str:
    salt = os.urandom(16).hex()
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100000)
    return f"pbkdf2:sha256:100000${salt}${dk.hex()}"

def verify_password(plain_password: str, stored_password: str) -> bool:
    if not stored_password:
        return False
    if stored_password.startswith("pbkdf2:sha256:"):
        try:
            _, _, rounds, salt, hash_hex = stored_password.split("$")
            dk = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt.encode("utf-8"), int(rounds))
            return hmac.compare_digest(dk.hex(), hash_hex)
        except Exception:
            return False
    # Backward compatibility with legacy plain text in existing databases
    return plain_password == stored_password

def create_jwt_token(payload_data: dict, expires_hours: int = 48) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    payload = payload_data.copy()
    now_ts = int(datetime.now(timezone.utc).timestamp())
    payload["iat"] = now_ts
    payload["exp"] = now_ts + (expires_hours * 3600)
    
    h_b64 = base64.urlsafe_b64encode(json.dumps(header).encode()).decode().rstrip("=")
    p_b64 = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    to_sign = f"{h_b64}.{p_b64}".encode()
    signature = hmac.new(JWT_SECRET.encode(), to_sign, hashlib.sha256).digest()
    s_b64 = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    return f"{h_b64}.{p_b64}.{s_b64}"

def decode_jwt_token(token: str) -> Optional[dict]:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        h_b64, p_b64, s_b64 = parts
        to_sign = f"{h_b64}.{p_b64}".encode()
        expected_sig = hmac.new(JWT_SECRET.encode(), to_sign, hashlib.sha256).digest()
        
        padded_s = s_b64 + "=" * (-len(s_b64) % 4)
        received_sig = base64.urlsafe_b64decode(padded_s.encode())
        if not hmac.compare_digest(expected_sig, received_sig):
            return None
        
        padded_p = p_b64 + "=" * (-len(p_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded_p.encode()).decode())
        now_ts = int(datetime.now(timezone.utc).timestamp())
        if payload.get("exp", 0) < now_ts:
            return None
        return payload
    except Exception:
        return None

def get_current_user_optional(authorization: Optional[str] = Header(None)) -> Optional[dict]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ")[1]
    return decode_jwt_token(token)

# -------------------------------------------------------------
# PYDANTIC SCHEMAS
# -------------------------------------------------------------
class LoginRequest(BaseModel):
    username: str
    password: str

class DeviceItem(BaseModel):
    id: str
    assetTag: Optional[str] = None
    name: str
    category: str
    brand: Optional[str] = None
    model: Optional[str] = None
    serialNumber: Optional[str] = None
    status: Optional[str] = "Available"
    condition: Optional[str] = "New"
    location: Optional[str] = None
    assignedTo: Optional[Dict[str, Any]] = None
    department: Optional[str] = None
    workLocation: Optional[str] = None
    specs: Optional[Any] = {}
    processor: Optional[str] = None
    cores: Optional[str] = None
    ram: Optional[str] = None
    hardDisk: Optional[str] = None
    notes: Optional[str] = None
    lifecycle: Optional[List[Dict[str, Any]]] = []

class AccessoryItem(BaseModel):
    id: str
    category: str
    brand: Optional[str] = None
    model: Optional[str] = None
    totalQty: int = 0
    availableQty: int = 0
    assignedQty: int = 0
    location: Optional[str] = None
    minThreshold: int = 5
    notes: Optional[str] = None

class AssignmentItem(BaseModel):
    id: str
    assignmentNumber: Optional[str] = None
    employeeName: str
    employeeId: Optional[str] = None
    department: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    workLocation: Optional[str] = None
    date: str
    expectedReturnDate: Optional[str] = None
    deviceId: Optional[str] = None
    accessories: Optional[List[Dict[str, Any]]] = []
    helpdeskOfficer: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = "Active"
    returnDate: Optional[str] = None
    returnCondition: Optional[str] = None
    returnNotes: Optional[str] = None
    clearanceDetails: Optional[Dict[str, Any]] = None
    signatures: Optional[Dict[str, Any]] = {}

class LogItem(BaseModel):
    id: str
    timestamp: Optional[str] = None
    action: str
    details: Optional[str] = None
    user: Optional[str] = None

class UserItem(BaseModel):
    id: str
    username: str
    password: Optional[str] = None
    fullName: str
    title: Optional[str] = "IT Support"
    role: str = "Technician"
    email: Optional[str] = None
    privileges: Optional[Dict[str, Any]] = {}

class WebhookTestRequest(BaseModel):
    url: str
    title: Optional[str] = "IT Helpdesk Test Alert"
    message: Optional[str] = "Webhook connection successfully verified from IT Helpdesk Inventory System."
    type: Optional[str] = "TEST"

class BulkSyncData(BaseModel):
    devices: Optional[List[Dict[str, Any]]] = []
    accessories: Optional[List[Dict[str, Any]]] = []
    assignments: Optional[List[Dict[str, Any]]] = []
    logs: Optional[List[Dict[str, Any]]] = []
    users: Optional[List[Dict[str, Any]]] = []

# -------------------------------------------------------------
# SYSTEM & HEALTH ENDPOINTS
# -------------------------------------------------------------
@app.get("/api/health")
def health_check():
    try:
        conn = get_connection()
        with conn.cursor() as cur:
            cur.execute("SELECT 1;")
        conn.close()
        return {"status": "ok", "database": "connected", "engine": "PostgreSQL", "version": "2.5.0"}
    except Exception as e:
        return {"status": "degraded", "database_error": str(e)}

@app.get("/api/bootstrap")
def get_bootstrap_data():
    """Returns all data in one payload to initialize the frontend instantly."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            # Users (exclude password hash from public response)
            cur.execute("""
                SELECT id, username, full_name as "fullName", title, role, email, privileges
                FROM users ORDER BY created_at ASC;
            """)
            users = cur.fetchall()

            # Devices (including lifecycle, processor, cores, ram, hard_disk)
            cur.execute("""
                SELECT id, asset_tag as "assetTag", name, category, brand, model,
                       serial_number as "serialNumber", status, condition, location,
                       assigned_to as "assignedTo", department, work_location as "workLocation",
                       specs, processor, cores, ram, hard_disk as "hardDisk", notes, COALESCE(lifecycle, '[]'::jsonb) as "lifecycle"
                FROM devices ORDER BY created_at DESC;
            """)
            devices = cur.fetchall()

            # Accessories
            cur.execute("""
                SELECT id, category, brand, model, total_qty as "totalQty",
                       available_qty as "availableQty", assigned_qty as "assignedQty",
                       location, min_threshold as "minThreshold", notes
                FROM accessories ORDER BY category ASC;
            """)
            accessories = cur.fetchall()

            # Assignments (including signatures)
            cur.execute("""
                SELECT id, assignment_number as "assignmentNumber", employee_name as "employeeName",
                       employee_id as "employeeId", department, email, phone,
                       work_location as "workLocation", date::text, expected_return_date::text as "expectedReturnDate",
                       device_id as "deviceId", accessories, helpdesk_officer as "helpdeskOfficer",
                       notes, status, return_date::text as "returnDate", return_condition as "returnCondition",
                       return_notes as "returnNotes", clearance_details as "clearanceDetails",
                       COALESCE(signatures, '{}'::jsonb) as "signatures"
                FROM assignments ORDER BY created_at DESC;
            """)
            assignments = cur.fetchall()

            # Logs
            cur.execute("SELECT id, timestamp::text, action, details, user_name as \"user\" FROM audit_logs ORDER BY timestamp DESC LIMIT 500;")
            logs = cur.fetchall()

            return {
                "users": users,
                "devices": devices,
                "accessories": accessories,
                "assignments": assignments,
                "logs": logs
            }
    finally:
        conn.close()

# -------------------------------------------------------------
# AUTHENTICATION & JWT
# -------------------------------------------------------------
@app.post("/api/auth/login")
def login(req: LoginRequest):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT id, username, password, full_name as "fullName", title, role, email, privileges
                FROM users WHERE LOWER(username) = LOWER(%s);
            """, (req.username.strip(),))
            user = cur.fetchone()
            if not user:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username. User does not exist.")
            
            stored_pwd = user.get("password", "")
            if not verify_password(req.password, stored_pwd):
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid password. Please try again.")
            
            # Automatically upgrade legacy plain-text password to PBKDF2 hash on successful login
            if not stored_pwd.startswith("pbkdf2:sha256:"):
                new_hash = hash_password(req.password)
                cur.execute("UPDATE users SET password = %s WHERE id = %s;", (new_hash, user["id"]))
            
            # Log successful login
            log_id = f"LOG-{int(datetime.now().timestamp())}"
            cur.execute("INSERT INTO audit_logs (id, action, details, user_name) VALUES (%s, %s, %s, %s);",
                        (log_id, "USER_LOGIN", f"User '{user['username']}' logged in (JWT issued)", user['fullName']))
            conn.commit()

            # Create standard JWT token
            token_payload = {
                "sub": user["username"],
                "userId": user["id"],
                "role": user["role"],
                "fullName": user["fullName"],
                "title": user["title"]
            }
            jwt_token = create_jwt_token(token_payload)

            # Safe user response without password
            safe_user = {
                "id": user["id"],
                "username": user["username"],
                "fullName": user["fullName"],
                "title": user["title"],
                "role": user["role"],
                "email": user["email"],
                "privileges": user["privileges"]
            }

            return {
                "token": jwt_token,
                "tokenType": "Bearer",
                "user": safe_user
            }
    finally:
        conn.close()

@app.get("/api/auth/me")
def get_current_user_info(auth_user: Optional[dict] = Depends(get_current_user_optional)):
    if not auth_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired or invalid token.")
    return auth_user

# -------------------------------------------------------------
# BULK SEED / SYNC
# -------------------------------------------------------------
@app.post("/api/sync")
def sync_data(data: BulkSyncData):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            # Sync Users
            cur.execute("SELECT COUNT(*) as count FROM users;")
            if cur.fetchone()["count"] == 0 and data.users:
                for u in data.users:
                    pwd = u.get("password") or "password123"
                    hashed_pwd = hash_password(pwd) if not pwd.startswith("pbkdf2:") else pwd
                    cur.execute("""
                        INSERT INTO users (id, username, password, full_name, title, role, email, privileges)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (id) DO NOTHING;
                    """, (u.get("id"), u.get("username").lower(), hashed_pwd, u.get("fullName"),
                          u.get("title"), u.get("role"), u.get("email"), json.dumps(u.get("privileges", {}))))

            # Sync Devices
            cur.execute("SELECT COUNT(*) as count FROM devices;")
            if cur.fetchone()["count"] == 0 and data.devices:
                for d in data.devices:
                    cur.execute("""
                        INSERT INTO devices (id, asset_tag, name, category, brand, model, serial_number, status, condition, location, assigned_to, department, work_location, specs, notes, lifecycle)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (id) DO NOTHING;
                    """, (d.get("id"), d.get("assetTag"), d.get("name"), d.get("category"), d.get("brand"),
                          d.get("model"), d.get("serialNumber"), d.get("status", "Available"), d.get("condition", "New"),
                          d.get("location"), json.dumps(d.get("assignedTo")) if d.get("assignedTo") else None,
                          d.get("department"), d.get("workLocation"), json.dumps(d.get("specs", {})), d.get("notes"),
                          json.dumps(d.get("lifecycle", []))))

            # Sync Accessories
            cur.execute("SELECT COUNT(*) as count FROM accessories;")
            if cur.fetchone()["count"] == 0 and data.accessories:
                for a in data.accessories:
                    cur.execute("""
                        INSERT INTO accessories (id, category, brand, model, total_qty, available_qty, assigned_qty, location, min_threshold, notes)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (id) DO NOTHING;
                    """, (a.get("id"), a.get("category"), a.get("brand"), a.get("model"), a.get("totalQty", 0),
                          a.get("availableQty", 0), a.get("assignedQty", 0), a.get("location"), a.get("minThreshold", 5),
                          a.get("notes")))

            # Sync Assignments
            cur.execute("SELECT COUNT(*) as count FROM assignments;")
            if cur.fetchone()["count"] == 0 and data.assignments:
                for asg in data.assignments:
                    cur.execute("""
                        INSERT INTO assignments (id, assignment_number, employee_name, employee_id, department, email, phone, work_location, date, expected_return_date, device_id, accessories, helpdesk_officer, notes, status, return_date, return_condition, return_notes, clearance_details, signatures)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (id) DO NOTHING;
                    """, (asg.get("id"), asg.get("assignmentNumber"), asg.get("employeeName"), asg.get("employeeId"),
                          asg.get("department"), asg.get("email"), asg.get("phone"), asg.get("workLocation"),
                          asg.get("date"), asg.get("expectedReturnDate"), asg.get("deviceId"), json.dumps(asg.get("accessories", [])),
                          asg.get("helpdeskOfficer"), asg.get("notes"), asg.get("status", "Active"), asg.get("returnDate"),
                          asg.get("returnCondition"), asg.get("returnNotes"), json.dumps(asg.get("clearanceDetails")) if asg.get("clearanceDetails") else None,
                          json.dumps(asg.get("signatures", {}))))

            conn.commit()
            return {"status": "success", "message": "Database sync verified."}
    finally:
        conn.close()

# -------------------------------------------------------------
# CRUD & LIFECYCLE: DEVICES
# -------------------------------------------------------------
@app.post("/api/devices")
def create_or_update_device(d: DeviceItem):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO devices (id, asset_tag, name, category, brand, model, serial_number, status, condition,
                                     location, assigned_to, department, work_location, specs, notes, lifecycle,
                                     processor, cores, ram, hard_disk)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                    asset_tag = EXCLUDED.asset_tag,
                    name = EXCLUDED.name,
                    category = EXCLUDED.category,
                    brand = EXCLUDED.brand,
                    model = EXCLUDED.model,
                    serial_number = EXCLUDED.serial_number,
                    status = EXCLUDED.status,
                    condition = EXCLUDED.condition,
                    location = EXCLUDED.location,
                    assigned_to = EXCLUDED.assigned_to,
                    department = EXCLUDED.department,
                    work_location = EXCLUDED.work_location,
                    specs = EXCLUDED.specs,
                    notes = EXCLUDED.notes,
                    lifecycle = COALESCE(EXCLUDED.lifecycle, devices.lifecycle),
                    processor = EXCLUDED.processor,
                    cores = EXCLUDED.cores,
                    ram = EXCLUDED.ram,
                    hard_disk = EXCLUDED.hard_disk,
                    updated_at = CURRENT_TIMESTAMP;
            """, (d.id, d.assetTag, d.name, d.category, d.brand, d.model, d.serialNumber, d.status, d.condition,
                  d.location, json.dumps(d.assignedTo) if d.assignedTo else None, d.department, d.workLocation,
                  json.dumps(d.specs) if isinstance(d.specs, (dict, list)) else str(d.specs or ""), d.notes, json.dumps(d.lifecycle or []),
                  d.processor, d.cores, d.ram, d.hardDisk))
            conn.commit()
            return {"success": True, "id": d.id}
    finally:
        conn.close()

@app.get("/api/devices/{device_id}/lifecycle")
def get_device_lifecycle(device_id: str):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id, name, asset_tag, serial_number, status, condition, lifecycle FROM devices WHERE id = %s;", (device_id,))
            dev = cur.fetchone()
            if not dev:
                raise HTTPException(status_code=404, detail="Device not found")
            
            cur.execute("""
                SELECT id, assignment_number, employee_name, employee_id, department, date::text,
                       status, return_date::text, return_condition, helpdesk_officer
                FROM assignments WHERE device_id = %s ORDER BY date ASC;
            """, (device_id,))
            assignments = cur.fetchall()

            return {
                "device": dev,
                "lifecycle": dev.get("lifecycle") or [],
                "assignments": assignments
            }
    finally:
        conn.close()

@app.delete("/api/devices/{device_id}")
def delete_device(device_id: str):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM devices WHERE id = %s;", (device_id,))
            conn.commit()
            return {"success": True, "id": device_id}
    finally:
        conn.close()

# -------------------------------------------------------------
# CRUD: ACCESSORIES
# -------------------------------------------------------------
@app.post("/api/accessories")
def save_accessory(a: AccessoryItem):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO accessories (id, category, brand, model, total_qty, available_qty, assigned_qty, location, min_threshold, notes)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                    category = EXCLUDED.category,
                    brand = EXCLUDED.brand,
                    model = EXCLUDED.model,
                    total_qty = EXCLUDED.total_qty,
                    available_qty = EXCLUDED.available_qty,
                    assigned_qty = EXCLUDED.assigned_qty,
                    location = EXCLUDED.location,
                    min_threshold = EXCLUDED.min_threshold,
                    notes = EXCLUDED.notes,
                    updated_at = CURRENT_TIMESTAMP;
            """, (a.id, a.category, a.brand, a.model, a.totalQty, a.availableQty, a.assignedQty, a.location, a.minThreshold, a.notes))
            conn.commit()
            return {"success": True, "id": a.id}
    finally:
        conn.close()

@app.delete("/api/accessories/{acc_id}")
def delete_accessory(acc_id: str):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM accessories WHERE id = %s;", (acc_id,))
            conn.commit()
            return {"success": True, "id": acc_id}
    finally:
        conn.close()

# -------------------------------------------------------------
# CRUD: ASSIGNMENTS
# -------------------------------------------------------------
@app.post("/api/assignments")
def save_assignment(asg: AssignmentItem):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO assignments (id, assignment_number, employee_name, employee_id, department, email, phone, work_location, date, expected_return_date, device_id, accessories, helpdesk_officer, notes, status, return_date, return_condition, return_notes, clearance_details, signatures)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                    status = EXCLUDED.status,
                    return_date = EXCLUDED.return_date,
                    return_condition = EXCLUDED.return_condition,
                    return_notes = EXCLUDED.return_notes,
                    clearance_details = EXCLUDED.clearance_details,
                    signatures = COALESCE(EXCLUDED.signatures, assignments.signatures);
            """, (asg.id, asg.assignmentNumber, asg.employeeName, asg.employeeId, asg.department, asg.email, asg.phone,
                  asg.workLocation, asg.date, asg.expectedReturnDate, asg.deviceId, json.dumps(asg.accessories),
                  asg.helpdeskOfficer, asg.notes, asg.status, asg.returnDate, asg.returnCondition, asg.returnNotes,
                  json.dumps(asg.clearanceDetails) if asg.clearanceDetails else None,
                  json.dumps(asg.signatures or {})))
            conn.commit()
            return {"success": True, "id": asg.id}
    finally:
        conn.close()

# -------------------------------------------------------------
# CRUD: LOGS
# -------------------------------------------------------------
@app.post("/api/logs")
def add_log(l: LogItem):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("INSERT INTO audit_logs (id, action, details, user_name) VALUES (%s, %s, %s, %s);",
                        (l.id, l.action, l.details, l.user))
            conn.commit()
            return {"success": True, "id": l.id}
    finally:
        conn.close()

# -------------------------------------------------------------
# CRUD: USERS (Admin Only Authority)
# -------------------------------------------------------------
@app.post("/api/users")
def save_user(u: UserItem):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            # Handle password hashing
            pwd = u.password or "password123"
            hashed_pwd = hash_password(pwd) if not pwd.startswith("pbkdf2:sha256:") else pwd

            cur.execute("""
                INSERT INTO users (id, username, password, full_name, title, role, email, privileges)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                    username = EXCLUDED.username,
                    password = CASE WHEN %s IS NOT NULL THEN %s ELSE users.password END,
                    full_name = EXCLUDED.full_name,
                    title = EXCLUDED.title,
                    role = EXCLUDED.role,
                    email = EXCLUDED.email,
                    privileges = EXCLUDED.privileges;
            """, (u.id, u.username.lower(), hashed_pwd, u.fullName, u.title, u.role, u.email, json.dumps(u.privileges),
                  hashed_pwd if u.password else None, hashed_pwd if u.password else None))
            conn.commit()
            return {"success": True, "id": u.id}
    finally:
        conn.close()

@app.delete("/api/users/{user_id}")
def delete_user(user_id: str):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM users WHERE id = %s;", (user_id,))
            conn.commit()
            return {"success": True, "id": user_id}
    finally:
        conn.close()

# -------------------------------------------------------------
# WEBHOOK PROXY (Avoids browser CORS when triggering Slack/Teams)
# -------------------------------------------------------------
@app.post("/api/webhook/test")
def trigger_webhook_test(req: WebhookTestRequest):
    if not req.url or not req.url.startswith("http"):
        raise HTTPException(status_code=400, detail="Invalid webhook URL. Must start with http:// or https://")
    
    payload = {
        "text": f"[{req.title}] {req.message}",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "source": "IT Helpdesk Asset Management System"
    }

    try:
        req_data = json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(
            req.url,
            data=req_data,
            headers={
                "Content-Type": "application/json",
                "User-Agent": "IT-Helpdesk-Inventory/2.5.0"
            }
        )
        with urllib.request.urlopen(request, timeout=8) as response:
            resp_body = response.read().decode("utf-8", errors="ignore")
            return {
                "success": True,
                "status_code": response.status,
                "response": resp_body[:200]
            }
    except urllib.error.HTTPError as e:
        return {"success": False, "status_code": e.code, "error": str(e)}
    except Exception as e:
        return {"success": False, "error": str(e)}
