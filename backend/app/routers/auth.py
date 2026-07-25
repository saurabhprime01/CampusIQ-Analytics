from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict

from ..database import get_db
from ..models import User, Student, Faculty, Department, Semester
from ..schemas import UserCreate, UserLogin, Token, TokenData, VerifyOTP, ForgotPassword, UserResponse, MessageResponse
from ..auth import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    get_current_user,
    generate_otp
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def signup(user_data: UserCreate, db: Session = Depends(get_db)):
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Hash password
    hashed_pwd = get_password_hash(user_data.password)
    
    # Create new user
    new_user = User(
        email=user_data.email,
        hashed_password=hashed_pwd,
        role=user_data.role,
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # If the user is a student or faculty, create default profiles
    # In a production system, these profiles might be created by administrators
    if user_data.role == "student":
        # Get default department/semester to prevent crash during signup
        dept = db.query(Department).first()
        sem = db.query(Semester).first()
        
        # If no department exists, create a default one
        if not dept:
            dept = Department(name="Computer Science", code="CS", description="Computer Science Dept")
            db.add(dept)
            db.commit()
            db.refresh(dept)
        if not sem:
            sem = Semester(number=1, academic_year="2025-2026")
            db.add(sem)
            db.commit()
            db.refresh(sem)

        roll_suffix = str(new_user.id).zfill(4)
        student_profile = Student(
            user_id=new_user.id,
            roll_number=f"ROLL-{new_user.first_name[:3].upper()}-{roll_suffix}",
            department_id=dept.id,
            current_semester_id=sem.id,
            cgpa=7.5,
            status="enrolled"
        )
        db.add(student_profile)
        db.commit()
        
    elif user_data.role == "faculty":
        dept = db.query(Department).first()
        if not dept:
            dept = Department(name="Computer Science", code="CS", description="Computer Science Dept")
            db.add(dept)
            db.commit()
            db.refresh(dept)

        faculty_profile = Faculty(
            user_id=new_user.id,
            department_id=dept.id,
            designation="Lecturer"
        )
        db.add(faculty_profile)
        db.commit()

    return new_user

@router.post("/login", response_model=Token)
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User account is deactivated")
        
    # Create Tokens
    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    refresh_token = create_refresh_token(data={"sub": user.email})
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "role": user.role,
        "user_id": user.id
    }

@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(data: ForgotPassword, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User with this email does not exist"
        )
        
    # Generate mock OTP
    otp = generate_otp()
    user.otp_code = otp
    user.otp_expiry = datetime.utcnow() + timedelta(minutes=10)
    db.commit()
    
    # In a real app: Send email containing the OTP here
    print(f"Mock email sent to {user.email}: Your password reset OTP is {otp}")
    
    return {"message": "OTP verification code sent to your registered email."}

@router.post("/verify-otp", response_model=MessageResponse)
def verify_otp(data: VerifyOTP, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        User.email == data.email,
        User.otp_code == data.otp,
        User.otp_expiry > datetime.utcnow()
    ).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP code"
        )
        
    # Clear OTP
    user.otp_code = None
    user.otp_expiry = None
    db.commit()
    
    return {"message": "OTP verified successfully. You can now reset your password."}

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
