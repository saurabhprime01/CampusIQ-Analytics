from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import date, datetime

# --- USER SCHEMAS ---
class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role: str  # admin, principal, dean, hod, faculty, student, parent

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    role: str
    user_id: int

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

class ForgotPassword(BaseModel):
    email: EmailStr

class VerifyOTP(BaseModel):
    email: EmailStr
    otp: str

# --- DEPARTMENT & COURSE SCHEMAS ---
class DepartmentBase(BaseModel):
    name: str
    code: str
    description: Optional[str] = None

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentResponse(DepartmentBase):
    id: int

    class Config:
        from_attributes = True

class CourseBase(BaseModel):
    name: str
    code: str
    credits: int
    department_id: int

class CourseCreate(CourseBase):
    pass

class CourseResponse(CourseBase):
    id: int

    class Config:
        from_attributes = True

class SemesterBase(BaseModel):
    number: int
    academic_year: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class SemesterCreate(SemesterBase):
    pass

class SemesterResponse(SemesterBase):
    id: int

    class Config:
        from_attributes = True

# --- SUBJECT SCHEMAS ---
class SubjectBase(BaseModel):
    name: str
    code: str
    course_id: int
    faculty_id: int
    semester_id: int

class SubjectCreate(SubjectBase):
    pass

class SubjectResponse(SubjectBase):
    id: int
    course: CourseResponse
    semester: SemesterResponse

    class Config:
        from_attributes = True

# --- STUDENT & FACULTY SCHEMAS ---
class StudentBase(BaseModel):
    roll_number: str
    department_id: int
    current_semester_id: int
    parent_name: Optional[str] = None
    parent_email: Optional[str] = None
    parent_phone: Optional[str] = None

class StudentCreate(StudentBase):
    user: UserCreate

class StudentResponse(BaseModel):
    id: int
    roll_number: str
    cgpa: float
    status: str
    parent_name: Optional[str] = None
    parent_email: Optional[str] = None
    parent_phone: Optional[str] = None
    user: UserResponse
    department: DepartmentResponse
    current_semester: SemesterResponse

    class Config:
        from_attributes = True

class StudentUpdate(BaseModel):
    cgpa: Optional[float] = None
    status: Optional[str] = None
    current_semester_id: Optional[int] = None
    parent_name: Optional[str] = None
    parent_email: Optional[str] = None
    parent_phone: Optional[str] = None

class FacultyBase(BaseModel):
    department_id: int
    designation: Optional[str] = None

class FacultyCreate(FacultyBase):
    user: UserCreate

class FacultyResponse(BaseModel):
    id: int
    designation: Optional[str] = None
    user: UserResponse
    department: DepartmentResponse

    class Config:
        from_attributes = True

# --- ATTENDANCE & MARKS SCHEMAS ---
class AttendanceBase(BaseModel):
    student_id: int
    subject_id: int
    date: date
    status: str  # present, absent, excused

class AttendanceCreate(AttendanceBase):
    pass

class AttendanceResponse(AttendanceBase):
    id: int

    class Config:
        from_attributes = True

class MarkBase(BaseModel):
    student_id: int
    subject_id: int
    exam_type: str  # internal_1, internal_2, assignment, end_sem
    marks_obtained: float
    max_marks: float

class MarkCreate(MarkBase):
    pass

class MarkResponse(MarkBase):
    id: int
    grade: Optional[str] = None
    normalized_score: Optional[float] = None

    class Config:
        from_attributes = True

# --- PLACEMENT SCHEMAS ---
class PlacementBase(BaseModel):
    student_id: int
    company_name: str
    package_lpa: float
    status: str  # applied, selected, rejected
    interview_round: Optional[str] = None
    placement_date: Optional[date] = None

class PlacementCreate(PlacementBase):
    pass

class PlacementResponse(PlacementBase):
    id: int

    class Config:
        from_attributes = True

# --- ADVISING LOGS & ANNOUNCEMENTS SCHEMAS ---
class AdvisingLogResponse(BaseModel):
    id: int
    student_id: int
    recommendation: str
    feedback_text: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# --- AI PREDICTIONS SCHEMAS ---
class RiskPredictionResponse(BaseModel):
    student_id: int
    roll_number: str
    name: str
    at_risk_probability: float
    predicted_status: str  # at_risk, clear
    attendance_risk: str  # low, medium, high
    predicted_cgpa: float
    placement_readiness_score: float
    placement_readiness_status: str  # high, moderate, low
    recommendations: List[str]

# --- GENERAL RESPONSE SCHEMAS ---
class MessageResponse(BaseModel):
    message: str
