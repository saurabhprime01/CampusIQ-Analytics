import pandas as pd
import io
import math
from sqlalchemy.orm import Session
from ..models import User, Student, Department, Semester, Course, Subject, Mark, Enrollment
from ..auth import get_password_hash

def clean_and_import_data(file_content: bytes, file_name: str, db: Session):
    # Read CSV or Excel
    if file_name.endswith('.csv'):
        df = pd.read_csv(io.BytesIO(file_content))
    elif file_name.endswith(('.xlsx', '.xls')):
        df = pd.read_excel(io.BytesIO(file_content))
    else:
        raise ValueError("Unsupported file format. Please upload CSV or Excel files.")

    # 1. Clean Column Names (lowercase, replace spaces with underscores)
    df.columns = [col.strip().lower().replace(" ", "_") for col in df.columns]

    # Required Columns
    required_cols = [
        "roll_number", "first_name", "last_name", "email", 
        "department_code", "department_name", "semester_number", "academic_year", 
        "subject_code", "subject_name", "exam_type", "marks_obtained", "max_marks"
    ]
    
    # Check for missing required columns
    missing_cols = [col for col in required_cols if col not in df.columns]
    if missing_cols:
        raise ValueError(f"Missing required columns in upload: {missing_cols}")

    # 2. Remove Duplicates
    df = df.drop_duplicates(subset=["roll_number", "subject_code", "exam_type"])

    # 3. Clean Missing Values / Handle Absents
    df["marks_obtained"] = df["marks_obtained"].fillna(0.0)
    df["max_marks"] = df["max_marks"].fillna(100.0)
    
    # Map typical absent placeholders (A, Ab, Absent, etc.) to 0 marks
    def clean_marks(val):
        if isinstance(val, str):
            val_clean = val.strip().lower()
            if val_clean in ["a", "ab", "absent", "-"]:
                return 0.0
            try:
                return float(val)
            except ValueError:
                return 0.0
        return float(val) if not pd.isna(val) else 0.0

    df["marks_obtained"] = df["marks_obtained"].apply(clean_marks)

    records_created = 0

    for _, row in df.iterrows():
        # Get or create department
        dept_code = str(row["department_code"]).strip().upper()
        dept_name = str(row["department_name"]).strip()
        dept = db.query(Department).filter(Department.code == dept_code).first()
        if not dept:
            dept = Department(code=dept_code, name=dept_name, description=f"{dept_name} Department")
            db.add(dept)
            db.commit()
            db.refresh(dept)

        # Get or create semester
        sem_num = int(row["semester_number"])
        acad_year = str(row["academic_year"]).strip()
        sem = db.query(Semester).filter(
            Semester.number == sem_num, 
            Semester.academic_year == acad_year
        ).first()
        if not sem:
            sem = Semester(number=sem_num, academic_year=acad_year)
            db.add(sem)
            db.commit()
            db.refresh(sem)

        # Get or create student user account
        student_email = str(row["email"]).strip().lower()
        roll_no = str(row["roll_number"]).strip().upper()
        
        user = db.query(User).filter(User.email == student_email).first()
        if not user:
            # Create a default student user account
            user = User(
                email=student_email,
                first_name=str(row["first_name"]).strip(),
                last_name=str(row["last_name"]).strip(),
                hashed_password=get_password_hash("Student@123"), # Default password
                role="student",
                is_active=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        # Get or create student profile
        student = db.query(Student).filter(Student.roll_number == roll_no).first()
        if not student:
            student = Student(
                user_id=user.id,
                roll_number=roll_no,
                department_id=dept.id,
                current_semester_id=sem.id,
                cgpa=7.0, # Default starting CGPA
                status="enrolled"
            )
            db.add(student)
            db.commit()
            db.refresh(student)

        # Get or create default course matching the department
        course_code = f"CS-{dept_code}"
        course = db.query(Course).filter(Course.code == course_code).first()
        if not course:
            course = Course(
                name=f"Bachelor of Technology in {dept_name}",
                code=course_code,
                credits=20,
                department_id=dept.id
            )
            db.add(course)
            db.commit()
            db.refresh(course)

        # Check if faculty user is required
        # For simplicity, assign to a default faculty user in this dept if not exists
        faculty_email = f"faculty.{dept_code.lower()}@campusiq.edu"
        faculty_user = db.query(User).filter(User.email == faculty_email).first()
        if not faculty_user:
            faculty_user = User(
                email=faculty_email,
                first_name="Prof. Default",
                last_name=dept_code,
                hashed_password=get_password_hash("Faculty@123"),
                role="faculty",
                is_active=True
            )
            db.add(faculty_user)
            db.commit()
            db.refresh(faculty_user)
            
        from ..models import Faculty
        faculty = db.query(Faculty).filter(Faculty.user_id == faculty_user.id).first()
        if not faculty:
            faculty = Faculty(
                user_id=faculty_user.id,
                department_id=dept.id,
                designation="Assistant Professor"
            )
            db.add(faculty)
            db.commit()
            db.refresh(faculty)

        # Get or create subject
        sub_code = str(row["subject_code"]).strip().upper()
        sub_name = str(row["subject_name"]).strip()
        subject = db.query(Subject).filter(Subject.code == sub_code).first()
        if not subject:
            subject = Subject(
                name=sub_name,
                code=sub_code,
                course_id=course.id,
                faculty_id=faculty.id,
                semester_id=sem.id
            )
            db.add(subject)
            db.commit()
            db.refresh(subject)

        # Enroll student in the subject
        enrollment = db.query(Enrollment).filter(
            Enrollment.student_id == student.id,
            Enrollment.subject_id == subject.id,
            Enrollment.semester_id == sem.id
        ).first()
        if not enrollment:
            enrollment = Enrollment(
                student_id=student.id,
                subject_id=subject.id,
                semester_id=sem.id,
                status="active"
            )
            db.add(enrollment)

        # 4. Normalize grades & normalized scores (0.0 to 1.0)
        marks_ob = float(row["marks_obtained"])
        max_m = float(row["max_marks"])
        pct = (marks_ob / max_m) * 100 if max_m > 0 else 0
        
        # Grading schema mapping
        if pct >= 90: grade = "O"   # Outstanding
        elif pct >= 80: grade = "A+"
        elif pct >= 70: grade = "A"
        elif pct >= 60: grade = "B+"
        elif pct >= 50: grade = "B"
        elif pct >= 40: grade = "C"
        else: grade = "F"           # Fail

        norm_score = pct / 100.0

        # Save/update marks
        exam_t = str(row["exam_type"]).strip().lower()
        mark = db.query(Mark).filter(
            Mark.student_id == student.id,
            Mark.subject_id == subject.id,
            Mark.exam_type == exam_t
        ).first()

        if not mark:
            mark = Mark(
                student_id=student.id,
                subject_id=subject.id,
                exam_type=exam_t,
                marks_obtained=marks_ob,
                max_marks=max_m,
                grade=grade,
                normalized_score=norm_score
            )
            db.add(mark)
        else:
            mark.marks_obtained = marks_ob
            mark.max_marks = max_m
            mark.grade = grade
            mark.normalized_score = norm_score

        # Recalculate CGPA (simple avg of end_sem exam normalizations scaled to 10.0 GPA)
        end_sem_marks = db.query(Mark).filter(
            Mark.student_id == student.id,
            Mark.exam_type == "end_sem"
        ).all()
        if end_sem_marks:
            avg_gpa = sum(m.normalized_score * 10.0 for m in end_sem_marks) / len(end_sem_marks)
            student.cgpa = round(avg_gpa, 2)
            
            # If CGPA is very low (< 5.0), automatically label as at_risk
            if student.cgpa < 5.0:
                student.status = "at_risk"
            else:
                student.status = "enrolled"

        db.commit()
        records_created += 1

    return {"records_processed": len(df), "database_inserts": records_created}
