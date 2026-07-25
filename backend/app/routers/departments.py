from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import Department, User
from ..schemas import DepartmentResponse, DepartmentCreate
from ..auth import get_current_user, RoleChecker
from ..services.analytics import calculate_department_analytics
from ..services.reports import generate_excel_department_report

router = APIRouter(prefix="/api/departments", tags=["Departments"])

@router.get("/", response_model=List[DepartmentResponse])
def get_departments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    departments = db.query(Department).all()
    return departments

@router.post("/", response_model=DepartmentResponse)
def create_department(
    data: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(allowed_roles=["admin"]))
):
    # Check duplicate code
    existing = db.query(Department).filter(Department.code == data.code.upper().strip()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Department with this code already exists")
        
    dept = Department(
        name=data.name,
        code=data.code.upper().strip(),
        description=data.description
    )
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return dept

@router.get("/{dept_id}/stats")
def get_dept_stats(dept_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
        
    stats = calculate_department_analytics(dept.id, db)
    return stats

@router.get("/{dept_id}/export")
def export_dept_report(
    dept_id: int, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(RoleChecker(allowed_roles=["admin", "hod", "principal", "dean"]))
):
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
        
    try:
        excel_buffer = generate_excel_department_report(dept.id, db)
        return StreamingResponse(
            excel_buffer,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename=department_report_{dept.code}.xlsx"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate department Excel report: {str(e)}")
