import json
from datetime import datetime
from typing import Optional, List, Dict, Any
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from db import get_connection, init_db

app = FastAPI(
    title="Helpdesk & IT Asset Management API",
    version="2.0.0",
    description="Enterprise REST API backed by PostgreSQL"
)

# Enable CORS for local and networked clients
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    init_db()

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
    specs: Optional[Dict[str, Any]] = {}
    notes: Optional[str] = None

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

class LogItem(BaseModel):
    id: str
    timestamp: Optional[str] = None
    action: str
    details: Optional[str] = None
    user: Optional[str] = None

class UserItem(BaseModel):
    id: str
    username: str
    password: str
    fullName: str
    title: Optional[str] = "IT Support"
    role: str = "Technician"
    email: Optional[str] = None
    privileges: Optional[Dict[str, Any]] = {}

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
        return {"status": "ok", "database": "connected", "engine": "PostgreSQL"}
    except Exception as e:
        return {"status": "degraded", "database_error": str(e)}

@app.get("/api/bootstrap")
def get_bootstrap_data():
    """Returns all data in one payload to initialize the frontend instantly."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            # Users
            cur.execute("SELECT id, username, password, full_name as \"fullName\", title, role, email, privileges FROM users ORDER BY created_at ASC;")
            users = cur.fetchall()

            # Devices
            cur.execute("""
                SELECT id, asset_tag as "assetTag", name, category, brand, model,
                       serial_number as "serialNumber", status, condition, location,
                       assigned_to as "assignedTo", department, work_location as "workLocation",
                       specs, notes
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

            # Assignments
            cur.execute("""
                SELECT id, assignment_number as "assignmentNumber", employee_name as "employeeName",
                       employee_id as "employeeId", department, email, phone,
                       work_location as "workLocation", date::text, expected_return_date::text as "expectedReturnDate",
                       device_id as "deviceId", accessories, helpdesk_officer as "helpdeskOfficer",
                       notes, status, return_date::text as "returnDate", return_condition as "returnCondition",
                       return_notes as "returnNotes", clearance_details as "clearanceDetails"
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
# AUTHENTICATION
# -------------------------------------------------------------
@app.post("/api/auth/login")
def login(req: LoginRequest):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id, username, password, full_name as \"fullName\", title, role, email, privileges FROM users WHERE LOWER(username) = LOWER(%s);", (req.username.strip(),))
            user = cur.fetchone()
            if not user:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username. User does not exist.")
            if user["password"] != req.password:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid password. Please try again.")
            
            # Log action
            log_id = f"LOG-{int(datetime.now().timestamp())}"
            cur.execute("INSERT INTO audit_logs (id, action, details, user_name) VALUES (%s, %s, %s, %s);",
                        (log_id, "USER_LOGIN", f"User '{user['username']}' logged in via API", user['fullName']))
            conn.commit()

            return user
    finally:
        conn.close()

# -------------------------------------------------------------
# BULK SEED / SYNC (Used on initial migration from local storage)
# -------------------------------------------------------------
@app.post("/api/sync")
def sync_data(data: BulkSyncData):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            # Sync Users if empty
            cur.execute("SELECT COUNT(*) as count FROM users;")
            if cur.fetchone()["count"] == 0 and data.users:
                for u in data.users:
                    cur.execute("""
                        INSERT INTO users (id, username, password, full_name, title, role, email, privileges)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (id) DO NOTHING;
                    """, (u.get("id"), u.get("username").lower(), u.get("password"), u.get("fullName"),
                          u.get("title"), u.get("role"), u.get("email"), json.dumps(u.get("privileges", {}))))

            # Sync Devices if empty
            cur.execute("SELECT COUNT(*) as count FROM devices;")
            if cur.fetchone()["count"] == 0 and data.devices:
                for d in data.devices:
                    cur.execute("""
                        INSERT INTO devices (id, asset_tag, name, category, brand, model, serial_number, status, condition, location, assigned_to, department, work_location, specs, notes)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (id) DO NOTHING;
                    """, (d.get("id"), d.get("assetTag"), d.get("name"), d.get("category"), d.get("brand"),
                          d.get("model"), d.get("serialNumber"), d.get("status", "Available"), d.get("condition", "New"),
                          d.get("location"), json.dumps(d.get("assignedTo")) if d.get("assignedTo") else None,
                          d.get("department"), d.get("workLocation"), json.dumps(d.get("specs", {})), d.get("notes")))

            # Sync Accessories if empty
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

            # Sync Assignments if empty
            cur.execute("SELECT COUNT(*) as count FROM assignments;")
            if cur.fetchone()["count"] == 0 and data.assignments:
                for asg in data.assignments:
                    cur.execute("""
                        INSERT INTO assignments (id, assignment_number, employee_name, employee_id, department, email, phone, work_location, date, expected_return_date, device_id, accessories, helpdesk_officer, notes, status, return_date, return_condition, return_notes, clearance_details)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (id) DO NOTHING;
                    """, (asg.get("id"), asg.get("assignmentNumber"), asg.get("employeeName"), asg.get("employeeId"),
                          asg.get("department"), asg.get("email"), asg.get("phone"), asg.get("workLocation"),
                          asg.get("date"), asg.get("expectedReturnDate"), asg.get("deviceId"), json.dumps(asg.get("accessories", [])),
                          asg.get("helpdeskOfficer"), asg.get("notes"), asg.get("status", "Active"), asg.get("returnDate"),
                          asg.get("returnCondition"), asg.get("returnNotes"), json.dumps(asg.get("clearanceDetails")) if asg.get("clearanceDetails") else None))

            conn.commit()
            return {"status": "success", "message": "Database sync verified."}
    finally:
        conn.close()

# -------------------------------------------------------------
# CRUD: DEVICES
# -------------------------------------------------------------
@app.post("/api/devices")
def create_device(d: DeviceItem):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO devices (id, asset_tag, name, category, brand, model, serial_number, status, condition, location, assigned_to, department, work_location, specs, notes)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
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
                    updated_at = CURRENT_TIMESTAMP;
            """, (d.id, d.assetTag, d.name, d.category, d.brand, d.model, d.serialNumber, d.status, d.condition,
                  d.location, json.dumps(d.assignedTo) if d.assignedTo else None, d.department, d.workLocation,
                  json.dumps(d.specs), d.notes))
            conn.commit()
            return {"success": True, "id": d.id}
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
                INSERT INTO assignments (id, assignment_number, employee_name, employee_id, department, email, phone, work_location, date, expected_return_date, device_id, accessories, helpdesk_officer, notes, status, return_date, return_condition, return_notes, clearance_details)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                    status = EXCLUDED.status,
                    return_date = EXCLUDED.return_date,
                    return_condition = EXCLUDED.return_condition,
                    return_notes = EXCLUDED.return_notes,
                    clearance_details = EXCLUDED.clearance_details;
            """, (asg.id, asg.assignmentNumber, asg.employeeName, asg.employeeId, asg.department, asg.email, asg.phone,
                  asg.workLocation, asg.date, asg.expectedReturnDate, asg.deviceId, json.dumps(asg.accessories),
                  asg.helpdeskOfficer, asg.notes, asg.status, asg.returnDate, asg.returnCondition, asg.returnNotes,
                  json.dumps(asg.clearanceDetails) if asg.clearanceDetails else None))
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
# CRUD: USERS
# -------------------------------------------------------------
@app.post("/api/users")
def save_user(u: UserItem):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                INSERT INTO users (id, username, password, full_name, title, role, email, privileges)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                    username = EXCLUDED.username,
                    password = EXCLUDED.password,
                    full_name = EXCLUDED.full_name,
                    title = EXCLUDED.title,
                    role = EXCLUDED.role,
                    email = EXCLUDED.email,
                    privileges = EXCLUDED.privileges;
            """, (u.id, u.username.lower(), u.password, u.fullName, u.title, u.role, u.email, json.dumps(u.privileges)))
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
