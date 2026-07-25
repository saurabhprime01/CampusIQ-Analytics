from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import Faculty, User, Subject, Mark, Student, Enrollment
from ..schemas import FacultyResponse, MarkCreate, MarkResponse, MessageResponse
from ..auth import get_current_user, RoleChecker

router = APIRouter(prefix="/api/faculty", tags=["Faculty"])

@router.get("/", response_model=List[FacultyResponse])
def get_all_faculty(
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    faculty = db.query(Faculty).all()
    return faculty

@router.get("/my-subjects")
def get_my_subjects(
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    # Verify current user is faculty
    faculty = db.query(Faculty).filter(Faculty.user_id == current_user.id).first()
    if not faculty:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User is not registered as faculty"
        )
    
    subjects = db.query(Subject).filter(Subject.faculty_id == faculty.id).all()
    
    results = []
    for sub in subjects:
        student_count = db.query(Enrollment).filter(Enrollment.subject_id == sub.id).count()
        results.append({
            "id": sub.id,
            "name": sub.name,
            "code": sub.code,
            "course": sub.course.name,
            "semester": sub.semester.number,
            "student_count": student_count
        })
    return results

@router.post("/marks", response_model=MarkResponse)
def record_marks(
    mark_data: MarkCreate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(RoleChecker(allowed_roles=["admin", "faculty", "hod"]))
):
    # 1. Verify student and subject exist
    student = db.query(Student).filter(Student.id == mark_data.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    subject = db.query(Subject).filter(Subject.id == mark_data.subject_id).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    # 2. Validate marks range
    if mark_data.marks_obtained > mark_data.max_marks or mark_data.marks_obtained < 0:
        raise HTTPException(status_code=400, detail="Obtained marks must be between 0 and max marks")

    # 3. Calculate grade & normalized score
    pct = (mark_data.marks_obtained / mark_data.max_marks) * 100 if mark_data.max_marks > 0 else 0
    
    if pct >= 90: grade = "O"
    elif pct >= 80: grade = "A+"
    elif pct >= 70: grade = "A"
    elif pct >= 60: grade = "B+"
    elif pct >= 50: grade = "B"
    elif pct >= 40: grade = "C"
    else: grade = "F"

    norm_score = pct / 100.0

    # 4. Save or update mark
    mark = db.query(Mark).filter(
        Mark.student_id == mark_data.student_id,
        Mark.subject_id == mark_data.subject_id,
        Mark.exam_type == mark_data.exam_type
    ).first()

    if not mark:
        mark = Mark(
            student_id=mark_data.student_id,
            subject_id=mark_data.subject_id,
            exam_type=mark_data.exam_type,
            marks_obtained=mark_data.marks_obtained,
            max_marks=mark_data.max_marks,
            grade=grade,
            normalized_score=norm_score
        )
        db.add(mark)
    else:
        mark.marks_obtained = mark_data.marks_obtained
        mark.max_marks = mark_data.max_marks
        mark.grade = grade
        mark.normalized_score = norm_score

    db.commit()
    db.refresh(mark)

    # 5. Recalculate CGPA (simple avg of end_sem exam normalizations scaled to 10.0 GPA)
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

    return mark
