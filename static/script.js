// Attendance Calculator
const attendanceForm = document.getElementById("attendance-form");

if (attendanceForm) {
    attendanceForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const total = Number(document.getElementById("total").value);
    const attended = Number(document.getElementById("attended").value);
    const result = document.getElementById("result");

    if (total <= 0 || attended < 0 || attended > total) {
        result.textContent = "Please enter valid values.";
        return;
    }

    const percentage = (attended / total) * 100;

    result.textContent =
        "Your Attendance: " + percentage.toFixed(2) + "%";
});
}

// AI Marks Prediction
const marksForm = document.getElementById("marks-form");

if (marksForm) {
    marksForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const hours = Number(document.getElementById("hours").value);
    const attendance = Number(document.getElementById("percentage").value);

    const result = document.getElementById("marks-result");
    const suggestion = document.getElementById("study-suggestion");

    result.textContent = "Predicting marks...";

    try {

        const response = await fetch("/predict", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                hours: hours,
                attendance: attendance
            })
        });

        const data = await response.json();

        if (!response.ok) {
            result.textContent = data.error || "Prediction failed.";
            return;
        }

        result.textContent =
            "AI Predicted Marks: " +
            Number(data.marks).toFixed(2) + " / 100";

        result.style.color = "#38bdf8";
        result.style.marginTop = "20px";

        // Study Suggestions
        if (attendance < 75) {

            suggestion.textContent =
                "Try to attend more classes and revise missed topics.";

        } else if (hours < 3) {

            suggestion.textContent =
                "Try adding a daily revision session to your routine.";

        } else {

            suggestion.textContent =
                "Keep up your routine and practice with mock tests.";

        }

    } catch (error) {

        result.textContent = "Server connection error.";

    }
});

}
const performanceForm = document.getElementById("performance-form");

if (performanceForm) {
    performanceForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const subjects = {
            Mathematics: Number(document.getElementById("math").value),
            Programming: Number(document.getElementById("programming").value),
            Database: Number(document.getElementById("database").value),
            AI: Number(document.getElementById("ai").value)
        };

        const response = await fetch("/performance", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ subjects })
        });

        const data = await response.json();

        document.getElementById("performance-result").innerHTML = `
            <h3>Performance Analysis</h3>
            <p>Average: ${data.average.toFixed(2)}%</p>
            <p>Strongest Subject: ${data.strongest_subject}</p>
            <p>Weakest Subject: ${data.weakest_subject}</p>
        `;

        drawPerformanceChart(subjects);
    });
}

function drawPerformanceChart(subjects) {
    const canvas = document.getElementById("performance-chart");
    const ctx = canvas.getContext("2d");

    canvas.width = 400;
    canvas.height = 250;

    ctx.clearRect(0, 0, 400, 250);

    const names = Object.keys(subjects);

    names.forEach((name, i) => {
        const score = subjects[name];
        const height = score * 1.8;
        const x = 25 + i * 95;
        const y = 210 - height;

        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(x, y, 55, height);

        ctx.fillStyle = "#ffffff";
        ctx.font = "13px Arial";
        ctx.fillText(score + "%", x + 10, y - 8);
        ctx.fillText(name, x, 230);
    });
}
const plannerForm = document.getElementById("planner-form");

if (plannerForm) {
    plannerForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const hours = Number(
            document.getElementById("study-hours").value
        );

        const subjects = {
            Mathematics: Number(document.getElementById("math").value),
            Programming: Number(document.getElementById("programming").value),
            Database: Number(document.getElementById("database").value),
            AI: Number(document.getElementById("ai").value)
        };

        const result = document.getElementById("planner-result");

        try {
            const response = await fetch("/study-planner", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ subjects, hours })
            });

            const data = await response.json();

            if (!response.ok) {
                result.textContent = data.error;
                return;
            }

            let html = "<h3>Your Daily Study Plan</h3>";

            data.plan.forEach(item => {
                html += `
                    <p>
                        <strong>${item.subject}</strong><br>
                        Priority: ${item.priority}<br>
                        Study Time: ${item.minutes} minutes
                    </p>
                `;
            });

            result.innerHTML = html;

        } catch (error) {
            result.textContent = "Unable to generate study plan.";
        }
    });
}
const chatbotForm = document.getElementById("chatbot-form");

if (chatbotForm) {
    chatbotForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const message = document.getElementById("chat-message").value;
        const responseBox = document.getElementById("chat-response");

        responseBox.textContent = "Thinking...";

        try {
            const response = await fetch("/chatbot", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ message: message })
            });

            const data = await response.json();
            responseBox.textContent = "Bot: " + data.reply;

        } catch (error) {
            responseBox.textContent = "Something went wrong.";
        }
    });
}
// Smart AI Study Recommendations
const recommendationBtn =
    document.getElementById("recommendation-btn");

if (recommendationBtn) {
    recommendationBtn.addEventListener("click", async function() {

        const result =
            document.getElementById("recommendation-result");

        const fields = [
            "math", "programming", "database", "ai"
        ];

        if (fields.some(id =>
            !document.getElementById(id).value
        )) {
            result.textContent =
                "Pehle Performance Analysis mein marks bharo.";
            return;
        }

        const subjects = {
            Mathematics: Number(document.getElementById("math").value),
            Programming: Number(document.getElementById("programming").value),
            Database: Number(document.getElementById("database").value),
            AI: Number(document.getElementById("ai").value)
        };

        const hours = Number(
            document.getElementById("study-hours").value
        );

        const attendance = Number(
            document.getElementById("percentage").value
        );

        if (!hours || hours > 24 ||
            !document.getElementById("percentage").value ||
            attendance < 0 || attendance > 100 ||
            Object.values(subjects).some(
                score => score < 0 || score > 100
            )) {
            result.textContent =
                "Pehle valid marks, study hours aur attendance bharo.";
            return;
        }

        result.textContent =
            "Gemini AI is generating your study recommendations...";

        recommendationBtn.disabled = true;

        try {
            const response = await fetch("/recommendations", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    subjects,
                    hours,
                    attendance
                })
            });

            const data = await response.json();

            if (!response.ok) {
                result.textContent =
                    data.error || "Recommendation failed.";
                return;
            }

            result.textContent =
                "Weakest Subject: " + data.weakest_subject +
                "\n\n" + data.recommendations;

        } catch (error) {
            result.textContent = "Server connection error.";
        } finally {
            recommendationBtn.disabled = false;
        }
    });
}
// Student Progress Dashboard
const progressBtn = document.getElementById("progress-btn");

if (progressBtn) {
    progressBtn.addEventListener("click", function() {

        const result = document.getElementById("progress-result");

        const fields = ["math", "programming", "database", "ai"];

        if (fields.some(id => document.getElementById(id).value === "")) {
            result.textContent = "Please enter all subject marks first.";
            return;
        }

        const subjects = {
            Mathematics: Number(document.getElementById("math").value),
            Programming: Number(document.getElementById("programming").value),
            Database: Number(document.getElementById("database").value),
            AI: Number(document.getElementById("ai").value)
        };

        if (Object.values(subjects).some(
            score => !Number.isFinite(score) || score < 0 || score > 100
        )) {
            result.textContent = "Enter marks between 0 and 100.";
            return;
        }

        const scores = Object.values(subjects);
        const average = scores.reduce((a, b) => a + b, 0) / scores.length;

        const strongest = Object.keys(subjects).reduce(
            (a, b) => subjects[a] >= subjects[b] ? a : b
        );

        const weakest = Object.keys(subjects).reduce(
            (a, b) => subjects[a] <= subjects[b] ? a : b
        );

        let grade;

        if (average >= 90) grade = "A+";
        else if (average >= 80) grade = "A";
        else if (average >= 70) grade = "B";
        else if (average >= 60) grade = "C";
        else grade = "Needs Improvement";

        result.textContent =
            "Average Marks: " + average.toFixed(2) + "%\n" +
            "Strongest Subject: " + strongest + "\n" +
            "Weakest Subject: " + weakest + "\n" +
            "Performance Grade: " + grade;

        result.style.whiteSpace = "pre-line";
        result.style.lineHeight = "2";
        result.style.color = "#38bdf8";
    });
}
// Smart Study Timetable
const timetableForm = document.getElementById("timetable-form");

if (timetableForm) {
    timetableForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const hours = Number(
            document.getElementById("study-hours").value
        );
        const weak = document.getElementById("weak-subject").value;
        const result = document.getElementById("timetable-result");

        if (!Number.isFinite(hours) || hours < 1 || hours > 12) {
            result.textContent = "Enter study hours between 1 and 12.";
            return;
        }

        const subjects = [
            "Mathematics", "Programming", "Database", "AI"
        ];

        const totalMinutes = Math.round(hours * 60);
        const revision = Math.round(totalMinutes * 0.15);
        const studyMinutes = totalMinutes - revision;
        const otherTime = Math.floor(studyMinutes * 0.15);
        const weakTime = studyMinutes - otherTime * 3;

        const plan = subjects.map(subject => ({
            subject: subject,
            minutes: subject === weak ? weakTime : otherTime
        }));

        plan.push({
            subject: "Revision",
            minutes: revision
        });

        result.textContent = "📅 Your Daily Study Plan\n\n" +
            plan.map(item =>
                `${item.subject}: ${item.minutes} minutes`
            ).join("\n") +
            `\n\nTotal: ${totalMinutes} minutes`;

        result.style.whiteSpace = "pre-line";
        result.style.lineHeight = "1.8";
    });
}
// AI Smart Quiz Generator
const quizForm = document.getElementById("quiz-form");

if (quizForm) {
    quizForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const topic = document.getElementById("quiz-topic").value.trim();
        const level = document.getElementById("quiz-level").value;
        const result = document.getElementById("quiz-result");

        result.textContent = "🤖 AI Quiz generating...";

        try {
            const response = await fetch("/generate-quiz", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ topic, level })
            });

            const data = await response.json();

            if (!response.ok || !Array.isArray(data.questions)) {
                throw new Error(data.error || "Quiz generation failed.");
            }

            result.replaceChildren();

            data.questions.forEach((q, index) => {
                const card = document.createElement("div");
                card.className = "quiz-card";

                const heading = document.createElement("h3");
                heading.textContent = `${index + 1}. ${q.question}`;
                card.appendChild(heading);

                q.options.forEach((option, i) => {
                    const label = document.createElement("label");
                    const radio = document.createElement("input");

                    radio.type = "radio";
                    radio.name = `quiz-q-${index}`;
                    radio.value = i;

                    label.append(radio, ` ${option}`);
                    card.appendChild(label);
                    card.appendChild(document.createElement("br"));
                });

                result.appendChild(card);
            });

            const submit = document.createElement("button");
            submit.type = "button";
            submit.textContent = "🏆 Check Score";
            submit.className = "btn";

            submit.addEventListener("click", function() {
                let score = 0;

                data.questions.forEach((q, index) => {
                    const selected = result.querySelector(
                        `input[name="quiz-q-${index}"]:checked`
                    );

                    if (selected && Number(selected.value) === q.answer) {
                        score++;
                    }
                });

                let scoreBox = document.getElementById("quiz-score");

                if (!scoreBox) {
                    scoreBox = document.createElement("h2");
                    scoreBox.id = "quiz-score";
                    result.appendChild(scoreBox);
                }

                scoreBox.textContent =
                    `🏆 Your Score: ${score}/${data.questions.length}`;
            });

            result.appendChild(submit);

        } catch (error) {
            result.textContent = "❌ " + error.message;
        }
    });
}
// AI Mock Interview
const interviewForm = document.getElementById("interview-form");

if (interviewForm) {
    interviewForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const role = document.getElementById("job-role").value;
        const result = document.getElementById("interview-result");

        result.textContent = "🤖 AI Interviewer is preparing your question...";

        try {
            const response = await fetch("/start-interview", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ role })
            });

            const data = await response.json();

            if (!response.ok || !data.question) {
                throw new Error(data.error || "Interview failed.");
            }

            result.replaceChildren();

            const heading = document.createElement("h3");
            heading.textContent = "🎤 Interview Question";

            const question = document.createElement("p");
            question.textContent = data.question;

            const answer = document.createElement("textarea");
            answer.placeholder = "Write your interview answer here...";
            answer.rows = 5;
            answer.style.width = "100%";
            answer.style.padding = "15px";
            answer.style.marginTop = "15px";

            const button = document.createElement("button");
            button.type = "button";
            button.className = "btn";
            button.textContent = "🏆 Evaluate Answer";

            const feedback = document.createElement("div");
            feedback.id = "interview-feedback";
            feedback.style.whiteSpace = "pre-wrap";

            button.addEventListener("click", async function() {
                const studentAnswer = answer.value.trim();

                if (!studentAnswer) {
                    feedback.textContent = "Please enter your answer.";
                    return;
                }

                button.disabled = true;
                feedback.textContent = "🤖 AI is evaluating your answer...";

                try {
                    const response = await fetch("/evaluate-interview", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            role,
                            question: data.question,
                            answer: studentAnswer
                        })
                    });

                    const evaluation = await response.json();

                    if (!response.ok || !evaluation.feedback) {
                        throw new Error(evaluation.error || "Evaluation failed.");
                    }

                    feedback.textContent = evaluation.feedback;

                } catch (error) {
                    feedback.textContent = "❌ " + error.message;
                } finally {
                    button.disabled = false;
                }
            });

            result.append(heading, question, answer, button, feedback);

        } catch (error) {
            result.textContent = "❌ " + error.message;
        }
    });
}
// AI Voice Answer
const voiceBtn = document.getElementById("voice-answer-btn");
const voiceStatus = document.getElementById("voice-status");

if (voiceBtn && voiceStatus) {
    const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        voiceBtn.disabled = true;
        voiceStatus.textContent = "Use Google Chrome for voice input.";
    } else {
        const recognition = new SpeechRecognition();

        recognition.lang = "en-IN";
        recognition.continuous = false;
        recognition.interimResults = false;

        voiceBtn.addEventListener("click", function () {
            const answerBox = document.querySelector(
                "#interview-result textarea"
            );

            if (!answerBox) {
                voiceStatus.textContent = "Start Interview first.";
                return;
            }

            try {
                recognition.start();
            } catch (error) {
                voiceStatus.textContent = "Please try again.";
            }
        });

        recognition.onstart = function () {
            voiceBtn.disabled = true;
            voiceStatus.textContent = "🎙️ Listening... Speak now.";
        };

        recognition.onresult = function (event) {
            const answerBox = document.querySelector(
                "#interview-result textarea"
            );

            if (answerBox) {
                const transcript = event.results[0][0].transcript;
                answerBox.value =
                    (answerBox.value.trim() + " " + transcript).trim();

                voiceStatus.textContent = "✅ Voice answer added.";
            }
        };

        recognition.onerror = function (event) {
            voiceStatus.textContent =
                "❌ Microphone error: " + event.error;
        };

        recognition.onend = function () {
            voiceBtn.disabled = false;
        };
    }
}
// AI Career Roadmap Generator
(function () {
    const form = document.getElementById("career-roadmap-form");

    if (!form) return;

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const skills = document.getElementById("current-skills").value;
        const role = document.getElementById("target-role").value;
        const result = document.getElementById("career-roadmap-result");

        result.textContent = "🤖 AI आपका Career Roadmap बना रहा है...";

        try {
            const response = await fetch("/career-roadmap", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ skills, role })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Roadmap generate नहीं हुआ।");
            }

            result.textContent = data.roadmap;
            result.style.whiteSpace = "pre-wrap";

        } catch (error) {
            result.textContent = "❌ " + error.message;
        }
    });
})();
// AI Weak Topic Detector
(function () {
    const form = document.getElementById("weak-topic-form");

    if (!form) return;

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const subject = document.getElementById("weak-subject").value;
        const score = Number(document.getElementById("weak-score").value);
        const topics = document.getElementById("weak-topics").value;

        const result = document.getElementById("weak-topic-result");
        const button = form.querySelector("button");

        result.textContent = "🤖 AI analysing your weak topics...";
        button.disabled = true;

        try {
            const response = await fetch("/weak-topic", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    subject: subject,
                    score: score,
                    topics: topics
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Analysis failed.");
            }

            const color = score < 40
                ? "#ef4444"
                : score < 70
                ? "#f59e0b"
                : "#22c55e";

            result.innerHTML = `
                <h3>📊 Performance Analysis</h3>
                <p>Score: ${score}%</p>
                <div style="background:#334155; border-radius:20px;
                            height:14px; overflow:hidden;">
                    <div style="width:${score}%; height:100%;
                                background:${color}; border-radius:20px;">
                    </div>
                </div>
                <p style="color:${color}; font-weight:bold;">
                    ${data.level}
                </p>
                <div class="weak-analysis"></div>
            `;

            const analysis = result.querySelector(".weak-analysis");
            analysis.textContent = data.analysis;
            analysis.style.whiteSpace = "pre-wrap";

        } catch (error) {
            result.textContent = "❌ " + error.message;
        } finally {
            button.disabled = false;
        }
    });
})();
// Daily Study Tracker - Save to Database
const trackerForm = document.getElementById("study-tracker-form");

if (trackerForm) {
    trackerForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const subject = document.getElementById("tracker-subject").value;
        const hours = Number(document.getElementById("tracker-hours").value);
        const goal = Number(document.getElementById("tracker-goal").value);

        const result = document.getElementById("study-tracker-result");

        try {
            const response = await fetch("/save-study", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    subject: subject,
                    hours: hours,
                    goal: goal
                })
            });

            const data = await response.json();

            if (response.ok) {
                const percent = Math.round((hours / goal) * 100);

                result.textContent =
                    `Study Saved! ${subject} - ${percent}% completed.`;
            } else {
                result.textContent = data.message || "Save failed!";
            }

        } catch (error) {
            result.textContent = "Database connection error!";
        }
    });
}
// Study History
(function () {
    const button = document.getElementById("load-history-btn");

    if (!button) return;

    button.addEventListener("click", async function () {
        const result = document.getElementById("study-history-result");

        result.textContent = "Loading study history...";

        try {
            const response = await fetch("/study-history");
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "History load failed.");
            }

            result.replaceChildren();

            if (data.history.length === 0) {
                result.textContent = "No study history found.";
                return;
            }

            data.history.forEach(function (entry) {
                const card = document.createElement("div");
                card.className = "history-card";

                const percent = Math.round(
                    (entry.hours / entry.goal) * 100
                );

                card.textContent =
                    `📚 ${entry.subject} | ` +
                    `Hours: ${entry.hours} | ` +
                    `Goal: ${entry.goal} | ` +
                    `Progress: ${percent}% | ` +
                    `Date: ${entry.created_at}`;

                result.appendChild(card);
            });

        } catch (error) {
            result.textContent = "❌ " + error.message;
        }
    });
})();
// AI Skill Gap Analyzer
const skillGapForm = document.getElementById("skill-gap-form");

if (skillGapForm) {
    skillGapForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const skills = document.getElementById("gap-current-skills").value;
const role = document.getElementById("gap-target-role").value;
        const result = document.getElementById("skill-gap-result");

        const matchContainer = document.getElementById("skill-match-container");
        const progressFill = document.getElementById("skill-progress-fill");
        const matchPercent = document.getElementById("skill-match-percent");
        const button = skillGapForm.querySelector("button");

        if (matchContainer) {
            matchContainer.style.display = "none";
        }

        result.textContent = "🤖 AI is analyzing your skills...";
        button.disabled = true;

        try {
            const response = await fetch("/skill-gap", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ skills, role })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Analysis failed.");
            }

            result.textContent = data.analysis;
            result.style.whiteSpace = "pre-wrap";

            const scoreMatch = data.analysis.match(/(\d{1,3})\s*%/);

            if (scoreMatch && matchContainer && progressFill && matchPercent) {
                const score = Math.min(100, Number(scoreMatch[1]));

                matchContainer.style.display = "block";
                matchPercent.textContent = score + "%";

                setTimeout(function() {
                    progressFill.style.width = score + "%";
                }, 100);
            }

        } catch (error) {
            result.textContent = "❌ " + error.message;
            console.error(error);
        } finally {
            button.disabled = false;
        }
    });
}
// AI Resume Analyzer
const resumeForm = document.getElementById("resume-analyzer-form");

if (resumeForm) {
    resumeForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const file = document.getElementById("resume-file").files[0];
        const role = document.getElementById("resume-role").value;
        const result = document.getElementById("resume-analyzer-result");
        const button = resumeForm.querySelector("button");

        if (!file || !role) {
            result.textContent = "Please select a PDF and job role.";
            return;
        }

        const formData = new FormData();
        formData.append("resume", file);
        formData.append("role", role);

        result.textContent = "AI is analyzing your resume...";
        button.disabled = true;

        try {
            const response = await fetch("/resume-analyzer", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                result.textContent = data.error || "Analysis failed.";
                return;
            }

            result.textContent = data.analysis;
            result.style.whiteSpace = "pre-wrap";

        } catch (error) {
            result.textContent = "Server connection error.";
        } finally {
            button.disabled = false;
        }
    });
}