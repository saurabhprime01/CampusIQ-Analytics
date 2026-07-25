import os
import io
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.models import User, Student, Department, Semester, Subject, Mark

# Setup test database (file-based for test to share across connections)
TEST_DB_FILE = "./test.db"
SQLALCHEMY_DATABASE_URL = f"sqlite:///{TEST_DB_FILE}"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Import all models to register with Base.metadata
from app.models import User, Student, Department, Semester, Course, Subject, Faculty, Enrollment, Attendance, Mark, Placement, AdvisingLog

# Override get_db dependency
def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    # Remove existing test db file if any
    if os.path.exists(TEST_DB_FILE):
        os.remove(TEST_DB_FILE)
        
    Base.metadata.create_all(bind=engine)
    # Pre-seed minimal requirements (Semester and Department)
    db = TestingSessionLocal()
    sem = Semester(number=1, academic_year="2025-2026")
    dept = Department(name="Computer Science", code="CS", description="CSE")
    db.add(sem)
    db.add(dept)
    db.commit()
    yield
    db.close()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    # Clean up file
    if os.path.exists(TEST_DB_FILE):
        try:
            os.remove(TEST_DB_FILE)
        except Exception:
            pass

client = TestClient(app)

def test_signup_and_login():
    # 1. Signup
    signup_payload = {
        "email": "test_student@campusiq.edu",
        "first_name": "Test",
        "last_name": "Student",
        "password": "Password@123",
        "role": "student"
    }
    response = client.post("/api/auth/signup", json=signup_payload)
    assert response.status_code == 201
    assert response.json()["email"] == "test_student@campusiq.edu"

    # 2. Login
    login_payload = {
        "email": "test_student@campusiq.edu",
        "password": "Password@123"
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 200
    token_data = response.json()
    assert "access_token" in token_data
    assert token_data["role"] == "student"

def test_get_me():
    # Log in to get token
    login_payload = {
        "email": "test_student@campusiq.edu",
        "password": "Password@123"
    }
    login_response = client.post("/api/auth/login", json=login_payload)
    token = login_response.json()["access_token"]

    headers = {"Authorization": f"Bearer {token}"}
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200
    assert response.json()["email"] == "test_student@campusiq.edu"

def test_csv_import_admin():
    # 1. Sign up admin user
    signup_admin = {
        "email": "test_admin@campusiq.edu",
        "first_name": "System",
        "last_name": "Admin",
        "password": "Password@123",
        "role": "admin"
    }
    client.post("/api/auth/signup", json=signup_admin)

    # 2. Log in admin
    login_response = client.post("/api/auth/login", json={
        "email": "test_admin@campusiq.edu",
        "password": "Password@123"
    })
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 3. Create mock CSV content
    # Header: roll_number,first_name,last_name,email,department_code,department_name,semester_number,academic_year,subject_code,subject_name,exam_type,marks_obtained,max_marks
    csv_content = """roll_number,first_name,last_name,email,department_code,department_name,semester_number,academic_year,subject_code,subject_name,exam_type,marks_obtained,max_marks
ROLL-CS-TEST-999,Jane,Doe,janedoe@campusiq.edu,CS,Computer Science,3,2025-2026,CS-301,Data Structures,end_sem,85.0,100
ROLL-CS-TEST-999,Jane,Doe,janedoe@campusiq.edu,CS,Computer Science,3,2025-2026,CS-301,Data Structures,internal_1,18.0,20
"""
    file = ("test_grades.csv", io.BytesIO(csv_content.encode('utf-8')), "text/csv")
    
    response = client.post(
        "/api/analytics/import",
        files={"file": file},
        headers=headers
    )
    assert response.status_code == 200
    assert response.json()["status"] == "success"
    assert response.json()["data"]["records_processed"] == 2

def test_analytics_and_predictions():
    # Log in test_admin
    login_response = client.post("/api/auth/login", json={
        "email": "test_admin@campusiq.edu",
        "password": "Password@123"
    })
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Get student list
    students_res = client.get("/api/students/", headers=headers)
    assert students_res.status_code == 200
    students = students_res.json()
    assert len(students) > 0

    student_id = students[0]["id"]

    # Test predictive capabilities
    pred_res = client.get(f"/api/students/{student_id}/predict", headers=headers)
    assert pred_res.status_code == 200
    pred_data = pred_res.json()
    assert "at_risk_probability" in pred_data
    assert "predicted_cgpa" in pred_data
    assert "placement_readiness_score" in pred_data
    assert "recommendations" in pred_data

    # Test dashboard stats
    stats_res = client.get(f"/api/students/{student_id}/stats", headers=headers)
    assert stats_res.status_code == 200
    stats_data = stats_res.json()
    assert "cgpa" in stats_data
    assert "attendance_pct" in stats_data
    assert "weak_subjects" in stats_data
