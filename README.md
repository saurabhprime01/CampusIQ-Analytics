# CampusIQ – AI College Performance Analytics Platform

**CampusIQ** is a cloud-based academic performance analytics platform built for modern colleges and universities. It allows administrators, heads of departments, faculty, students, and parents to analyze academic achievements, log grades, clean large student datasets via automated pipelines, and leverage machine learning models to forecast student failure risks and placement readiness indices.

---

## ⚡ Tech Stack

*   **Frontend**: Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS v4, Recharts (visualizations), Lucide React (icons).
*   **Backend**: FastAPI (Python 3.13), SQLAlchemy ORM, Uvicorn, SQLite (local development) / PostgreSQL (production-ready).
*   **Data Science & AI**: Pandas (cleansing & ingestion), NumPy (vectorized calculations), Scikit-learn (Random Forest classification, Ridge regression).
*   **Report Generation**: ReportLab PDF (multipage scorecards), Pandas ExcelWriter (roster dumps).

---

## 🏗️ Architecture

```mermaid
graph TD
    User[Client Browser / Next.js SPA] -->|HTTPS Requests| API[FastAPI Gateway]
    API -->|Authorization Dependecy| JWT[JWT Token Validator & Role Guard]
    API -->|Read/Write Operations| DB[(SQLite / PostgreSQL ORM)]
    API -->|Spreadsheet Cleansing| Pandas[Pandas Ingest Pipeline]
    API -->|Predictive Inference| ML[Scikit-learn RandomForest & Ridge]
    API -->|Document Generation| RepGen[ReportLab PDF & openpyxl Writer]
```

---

## 🔑 Pre-seeded Sandbox Credentials

The platform initializes and seeds a complete set of mock department, student, grade, and attendance records on startup. You can log in using any of the following accounts:

| Role | Email | Password | Scope / Permissions |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@campusiq.edu` | `Password@123` | Complete CRUD, department configuration, raw CSV/Excel imports. |
| **Executive Principal** | `principal@campusiq.edu` | `Password@123` | Institutional standing, department rankings, placement logs. |
| **Dean** | `dean@campusiq.edu` | `Password@123` | College-wide indicators, dropout stats, graduation charts. |
| **HOD CS** | `hod.cs@campusiq.edu` | `Password@123` | Department stats, semester CGPA averages, faculty directory. |
| **Faculty CS** | `faculty.cs@campusiq.edu` | `Password@123` | Taught subjects rosters, record internal & end-sem student marks. |
| **Student** | `student@campusiq.edu` | `Password@123` | Personal scorecard, expected GPA predictions, AI feedback. |
| **Parent** | `parent@campusiq.edu` | `Password@123` | Ward attendance tracking, alert dials, teacher remarks. |

---

## ⚙️ Environment Variables

### Backend (`/backend/.env`)
```bash
# Set database url (Defaults to SQLite campusiq.db if left blank)
DATABASE_URL=sqlite:///./campusiq.db
JWT_SECRET_KEY=supersecretcampusiqanalyticsplatformkey123
```

### Frontend (`/frontend/.env.local`)
```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 🚀 Running Locally

### 1. Launch the Backend API
Navigate to `/backend` directory:
```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Start the FastAPI Uvicorn Server
uvicorn app.main:app --reload --port 8000
```
*   The server will run on `http://localhost:8000`.
*   Swagger Interactive API docs are available at `http://localhost:8000/docs`.

### 2. Launch the Next.js Frontend
Navigate to `/frontend` directory:
```bash
# 1. Install dependencies
npm install

# 2. Run the Next.js Dev Server
npm run dev
```
*   The web application will run on `http://localhost:3000`.

---

## 🧪 Testing

The backend includes a comprehensive test suite (using `pytest` and `httpx` test clients) to verify authentication JWT routines, file parsing, and Scikit-learn prediction endpoints:

```bash
# Run tests from the project root
python -m pytest backend/test_api.py
```

---

## 💾 CSV Ingest Header Guide

When importing student marks inside the **Admin Dashboard > Data Imports** panel, ensure your file contains the following exact headers:
`roll_number`, `first_name`, `last_name`, `email`, `department_code`, `department_name`, `semester_number`, `academic_year`, `subject_code`, `subject_name`, `exam_type`, `marks_obtained`, `max_marks`.

*Example rows:*
```csv
roll_number,first_name,last_name,email,department_code,department_name,semester_number,academic_year,subject_code,subject_name,exam_type,marks_obtained,max_marks
ROLL-CS-TEST-999,Jane,Doe,janedoe@campusiq.edu,CS,Computer Science,3,2025-2026,CS-301,Data Structures,end_sem,85.0,100
ROLL-CS-TEST-999,Jane,Doe,janedoe@campusiq.edu,CS,Computer Science,3,2025-2026,CS-301,Data Structures,internal_1,18.0,20
```
