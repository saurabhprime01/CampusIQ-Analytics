import random
from datetime import date, datetime, timedelta
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import engine, Base, SessionLocal
from .models import User, Department, Semester, Course, Subject, Student, Faculty, Enrollment, Attendance, Mark, Placement
from .auth import get_password_hash
from .services.ml_engine import train_models_on_synthetic_data

# Import routers
from .routers import auth, students, faculty, departments, analytics

# Initialize App
app = FastAPI(
    title="CampusIQ API",
    description="SaaS AI College Performance Analytics Platform Backend",
    version="1.0.0"
)

# CORS Middleware config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all for local development, configure strictly in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router)
app.include_router(students.router)
app.include_router(faculty.router)
app.include_router(departments.router)
app.include_router(analytics.router)

# Seed Mock Data Function
def seed_mock_data(db: Session):
    # Check if database is already seeded
    if db.query(User).count() > 0:
        print("Database already contains data. Skipping seeding.")
        return

    print("Seeding database with modern mock records for CampusIQ...")
    random.seed(42)

    # 1. Create Semesters
    semesters = []
    for i in range(1, 9):
        sem = Semester(
            number=i,
            academic_year="2025-2026",
            start_date=date(2025, 7, 1) + timedelta(days=(i-1)*120),
            end_date=date(2025, 11, 30) + timedelta(days=(i-1)*120)
        )
        db.add(sem)
        semesters.append(sem)
    db.commit()
    for s in semesters: db.refresh(s)

    # 2. Create Departments
    dept_info = [
        {"name": "Computer Science & Engineering", "code": "CS", "desc": "Algorithms, Systems, AI, and Software Engineering"},
        {"name": "Electronics & Communication", "code": "EC", "desc": "Signals, Microprocessors, Systems, and IoT Device Engineering"},
        {"name": "Electrical Engineering", "code": "EE", "desc": "Power Grids, Control Systems, Electromagnetics"},
        {"name": "Mechanical Engineering", "code": "ME", "desc": "Thermodynamics, Fluid Dynamics, CAD/CAM, Robotics"}
    ]
    depts = []
    for d in dept_info:
        dept = Department(name=d["name"], code=d["code"], description=d["desc"])
        db.add(dept)
        depts.append(dept)
    db.commit()
    for d in depts: db.refresh(d)

    # 3. Create Courses
    courses = []
    for d in depts:
        course = Course(
            name=f"Bachelor of Technology in {d.name}",
            code=f"BTECH-{d.code}",
            credits=24,
            department_id=d.id
        )
        db.add(course)
        courses.append(course)
    db.commit()
    for c in courses: db.refresh(c)

    # 4. Create Stakeholder Users (all roles)
    password_hash = get_password_hash("Password@123")
    
    users_to_create = [
        # Admin / Super Admin
        {"email": "admin@campusiq.edu", "first": "Saurabh", "last": "Prime", "role": "admin"},
        # Principal
        {"email": "principal@campusiq.edu", "first": "Dr. Ramesh", "last": "Chandra", "role": "principal"},
        # Dean
        {"email": "dean@campusiq.edu", "first": "Dr. Savita", "last": "Mehta", "role": "dean"},
        # HODs
        {"email": "hod.cs@campusiq.edu", "first": "Dr. Alok", "last": "Nath", "role": "hod", "dept": "CS"},
        {"email": "hod.ec@campusiq.edu", "first": "Dr. Vikas", "last": "Gupta", "role": "hod", "dept": "EC"},
        # Faculty
        {"email": "faculty.cs@campusiq.edu", "first": "Prof. Amit", "last": "Sharma", "role": "faculty", "dept": "CS", "desg": "Associate Professor"},
        {"email": "faculty.ec@campusiq.edu", "first": "Prof. Ritu", "last": "Verma", "role": "faculty", "dept": "EC", "desg": "Assistant Professor"},
        # Parent
        {"email": "parent@campusiq.edu", "first": "Rajesh", "last": "Kumar", "role": "parent"},
    ]

    seeded_users = {}
    for u in users_to_create:
        user = User(
            email=u["email"],
            first_name=u["first"],
            last_name=u["last"],
            hashed_password=password_hash,
            role=u["role"],
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        seeded_users[u["email"]] = user

        # Connect Faculty HOD/Prof profiles
        if u["role"] in ["hod", "faculty"]:
            dept_obj = db.query(Department).filter(Department.code == u["dept"]).first()
            fac = Faculty(
                user_id=user.id,
                department_id=dept_obj.id,
                designation=u.get("desg", "Department Head")
            )
            db.add(fac)
            db.commit()

    # 5. Create Subjects
    # Computer Science Subjects
    cs_course = next(c for c in courses if c.code == "BTECH-CS")
    cs_faculty = db.query(Faculty).join(User).filter(User.email == "faculty.cs@campusiq.edu").first()
    cs_hod = db.query(Faculty).join(User).filter(User.email == "hod.cs@campusiq.edu").first()

    subjects_info = [
        {"name": "Data Structures & Algorithms", "code": "CS-301", "course": cs_course, "fac": cs_faculty, "sem_num": 3},
        {"name": "Database Management Systems", "code": "CS-302", "course": cs_course, "fac": cs_hod, "sem_num": 3},
        {"name": "Artificial Intelligence", "code": "CS-701", "course": cs_course, "fac": cs_faculty, "sem_num": 7},
        {"name": "Compiler Design", "code": "CS-702", "course": cs_course, "fac": cs_hod, "sem_num": 7},
    ]

    # Electronics Subjects
    ec_course = next(c for c in courses if c.code == "BTECH-EC")
    ec_faculty = db.query(Faculty).join(User).filter(User.email == "faculty.ec@campusiq.edu").first()
    ec_hod = db.query(Faculty).join(User).filter(User.email == "hod.ec@campusiq.edu").first()

    subjects_info += [
        {"name": "Microprocessors & Interfaces", "code": "EC-301", "course": ec_course, "fac": ec_faculty, "sem_num": 3},
        {"name": "Digital Signal Processing", "code": "EC-302", "course": ec_course, "fac": ec_hod, "sem_num": 3},
        {"name": "Internet of Things & Sensors", "code": "EC-701", "course": ec_course, "fac": ec_faculty, "sem_num": 7},
    ]

    seeded_subjects = []
    for s in subjects_info:
        sem_obj = next(sem for sem in semesters if sem.number == s["sem_num"])
        sub = Subject(
            name=s["name"],
            code=s["code"],
            course_id=s["course"].id,
            faculty_id=s["fac"].id,
            semester_id=sem_obj.id
        )
        db.add(sub)
        seeded_subjects.append(sub)
    db.commit()
    for s in seeded_subjects: db.refresh(s)

    # 6. Create Student Users & Student Profiles
    # We will generate 30 students (15 in CS, 15 in EC; split across Sem 3 and Sem 7)
    first_names = ["Rahul", "Priya", "Ankit", "Sneha", "Rohan", "Aditi", "Manish", "Divya", "Sandeep", "Neha", "Vikram", "Kajal", "Deepak", "Aayush", "Ishita"]
    last_names = ["Sharma", "Verma", "Singh", "Patel", "Reddy", "Nair", "Joshi", "Das", "Choudhury", "Bose", "Rao", "Mishra", "Gupta", "Yadav", "Mehta"]
    
    students_list = []
    
    # Let's seed a special test student user account
    test_student_user = User(
        email="student@campusiq.edu",
        first_name="Rohan",
        last_name="Kumar",
        hashed_password=password_hash,
        role="student",
        is_active=True
    )
    db.add(test_student_user)
    db.commit()
    db.refresh(test_student_user)

    cs_dept = next(d for d in depts if d.code == "CS")
    sem_3 = next(s for s in semesters if s.number == 3)
    
    test_student = Student(
        user_id=test_student_user.id,
        roll_number="ROLL-CS-2025-001",
        department_id=cs_dept.id,
        current_semester_id=sem_3.id,
        cgpa=8.25,
        status="enrolled",
        parent_name="Rajesh Kumar",
        parent_email="parent@campusiq.edu",
        parent_phone="9876543210"
    )
    db.add(test_student)
    db.commit()
    db.refresh(test_student)
    students_list.append(test_student)

    # Generate remaining 29 students
    counter = 2
    for i in range(29):
        role_email = f"student{counter}@campusiq.edu"
        f_name = random.choice(first_names)
        l_name = random.choice(last_names)
        
        user = User(
            email=role_email,
            first_name=f_name,
            last_name=l_name,
            hashed_password=password_hash,
            role="student",
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # Alternating department and semesters
        dept_obj = cs_dept if i % 2 == 0 else next(d for d in depts if d.code == "EC")
        sem_num = 3 if i < 15 else 7
        sem_obj = next(s for s in semesters if s.number == sem_num)
        
        # Simulated CGPA range based on normal distributions
        cgpa_val = round(random.normalvariate(7.2, 1.2), 2)
        cgpa_val = min(10.0, max(4.0, cgpa_val))
        
        status_str = "enrolled"
        if cgpa_val < 5.0:
            status_str = "at_risk"
        elif cgpa_val >= 9.0 and sem_num == 7:
            status_str = "graduated" # simulate graduated status optionally or enrolled
            
        student = Student(
            user_id=user.id,
            roll_number=f"ROLL-{dept_obj.code}-2025-{str(counter).zfill(3)}",
            department_id=dept_obj.id,
            current_semester_id=sem_obj.id,
            cgpa=cgpa_val,
            status=status_str,
            parent_name=f"Parent of {f_name}",
            parent_email=f"parent{counter}@mail.com"
        )
        db.add(student)
        db.commit()
        db.refresh(student)
        students_list.append(student)
        counter += 1

    # 7. Create Enrollments, Attendance & Marks
    for s in students_list:
        # Get subjects for the student's semester and department
        # We search subjects based on student's current semester and department
        # CS students get CS subjects, EC gets EC subjects
        student_dept = s.department.code
        s_subjects = [sub for sub in seeded_subjects if sub.semester_id == s.current_semester_id and sub.code.startswith(student_dept)]
        
        for sub in s_subjects:
            # Enroll
            enr = Enrollment(student_id=s.id, subject_id=sub.id, semester_id=s.current_semester_id, status="active")
            db.add(enr)

            # Attendance (generate 20 class entries per student-subject)
            # Higher CGPA students tend to have higher attendance
            base_attendance_chance = 0.85 if s.cgpa >= 8.0 else (0.72 if s.cgpa >= 6.0 else 0.58)
            
            for day in range(1, 21):
                att_date = date(2025, 8, 1) + timedelta(days=day)
                is_present = random.random() < base_attendance_chance
                status_char = "present" if is_present else ("absent" if random.random() < 0.8 else "excused")
                
                att = Attendance(
                    student_id=s.id,
                    subject_id=sub.id,
                    date=att_date,
                    status=status_char
                )
                db.add(att)

            # Marks (internal_1, internal_2, assignment, end_sem)
            # Scores correlate with CGPA
            base_pct = s.cgpa / 10.0 # e.g. 0.8 for CGPA 8.0
            
            exams = [
                {"type": "internal_1", "max": 20},
                {"type": "internal_2", "max": 20},
                {"type": "assignment", "max": 10},
                {"type": "end_sem", "max": 100}
            ]
            
            for ex in exams:
                # Add variance to marks
                score_pct = base_pct + random.uniform(-0.15, 0.1)
                score_pct = min(1.0, max(0.2, score_pct)) # Cap boundaries
                obtained = round(score_pct * ex["max"], 1)

                # Normalize score
                norm_score = obtained / ex["max"]
                
                # Letter Grade
                pct = norm_score * 100
                if pct >= 90: grade = "O"
                elif pct >= 80: grade = "A+"
                elif pct >= 70: grade = "A"
                elif pct >= 60: grade = "B+"
                elif pct >= 50: grade = "B"
                elif pct >= 40: grade = "C"
                else: grade = "F"

                m = Mark(
                    student_id=s.id,
                    subject_id=sub.id,
                    exam_type=ex["type"],
                    marks_obtained=obtained,
                    max_marks=ex["max"],
                    grade=grade,
                    normalized_score=norm_score
                )
                db.add(m)

            # Placement records for Semester 7 students
            if s.current_semester.number == 7:
                # Top students get placed
                if s.cgpa >= 7.5:
                    status_place = "selected" if random.random() < 0.6 else "applied"
                    package = round(random.uniform(6.0, 18.0) if s.cgpa >= 8.5 else random.uniform(4.0, 7.5), 1)
                else:
                    status_place = "applied" if random.random() < 0.5 else "rejected"
                    package = 0.0
                
                company = random.choice(["Google", "Microsoft", "TCS", "Infosys", "Vercel", "Stripe", "Accenture"])
                
                place = Placement(
                    student_id=s.id,
                    company_name=company,
                    package_lpa=package,
                    status=status_place,
                    interview_round="Technical Round 2",
                    placement_date=date(2025, 9, 15)
                )
                db.add(place)

    db.commit()
    print("Mock database records seeded successfully.")

# Startup Event Setup
@app.on_event("startup")
def on_startup():
    # 1. Create tables
    Base.metadata.create_all(bind=engine)
    
    # 2. Seed Mock data
    db = SessionLocal()
    try:
        seed_mock_data(db)
    finally:
        db.close()

    # 3. Train predictive models on startup
    train_models_on_synthetic_data()

# Root Route
@app.get("/")
def read_root():
    return {
        "app": "CampusIQ – AI College Performance Analytics Platform API",
        "status": "online",
        "documentation": "/docs"
    }
