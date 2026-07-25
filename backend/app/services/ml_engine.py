import numpy as np
import pandas as pd
import random
from sqlalchemy.orm import Session
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import Ridge

from ..models import Student, Mark, Attendance, Enrollment, Subject

# Global model placeholders
risk_model = None
gpa_model = None
placement_model = None

def train_models_on_synthetic_data():
    global risk_model, gpa_model, placement_model

    print("Training CampusIQ ML Models on synthetic historical datasets...")
    # Seed for reproducibility
    np.random.seed(42)
    random.seed(42)

    # 1. RISK MODEL (Random Forest Classifier)
    # Features: [cgpa, attendance_pct, backlogs, assignment_avg]
    # Label: at_risk (0 = Clear, 1 = At Risk)
    n_samples = 1000
    cgpa = np.random.uniform(4.0, 10.0, n_samples)
    attendance = np.random.uniform(50.0, 100.0, n_samples)
    backlogs = np.random.choice([0, 1, 2, 3, 4], size=n_samples, p=[0.7, 0.15, 0.08, 0.05, 0.02])
    assignments = np.random.uniform(40.0, 100.0, n_samples)

    # Risk function logic
    risk_score = (10.0 - cgpa) * 1.5 + (100.0 - attendance) * 0.08 + backlogs * 2.0 - (assignments * 0.02)
    risk_labels = (risk_score > 10.0).astype(int)

    X_risk = np.column_stack((cgpa, attendance, backlogs, assignments))
    risk_model = RandomForestClassifier(n_estimators=50, random_state=42)
    risk_model.fit(X_risk, risk_labels)

    # 2. CGPA MODEL (Ridge Regressor)
    # Features: [current_cgpa, attendance_pct, internal_marks_avg]
    # Label: next_cgpa
    internal_avg = np.random.uniform(50.0, 100.0, n_samples)
    noise = np.random.normal(0, 0.15, n_samples)
    next_cgpa = 0.7 * cgpa + 0.015 * internal_avg + 0.005 * attendance + noise
    next_cgpa = np.clip(next_cgpa, 4.0, 10.0)

    X_gpa = np.column_stack((cgpa, attendance, internal_avg))
    gpa_model = Ridge()
    gpa_model.fit(X_gpa, next_cgpa)

    # 3. PLACEMENT READINESS MODEL (Random Forest Regressor)
    # Features: [cgpa, attendance_pct, backlogs, project_score]
    # Label: placement_readiness_score (0 - 100)
    projects = np.random.uniform(30.0, 100.0, n_samples)
    placement_score = (cgpa * 6.0) + (attendance * 0.2) - (backlogs * 8.0) + (projects * 0.25)
    placement_score = np.clip(placement_score, 0.0, 100.0)

    X_placement = np.column_stack((cgpa, attendance, backlogs, projects))
    placement_model = RandomForestRegressor(n_estimators=50, random_state=42)
    placement_model.fit(X_placement, placement_score)
    print("CampusIQ ML models trained successfully.")


def predict_student_risk(student_id: int, db: Session):
    global risk_model, gpa_model, placement_model

    # Check if models are trained, if not train them
    if risk_model is None or gpa_model is None or placement_model is None:
        train_models_on_synthetic_data()

    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        return None

    # Fetch features from database
    # 1. CGPA
    current_cgpa = student.cgpa

    # 2. Attendance %
    attn_records = db.query(Attendance).filter(Attendance.student_id == student_id).all()
    total_classes = len(attn_records)
    present_classes = sum(1 for a in attn_records if a.status in ["present", "excused"])
    attendance_pct = (present_classes / total_classes * 100) if total_classes > 0 else 85.0

    # 3. Backlogs
    backlogs = db.query(Mark).filter(
        Mark.student_id == student_id,
        Mark.exam_type == "end_sem",
        Mark.grade == "F"
    ).count()

    # 4. Internal Marks Average
    internal_marks = db.query(Mark).filter(
        Mark.student_id == student_id,
        Mark.exam_type.in_(["internal_1", "internal_2", "assignment"])
    ).all()
    if internal_marks:
        internal_pcts = [(m.marks_obtained / m.max_marks * 100) if m.max_marks > 0 else 0 for m in internal_marks]
        internal_avg = np.mean(internal_pcts)
    else:
        internal_avg = 70.0 # Default starting fallback

    # Run predictions
    # Risk prediction
    X_risk_input = np.array([[current_cgpa, attendance_pct, backlogs, internal_avg]])
    risk_prob = float(risk_model.predict_proba(X_risk_input)[0][1])
    predicted_risk_status = "at_risk" if risk_prob > 0.4 else "clear"

    # Attendance risk label
    if attendance_pct < 75.0:
        attn_risk = "high"
    elif attendance_pct < 85.0:
        attn_risk = "medium"
    else:
        attn_risk = "low"

    # GPA prediction
    X_gpa_input = np.array([[current_cgpa, attendance_pct, internal_avg]])
    pred_cgpa = float(gpa_model.predict(X_gpa_input)[0])
    pred_cgpa = round(min(10.0, max(4.0, pred_cgpa)), 2)

    # Placement readiness
    # Fetch number of projects - for simulation, base it on CGPA and semester
    simulated_projects = 80.0 if current_cgpa >= 8.5 else (65.0 if current_cgpa >= 7.0 else 45.0)
    X_place_input = np.array([[current_cgpa, attendance_pct, backlogs, simulated_projects]])
    place_score = float(placement_model.predict(X_place_input)[0])
    place_score = round(place_score, 1)
    
    if place_score >= 80:
        place_status = "high"
    elif place_score >= 60:
        place_status = "moderate"
    else:
        place_status = "low"

    # Generate Personalized AI Recommendations
    recommendations = []
    
    # Check for weak subjects
    weak_subject_records = db.query(Mark).filter(
        Mark.student_id == student_id,
        Mark.grade == "F"
    ).all()
    if weak_subject_records:
        subjects_list = list(set([m.subject.name for m in weak_subject_records]))
        recommendations.append(f"Student has backlog in {', '.join(subjects_list)}. Recommended to attend remedial classes and practice 6 hours/week.")
    else:
        # Check if internal grades are low
        low_internals = [m for m in internal_marks if (m.marks_obtained / m.max_marks) < 0.6]
        if low_internals:
            sub_names = list(set([m.subject.name for m in low_internals]))
            recommendations.append(f"Performance is weak in internal exams for {', '.join(sub_names)}. Recommended 4 hours/week self-study and resolving doubts with faculty.")
    
    if attendance_pct < 75.0:
        recommendations.append("Attendance is critical (below 75%). Compulsory attendance in remaining lectures required to avoid debarment.")
    elif attendance_pct < 85.0:
        recommendations.append("Attendance is borderline. Maintain consistency to remain above academic requirements.")

    if place_score < 60:
        recommendations.append("Placement readiness is low. Work on core programming skills, complete at least 2 major projects, and practice mock aptitude tests.")
    elif place_score < 80:
        recommendations.append("Placement readiness is moderate. Focus on practicing Data Structures & Algorithms, and brush up on system design basics.")
    else:
        recommendations.append("Placement readiness is strong. Prepare for premium interviews by practicing advanced design patterns and mock HR rounds.")

    if not recommendations:
        recommendations.append("Keep up the excellent academic performance! Continue doing regular assignments and revisions.")

    # Return prediction details
    return {
        "student_id": student_id,
        "roll_number": student.roll_number,
        "name": f"{student.user.first_name} {student.user.last_name}",
        "at_risk_probability": round(risk_prob, 2),
        "predicted_status": predicted_risk_status,
        "attendance_risk": attn_risk,
        "predicted_cgpa": pred_cgpa,
        "placement_readiness_score": place_score,
        "placement_readiness_status": place_status,
        "recommendations": recommendations
    }

def get_subject_recommendations(student_id: int, db: Session):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        return []

    # Get student's department code
    dept_code = student.department.code

    # Recommendation rules based on department and CGPA
    recommendations = []
    if dept_code == "CS" or dept_code == "IT":
        if student.cgpa >= 8.0:
            recommendations.append({"subject_code": "CS-E01", "subject_name": "Advanced Machine Learning", "reason": "Recommended based on high CGPA and mathematical foundations."})
            recommendations.append({"subject_code": "CS-E02", "subject_name": "Cloud Native Architecture", "reason": "Recommended for high-scale enterprise development."})
        else:
            recommendations.append({"subject_code": "CS-E03", "subject_name": "Web Application Frameworks", "reason": "Recommended to build practical engineering skills and career options."})
            recommendations.append({"subject_code": "CS-E04", "subject_name": "Database Management System II", "reason": "Core database tuning designed to strengthen backend understanding."})
    elif dept_code == "EC" or dept_code == "EE":
        if student.cgpa >= 8.0:
            recommendations.append({"subject_code": "EC-E01", "subject_name": "Digital Signal Processing", "reason": "Advanced course aligned with electronics analytics."})
        else:
            recommendations.append({"subject_code": "EC-E02", "subject_name": "Embedded Systems IoT", "reason": "Hands-on implementation course to drive placement opportunities."})
    else:
        recommendations.append({"subject_code": "GEN-E01", "subject_name": "Management Information Systems", "reason": "General elective to broaden systems and operations knowledge."})

    return recommendations
