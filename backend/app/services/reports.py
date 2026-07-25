import io
import pandas as pd
from datetime import datetime
from sqlalchemy.orm import Session
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

from ..models import Student, Mark, Attendance, Subject, Department, Enrollment
from .analytics import calculate_student_dashboard_analytics
from .ml_engine import predict_student_risk

def generate_pdf_report_card(student_id: int, db: Session) -> io.BytesIO:
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise ValueError("Student not found")

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    story = []

    # Styles
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor('#0F172A'), # slate-900
        alignment=1, # Center
        spaceAfter=15
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#64748B'), # slate-500
        alignment=1,
        spaceAfter=30
    )
    h2_style = ParagraphStyle(
        'SectionHeader',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#1E293B'),
        spaceBefore=15,
        spaceAfter=10
    )
    body_style = ParagraphStyle(
        'BodyText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#334155'),
    )
    bold_body_style = ParagraphStyle(
        'BoldBodyText',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#1E293B'),
    )

    # Document Header
    story.append(Paragraph("CampusIQ – Performance Scorecard", title_style))
    story.append(Paragraph(f"Official Academic Record • Generated on {datetime.now().strftime('%B %d, %Y')}", subtitle_style))

    # Student Info Table
    student_info_data = [
        [
            Paragraph("<b>Student Name:</b>", body_style),
            Paragraph(f"{student.user.first_name} {student.user.last_name}", body_style),
            Paragraph("<b>Roll Number:</b>", body_style),
            Paragraph(student.roll_number, body_style),
        ],
        [
            Paragraph("<b>Department:</b>", body_style),
            Paragraph(f"{student.department.name} ({student.department.code})", body_style),
            Paragraph("<b>Academic Year:</b>", body_style),
            Paragraph(student.current_semester.academic_year, body_style),
        ],
        [
            Paragraph("<b>Current Semester:</b>", body_style),
            Paragraph(f"Semester {student.current_semester.number}", body_style),
            Paragraph("<b>Cumulative CGPA:</b>", body_style),
            Paragraph(f"{student.cgpa} / 10.0", bold_body_style),
        ]
    ]

    info_table = Table(student_info_data, colWidths=[120, 150, 110, 150])
    info_table.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TEXTCOLOR', (0,0), (-1,-1), colors.HexColor('#334155')),
        ('PADDING', (0,0), (-1,-1), 6),
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#E2E8F0')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#F1F5F9')),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 20))

    # Academic Performance Table
    story.append(Paragraph("Semester Subjects & Grades", h2_style))
    
    # Header
    subject_table_data = [[
        Paragraph("<b>Subject Code</b>", bold_body_style),
        Paragraph("<b>Subject Name</b>", bold_body_style),
        Paragraph("<b>Exam Type</b>", bold_body_style),
        Paragraph("<b>Score</b>", bold_body_style),
        Paragraph("<b>Grade</b>", bold_body_style)
    ]]

    # Rows
    marks = db.query(Mark).filter(Mark.student_id == student_id).all()
    if not marks:
        subject_table_data.append([
            Paragraph("No marks recorded yet.", body_style), "", "", "", ""
        ])
    else:
        for m in marks:
            pct_score = (m.marks_obtained / m.max_marks * 100) if m.max_marks > 0 else 0
            subject_table_data.append([
                Paragraph(m.subject.code, body_style),
                Paragraph(m.subject.name, body_style),
                Paragraph(m.exam_type.replace('_', ' ').title(), body_style),
                Paragraph(f"{m.marks_obtained} / {m.max_marks} ({round(pct_score, 1)}%)", body_style),
                Paragraph(m.grade or "N/A", bold_body_style if m.grade != 'F' else ParagraphStyle('RedText', parent=bold_body_style, textColor=colors.HexColor('#EF4444'))),
            ])

    subject_table = Table(subject_table_data, colWidths=[80, 170, 90, 130, 60])
    subject_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('PADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,0), 8),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#CBD5E1')),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
    ]))
    story.append(subject_table)
    story.append(Spacer(1, 20))

    # Attendance & AI Recommendation
    story.append(Paragraph("AI Academic Recommendations & Attendance", h2_style))
    
    # Calculate attendance
    attn_records = db.query(Attendance).filter(Attendance.student_id == student_id).all()
    total_classes = len(attn_records)
    present_classes = sum(1 for a in attn_records if a.status in ["present", "excused"])
    attendance_pct = (present_classes / total_classes * 100) if total_classes > 0 else 100.0

    # Predictions & Recommendations
    ml_preds = predict_student_risk(student_id, db)
    rec_text = ""
    if ml_preds:
        rec_text = "<br/><br/>".join([f"• {rec}" for rec in ml_preds["recommendations"]])
    else:
        rec_text = "• Maintain active participation in lectures and focus on consistent self-study."

    recs_data = [
        [
            Paragraph("<b>Overall Attendance Status:</b>", bold_body_style),
            Paragraph(f"{round(attendance_pct, 1)}% ({'Satisfactory' if attendance_pct >= 75 else 'Critical Low Attendance'})", bold_body_style if attendance_pct >= 75 else ParagraphStyle('RedText2', parent=bold_body_style, textColor=colors.HexColor('#EF4444'))),
        ],
        [
            Paragraph("<b>AI Academic Advisor feedback:</b>", bold_body_style),
            Paragraph(rec_text, body_style)
        ]
    ]

    recs_table = Table(recs_data, colWidths=[150, 380])
    recs_table.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('PADDING', (0,0), (-1,-1), 8),
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F1F5F9')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#CBD5E1')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
    ]))
    story.append(recs_table)

    # Build PDF document
    doc.build(story)
    buffer.seek(0)
    return buffer

def generate_excel_department_report(dept_id: int, db: Session) -> io.BytesIO:
    student_records = db.query(Student).filter(Student.department_id == dept_id).all()
    
    data_list = []
    for s in student_records:
        # Calculate attendance
        attn_records = db.query(Attendance).filter(Attendance.student_id == s.id).all()
        total_classes = len(attn_records)
        present = sum(1 for a in attn_records if a.status in ["present", "excused"])
        attendance_pct = (present / total_classes * 100) if total_classes > 0 else 100.0

        # Backlogs
        backlogs = db.query(Mark).filter(
            Mark.student_id == s.id,
            Mark.exam_type == "end_sem",
            Mark.grade == "F"
        ).count()

        # Placements
        placement = db.query(Placement).filter(Placement.student_id == s.id, Placement.status == "selected").first()
        placement_package = placement.package_lpa if placement else 0.0

        data_list.append({
            "Roll Number": s.roll_number,
            "First Name": s.user.first_name,
            "Last Name": s.user.last_name,
            "Email": s.user.email,
            "Semester": s.current_semester.number,
            "CGPA": s.cgpa,
            "Attendance %": round(attendance_pct, 2),
            "Active Backlogs": backlogs,
            "Academic Status": s.status.upper(),
            "Placement Package (LPA)": placement_package
        })

    df = pd.DataFrame(data_list)
    
    buffer = io.BytesIO()
    # Use pandas to write to excel
    with pd.ExcelWriter(buffer, engine='openpyxl') as writer:
        df.to_excel(writer, sheet_name="Students Report", index=False)
        
    buffer.seek(0)
    return buffer
