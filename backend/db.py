import os
import time
import json
import psycopg2
from psycopg2.extras import RealDictCursor

DB_HOST = os.getenv("DB_HOST", "db")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_NAME = os.getenv("DB_NAME", "helpdesk_db")
DB_USER = os.getenv("DB_USER", "helpdesk_user")
DB_PASSWORD = os.getenv("DB_PASSWORD", "helpdesk_secure_pass_2026")

def get_connection():
    """Establish and return a connection to PostgreSQL with retry logic."""
    retries = 10
    while retries > 0:
        try:
            conn = psycopg2.connect(
                host=DB_HOST,
                port=DB_PORT,
                dbname=DB_NAME,
                user=DB_USER,
                password=DB_PASSWORD,
                cursor_factory=RealDictCursor
            )
            return conn
        except Exception as e:
            retries -= 1
            print(f"Waiting for PostgreSQL database... ({retries} retries left): {e}")
            time.sleep(2)
    raise RuntimeError("Could not connect to PostgreSQL after multiple retries.")

def init_db():
    """Initialize database tables if they do not exist."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            # 1. Users Table
            cur.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id VARCHAR(50) PRIMARY KEY,
                    username VARCHAR(50) UNIQUE NOT NULL,
                    password VARCHAR(255) NOT NULL,
                    full_name VARCHAR(100) NOT NULL,
                    title VARCHAR(100),
                    role VARCHAR(50) NOT NULL,
                    email VARCHAR(100),
                    privileges JSONB DEFAULT '{}'::jsonb,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """)

            # 2. Devices Table
            cur.execute("""
                CREATE TABLE IF NOT EXISTS devices (
                    id VARCHAR(50) PRIMARY KEY,
                    asset_tag VARCHAR(50) UNIQUE,
                    name VARCHAR(100) NOT NULL,
                    category VARCHAR(50) NOT NULL,
                    brand VARCHAR(50),
                    model VARCHAR(100),
                    serial_number VARCHAR(100),
                    status VARCHAR(50) DEFAULT 'Available',
                    condition VARCHAR(50) DEFAULT 'New',
                    location VARCHAR(100),
                    assigned_to JSONB DEFAULT NULL,
                    department VARCHAR(100),
                    work_location VARCHAR(100),
                    specs JSONB DEFAULT '{}'::jsonb,
                    notes TEXT,
                    lifecycle JSONB DEFAULT '[]'::jsonb,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """)

            # 3. Accessories Table
            cur.execute("""
                CREATE TABLE IF NOT EXISTS accessories (
                    id VARCHAR(50) PRIMARY KEY,
                    category VARCHAR(50) NOT NULL,
                    brand VARCHAR(50),
                    model VARCHAR(100),
                    total_qty INTEGER DEFAULT 0,
                    available_qty INTEGER DEFAULT 0,
                    assigned_qty INTEGER DEFAULT 0,
                    location VARCHAR(100),
                    min_threshold INTEGER DEFAULT 5,
                    notes TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """)

            # 4. Assignments Table
            cur.execute("""
                CREATE TABLE IF NOT EXISTS assignments (
                    id VARCHAR(50) PRIMARY KEY,
                    assignment_number VARCHAR(50) UNIQUE,
                    employee_name VARCHAR(100) NOT NULL,
                    employee_id VARCHAR(50),
                    department VARCHAR(100),
                    email VARCHAR(100),
                    phone VARCHAR(50),
                    work_location VARCHAR(100),
                    date DATE NOT NULL,
                    expected_return_date DATE,
                    device_id VARCHAR(50),
                    accessories JSONB DEFAULT '[]'::jsonb,
                    helpdesk_officer VARCHAR(100),
                    notes TEXT,
                    status VARCHAR(50) DEFAULT 'Active',
                    return_date DATE,
                    return_condition VARCHAR(50),
                    return_notes TEXT,
                    clearance_details JSONB DEFAULT NULL,
                    signatures JSONB DEFAULT '{}'::jsonb,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """)

            # 5. Audit Logs Table
            cur.execute("""
                CREATE TABLE IF NOT EXISTS audit_logs (
                    id VARCHAR(50) PRIMARY KEY,
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    action VARCHAR(100) NOT NULL,
                    details TEXT,
                    user_name VARCHAR(100)
                );
            """)

            # 6. System Settings Table
            cur.execute("""
                CREATE TABLE IF NOT EXISTS system_settings (
                    key VARCHAR(50) PRIMARY KEY,
                    value JSONB NOT NULL,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """)

            # Automatic Schema Migrations for existing databases
            cur.execute("ALTER TABLE devices ADD COLUMN IF NOT EXISTS lifecycle JSONB DEFAULT '[]'::jsonb;")
            cur.execute("ALTER TABLE devices ADD COLUMN IF NOT EXISTS processor VARCHAR(100);")
            cur.execute("ALTER TABLE devices ADD COLUMN IF NOT EXISTS cores VARCHAR(50);")
            cur.execute("ALTER TABLE devices ADD COLUMN IF NOT EXISTS ram VARCHAR(50);")
            cur.execute("ALTER TABLE devices ADD COLUMN IF NOT EXISTS hard_disk VARCHAR(100);")
            cur.execute("ALTER TABLE assignments ADD COLUMN IF NOT EXISTS signatures JSONB DEFAULT '{}'::jsonb;")
            cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);")

            conn.commit()
            print("PostgreSQL tables verified and initialized successfully.")
    finally:
        conn.close()
