from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import Dict

from ..database import get_db
from ..models import User
from ..auth import get_current_user, RoleChecker
from ..services.analytics import calculate_college_overall_analytics
from ..services.importer import clean_and_import_data

router = APIRouter(prefix="/api/analytics", tags=["Analytics & Imports"])

@router.get("/college-overall")
def get_college_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    stats = calculate_college_overall_analytics(db)
    return stats

@router.post("/import")
def import_csv_excel(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(allowed_roles=["admin"]))
):
    try:
        content = file.file.read()
        results = clean_and_import_data(content, file.filename, db)
        return {
            "status": "success",
            "message": "Data imported and cleaned successfully.",
            "data": results
        }
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(val_err)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An unexpected error occurred during import: {str(e)}"
        )
