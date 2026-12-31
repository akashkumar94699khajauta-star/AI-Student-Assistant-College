from flask import Flask, render_template, request, redirect, url_for, session
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
import secrets
import joblib
from google import genai
from dotenv import load_dotenv
import os
import smtplib
from email.message import EmailMessage
from datetime import datetime
from pypdf import PdfReader
from io import BytesIO
import re

load_dotenv()
print("MAIL_EMAIL loaded:", bool(os.getenv("MAIL_EMAIL")))
print("MAIL_APP_PASSWORD loaded:", bool(os.getenv("MAIL_APP_PASSWORD")))

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY")

# Load trained AI model
model = joblib.load("marks_model.pkl")


def connect_db():
    return sqlite3.connect("students.db")


# Create Students Table
with connect_db() as db:
    db.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/register", methods=["GET", "POST"])
def register():
    error = None

    if request.method == "POST":
        name = request.form["name"].strip()
        email = request.form["email"].strip().lower()
        password = request.form["password"]

        if not name or not email or len(password) < 8:
            error = "Enter valid details and at least 8 password characters."
        else:
            try:
                with connect_db() as db:
                    db.execute(
                        "INSERT INTO students (name, email, password) VALUES (?, ?, ?)",
                        (name, email, generate_password_hash(password))
                    )
                return redirect(url_for("login"))

            except sqlite3.IntegrityError:
                error = "Email already registered."

    return render_template("register.html", error=error)
def send_login_email(email, name):
    try:
        sender = os.getenv("MAIL_EMAIL")
        password = os.getenv("MAIL_APP_PASSWORD")

        msg = EmailMessage()
        msg["Subject"] = "AI Student Assistant - Login Alert"
        msg["From"] = sender
        msg["To"] = email
        msg.set_content(
            f"Hello {name},\n\n"
            "You have successfully logged into AI Student Assistant."
        )

        with smtplib.SMTP("smtp.gmail.com", 587, timeout=30) as smtp:
            smtp.ehlo()
            smtp.starttls()
            smtp.ehlo()
            print("SMTP AUTH available:", smtp.has_extn("auth"))
            smtp.login(sender, password.replace(" ", ""))
            smtp.send_message(msg)

        print("Login email sent successfully")

    except Exception:
        app.logger.exception("Login notification email failed")
@app.route("/login", methods=["GET", "POST"])
def login():
    error = None

    if request.method == "POST":
        email = request.form["email"].strip().lower()
        password = request.form["password"]

        with connect_db() as db:
            student = db.execute(
                "SELECT name, password FROM students WHERE email = ?",
                (email,)
            ).fetchone()

        if student and check_password_hash(student[1], password):
            session.clear()
            session["student"] = student[0]
            session["email"] = email
            #send_login_email(email, student[0])
            return redirect(url_for("dashboard"))

        error = "Invalid email or password."

    return render_template("login.html", error=error)


@app.route("/dashboard")
def dashboard():
    if "student" not in session:
        return redirect(url_for("login"))

    return render_template(
        "dashboard.html",
        student=session["student"]
    )


# AI Marks Prediction
@app.route("/predict", methods=["POST"])
def predict():
    if "student" not in session:
        return {"error": "Login required"}, 401

    data = request.get_json(silent=True)

    try:
        hours = float(data["hours"])
        attendance = float(data["attendance"])
    except (TypeError, KeyError, ValueError):
        return {"error": "Invalid input"}, 400

    if not (0 <= hours <= 24 and 0 <= attendance <= 100):
        return {"error": "Invalid values"}, 400

    prediction = model.predict([[hours, attendance]])[0]
    marks = max(0, min(100, prediction))

    return {"marks": round(float(marks), 2)}


# NEW FEATURE: Performance Analysis
@app.route("/performance", methods=["POST"])
def performance():
    if "student" not in session:
        return {"error": "Login required"}, 401

    data = request.get_json(silent=True)

    try:
        subjects = data["subjects"]

        if not isinstance(subjects, dict) or not subjects:
            raise ValueError

        marks = {
            subject: float(score)
            for subject, score in subjects.items()
        }

        if any(not 0 <= score <= 100 for score in marks.values()):
            raise ValueError

        average = sum(marks.values()) / len(marks)

        weakest = min(marks, key=marks.get)
        strongest = max(marks, key=marks.get)

        return {
            "average": round(average, 2),
            "weakest_subject": weakest,
            "strongest_subject": strongest,
            "subjects": marks
        }

    except (TypeError, KeyError, ValueError):
        return {"error": "Enter valid marks between 0 and 100."}, 400


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))

@app.route("/study-planner", methods=["POST"])
def study_planner():
    data = request.get_json()
    subjects = data.get("subjects", {})
    hours = float(data.get("hours", 4))

    if not subjects or hours <= 0:
        return {"error": "Invalid input"}, 400

    plan = []

    for subject, score in subjects.items():
        if score < 60:
            priority = "High"
            time = hours * 0.4
        elif score < 80:
            priority = "Medium"
            time = hours * 0.25
        else:
            priority = "Low"
            time = hours * 0.15

        plan.append({
            "subject": subject,
            "priority": priority,
            "minutes": round(time * 60)
        })

    return {"plan": plan}

@app.route("/chatbot", methods=["POST"])
def chatbot():
    if "student" not in session:
        return {"reply": "Please login first."}, 401

    data = request.get_json(silent=True) or {}
    message = data.get("message", "").strip()

    if not message:
        return {"reply": "Please enter a question."}, 400

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=message
        )

        return {"reply": response.text or "No response received."}

    except Exception as e:
        print("AI Error:", type(e).__name__, str(e))
        print("Error code:", getattr(e, "code", "Unknown"))
        return {"error": "AI request failed."}, 500
# Smart AI Study Recommendations
@app.route("/recommendations", methods=["POST"])
def recommendations():
    if "student" not in session:
        return {"error": "Login required"}, 401

    data = request.get_json(silent=True) or {}

    try:
        subjects = data.get("subjects", {})
        hours = float(data.get("hours", 4))
        attendance = float(data.get("attendance", 75))

        if not isinstance(subjects, dict) or not subjects:
            raise ValueError

        marks = {
            str(subject): float(score)
            for subject, score in subjects.items()
        }

        if not all(0 <= score <= 100 for score in marks.values()):
            raise ValueError

        if not (0 < hours <= 24 and 0 <= attendance <= 100):
            raise ValueError

    except (TypeError, ValueError):
        return {"error": "Invalid student data"}, 400

    weakest = min(marks, key=marks.get)

    prompt = f"""
    You are a friendly AI study mentor.

    Student data:
    Subject marks: {marks}
    Daily available study hours: {hours}
    Attendance percentage: {attendance}
    Weakest subject: {weakest}

   Provide personalized recommendations in simple English.

    Include:
    1. Weak subjects and priorities
    2. Daily study hours and time allocation
    3. Topics to revise
    4. Attendance improvement tips
    5. Weekly study improvement plan

    Keep the recommendations clear and practical.
    """

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        return {
            "recommendations": response.text or
            "No recommendations received.",
            "weakest_subject": weakest
        }

    except Exception as e:
        print("Recommendation error:", type(e).__name__)
        print("Error code:", getattr(e, "code", "Unknown"))
        return {"error": "AI recommendation failed."}, 500

# AI Smart Quiz Generator
@app.route("/generate-quiz", methods=["POST"])
def generate_quiz():
    if "student" not in session:
        return {"error": "Please login first."}, 401

    data = request.get_json(silent=True) or {}
    topic = data.get("topic", "").strip()
    level = data.get("level", "Easy")

    if not topic:
        return {"error": "Enter a topic."}, 400

    if level not in ["Easy", "Medium", "Hard"]:
        return {"error": "Invalid difficulty."}, 400

    try:
        prompt = f"""
        Generate 5 multiple choice questions.
        Topic: {topic}
        Difficulty: {level}

        Return JSON only in this format:
        {{
            "questions": [
                {{
                    "question": "Question text",
                    "options": ["A", "B", "C", "D"],
                    "answer": 0
                }}
            ]
        }}

        answer must be the correct option index (0-3).
        """

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt,
            config={"response_mime_type": "application/json"}
        )

        import json
        quiz = json.loads(response.text)

        return quiz

    except Exception as e:
        print("Quiz error:", type(e).__name__)
        return {"error": "Quiz generation failed."}, 500

# AI Mock Interview
@app.route("/start-interview", methods=["POST"])
def start_interview():
    if "student" not in session:
        return {"error": "Please login first."}, 401

    data = request.get_json(silent=True) or {}
    role = data.get("role", "").strip()

    if not role:
        return {"error": "Please select a job role."}, 400

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=f"""
            You are a professional interviewer.
            Ask one beginner-level interview question
            for the role of {role}.
            Return only the question.
            """
        )

        return {"question": response.text}

    except Exception as e:
        print("Interview error:", type(e).__name__)
        return {"error": "AI interview generation failed."}, 500

# AI Interview Answer Evaluation
@app.route("/evaluate-interview", methods=["POST"])
def evaluate_interview():
    if "student" not in session:
        return {"error": "Please login first."}, 401

    data = request.get_json(silent=True) or {}
    question = data.get("question", "").strip()
    answer = data.get("answer", "").strip()
    role = data.get("role", "").strip()

    if not question or not answer or not role:
        return {"error": "Please complete all fields."}, 400

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=f"""
            You are a professional technical interviewer.

            Job Role: {role}
            Question: {question}
            Student Answer: {answer}

            Evaluate the answer out of 100.

            Provide:
            - Score out of 100
            - Strengths
            - Weaknesses
            - Improvement suggestions
            - Correct sample answer
            """
        )

        return {"feedback": response.text}

    except Exception as e:
        print("Evaluation error:", type(e).__name__)
        return {"error": "AI evaluation failed."}, 500

# AI Career Roadmap Generator
@app.route("/career-roadmap", methods=["POST"])
def career_roadmap():
    if "student" not in session:
        return {"error": "Please login first."}, 401

    data = request.get_json(silent=True) or {}
    skills = data.get("skills", "").strip()
    role = data.get("role", "").strip()

    if not skills or not role:
        return {"error": "Enter skills and select a role."}, 400

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=f"""
            Create a beginner-friendly career roadmap.

            Current skills: {skills}
            Target job role: {role}

            Include:
            1. Skills to learn
            2. Month-wise learning plan
            3. Practice projects
            4. Interview preparation
            5. Job readiness checklist

            Use simple English and clear headings.
            """
        )

        return {"roadmap": response.text}

    except Exception as e:
        print("Roadmap error:", type(e).__name__)
        return {"error": "Roadmap generation failed."}, 500
    
# AI Weak Topic Detector
@app.route("/weak-topic", methods=["POST"])
def weak_topic():
    if "student" not in session:
        return {"error": "Please login first."}, 401

    data = request.get_json(silent=True) or {}

    subject = str(data.get("subject", "")).strip()
    topics = str(data.get("topics", "")).strip()

    try:
        score = float(data.get("score", 0))
    except (ValueError, TypeError):
        return {"error": "Invalid marks."}, 400

    if not subject or not topics or not 0 <= score <= 100:
        return {"error": "Please enter valid details."}, 400

    if score < 40:
        level = "High Priority"
    elif score < 70:
        level = "Needs Improvement"
    else:
        level = "Good Performance"

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=f"""
            Analyse this student's learning difficulties.

            Subject: {subject}
            Marks: {score}%
            Difficult topics: {topics}

            Provide:
            1. Weak topic analysis
            2. Improvement suggestions
            3. 7-day study plan
            4. Practice questions
            5. Recommended learning resources

            Use simple English and clear headings.
            """
        )

        return {
            "level": level,
            "score": score,
            "analysis": response.text
        }

    except Exception as e:
        print("Weak Topic Error:", type(e).__name__)
        return {"error": "Analysis failed. Please try again."}, 500

@app.route("/save-study", methods=["POST"])
def save_study():
    if "student" not in session:
        return {"error": "Please login first."}, 401

    data = request.get_json(silent=True) or {}
    subject = str(data.get("subject", "")).strip()

    try:
        hours = float(data.get("hours", 0))
        goal = float(data.get("goal", 0))
    except (ValueError, TypeError):
        return {"error": "Invalid hours."}, 400

    if not subject or not (0 < hours <= 24 and 0 < goal <= 24):
        return {"error": "Enter valid study details."}, 400

    with connect_db() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS study_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student TEXT NOT NULL,
                subject TEXT NOT NULL,
                hours REAL NOT NULL,
                goal REAL NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)

        db.execute("""
            INSERT INTO study_history
            (student, subject, hours, goal)
            VALUES (?, ?, ?, ?)
        """, (str(session["student"]), subject, hours, goal))

    return {"message": "Study entry saved!"}

@app.route("/study-history", methods=["GET"])
def study_history():
    if "student" not in session:
        return {"error": "Please login first."}, 401

    with connect_db() as db:
        db.row_factory = sqlite3.Row

        rows = db.execute("""
            SELECT subject, hours, goal, created_at
            FROM study_history
            WHERE student = ?
            ORDER BY id DESC
            LIMIT 20
        """, (str(session["student"]),)).fetchall()

    return {"history": [dict(row) for row in rows]}

# AI Skill Gap Analyzer
@app.route("/skill-gap", methods=["POST"])
def skill_gap():
    if "student" not in session:
        return {"error": "Please login first."}, 401

    data = request.get_json(silent=True) or {}
    skills = str(data.get("skills", "")).strip()
    role = str(data.get("role", "")).strip()

    if not skills or not role:
        return {"error": "Enter skills and target role."}, 400

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=f"""
            You are an expert career skill gap analyzer.

            Current skills: {skills}
            Target job role: {role}

            Analyze the student's career readiness.

            Provide the following sections:

            1. Skill Match Score (0-100%)
            2. Existing Strengths
            3. High Priority Missing Skills
            4. Medium Priority Missing Skills
            5. Low Priority Skills
            6. Missing Soft Skills
            7. Recommended Projects
            8. 30-Day Learning Roadmap
            9. Job Readiness Level

            Use simple English.
            Give realistic and actionable recommendations.
            Treat the match score as an estimate.
            Use clear headings and bullet points.
            """
        )

        return {"analysis": response.text}

    except Exception as e:
        print("Skill Gap Error:", type(e).__name__)
        return {"error": "Skill gap analysis failed."}, 500

# AI Resume Analyzer
@app.route("/resume-analyzer", methods=["POST"])
def resume_analyzer():

    if "student" not in session:
        return {"error": "Please login first."}, 401

    if "resume" not in request.files:
        return {"error": "Please upload a PDF resume."}, 400

    resume = request.files["resume"]
    role = request.form.get("role", "").strip()

    if not resume.filename.lower().endswith(".pdf"):
        return {"error": "Only PDF files are allowed."}, 400

    if not role:
        return {"error": "Please enter a target job role."}, 400

    try:
        file_data = resume.read(5 * 1024 * 1024 + 1)

        if len(file_data) > 5 * 1024 * 1024:
            return {"error": "PDF must be under 5 MB."}, 400

        reader = PdfReader(BytesIO(file_data))

        resume_text = ""

        for page in reader.pages:
            resume_text += (page.extract_text() or "") + "\n"

        if not resume_text.strip():
            return {"error": "No readable text found in PDF."}, 400

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=f"""
            You are an expert resume and ATS analyzer.

            Target Job Role: {role}

            Resume Content:
            {resume_text[:20000]}

            Analyze the resume and provide:

            1. Estimated ATS Score (0-100%)
            2. Resume Strengths
            3. Missing Technical Skills
            4. Missing Soft Skills
            5. Formatting Suggestions
            6. Job Role Matching
            7. Improvement Suggestions
            8. Recommended Projects

            Use simple English and clear headings.
            Treat the ATS score as an estimate.
            """
        )

        return {"analysis": response.text}

    except Exception as e:
        print("Resume Analyzer Error:", type(e).__name__)
        return {"error": "Resume analysis failed."}, 500

if __name__ == "__main__":
    app.run(debug=True)