from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional

from ..database import get_db
from ..models import Student, User, Department, Semester
from ..schemas import StudentResponse, RiskPredictionResponse, StudentUpdate, MessageResponse
from ..auth import get_current_user, RoleChecker
from ..services.ml_engine import predict_student_risk, get_subject_recommendations
from ..services.reports import generate_pdf_report_card
from ..services.analytics import calculate_student_dashboard_analytics

router = APIRouter(prefix="/api/students", tags=["Students"])

@router.get("/", response_model=List[StudentResponse])
def get_students(
    search: Optional[str] = Query(None, description="Search by name or roll number"),
    department_id: Optional[int] = Query(None, description="Filter by Department ID"),
    semester_id: Optional[int] = Query(None, description="Filter by Semester ID"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Student).join(User).join(Department).join(Semester)

    if search:
        query = query.filter(
            or_(
                Student.roll_number.ilike(f"%{search}%"),
                User.first_name.ilike(f"%{search}%"),
                User.last_name.ilike(f"%{search}%"),
                User.email.ilike(f"%{search}%")
            )
        )
    
    if department_id:
        query = query.filter(Student.department_id == department_id)
        
    if semester_id:
        query = query.filter(Student.current_semester_id == semester_id)

    students = query.offset(skip).limit(limit).all()
    return students

@router.get("/{student_id}", response_model=StudentResponse)
def get_student_by_id(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: int, 
    data: StudentUpdate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(allowed_roles=["admin", "hod"]))
):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    # Update fields if provided
    for key, value in data.dict(exclude_unset=True).items():
        setattr(student, key, value)
        
    db.commit()
    db.refresh(student)
    return student

@router.delete("/{student_id}", response_model=MessageResponse)
def delete_student(
    student_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(allowed_roles=["admin"]))
):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    # Delete student profile and user
    user = student.user
    db.delete(student)
    db.delete(user)
    db.commit()
    return {"message": "Student account and profile deleted successfully."}

@router.get("/{student_id}/predict", response_model=RiskPredictionResponse)
def get_predictions(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Verify student exists
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    # Generate ML Predictions
    predictions = predict_student_risk(student.id, db)
    if not predictions:
         raise HTTPException(status_code=500, detail="Error generating predictions")
         
    return predictions

@router.get("/{student_id}/subject-recommendations")
def get_recommendations(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return get_subject_recommendations(student.id, db)

@router.get("/{student_id}/stats")
def get_student_stats(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    stats = calculate_student_dashboard_analytics(student.id, db)
    return stats

@router.get("/{student_id}/report-card")
def download_report_card(student_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
        
    try:
        pdf_buffer = generate_pdf_report_card(student.id, db)
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename=report_card_{student.roll_number}.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF report card: {str(e)}")
