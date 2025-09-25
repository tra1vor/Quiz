let user = null;
let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let mode = null;
let timer = null;
let timeLeft = 60;
let fetchingQuestions = false;
const QUESTION_THRESHOLD = 5;
const QUESTIONS_PER_FETCH = 10;

document.addEventListener("DOMContentLoaded", () => {
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("token");

    if (storedUser && storedToken) {
        try {
            user = { ...JSON.parse(storedUser), token: storedToken };
        } catch (err) {
            console.error("Ошибка парсинга user:", err);
            localStorage.removeItem("user");
            localStorage.removeItem("token");
        }
    }
    updateNavbar(user);
});

function updateNavbar(user) {
    const navItems = document.getElementById("nav-items");
    if (!navItems) return;

    navItems.innerHTML = user
        ? `<li class="nav-item"><a class="nav-link" href="profile.html">👤 Профиль</a></li>
           <li class="nav-item"><button class="btn btn-danger nav-link" onclick="logout()">Выйти</button></li>`
        : `<li class="nav-item"><a class="nav-link" href="login.html">Войти</a></li>
           <li class="nav-item"><a class="nav-link" href="register.html">Регистрация</a></li>`;
}

function logout() {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    window.location.href = "index.html";
}

async function startGame(selectedMode) {
    if (!user || !user.token) {
        alert("Пожалуйста, авторизуйтесь, чтобы играть!");
        window.location.href = "login.html";
        return;
    }

    mode = selectedMode;
    score = 0;
    currentQuestionIndex = 0;
    questions = [];

    document.getElementById("mode-selection").classList.add("d-none");
    document.getElementById("game-area").classList.remove("d-none");

    const endGameBtn = document.getElementById("end-game-btn");
    if (endGameBtn) {
        endGameBtn.classList.toggle("d-none", mode !== "sequential");
    }

    try {
        await fetchMoreQuestions();

        if (questions.length === 0) {
            throw new Error("Не удалось загрузить вопросы!");
        }

        updateScoreDisplay();
        showQuestion();

        if (mode === "timed") startTimer();
    } catch (err) {
        console.error("Ошибка в startGame:", err);
        alert("Не удалось загрузить вопросы. Попробуйте снова или войдите заново.");
        window.location.href = "login.html";
    }
}

async function fetchMoreQuestions() {
    if (fetchingQuestions) return;
    fetchingQuestions = true;

    try {
        const response = await fetch(
            `https://localhost:7049/api/quiz/generateQuestions?count=${QUESTIONS_PER_FETCH}`,
            {
                headers: { Authorization: `Bearer ${user.token}` },
            }
        );

        console.log("Fetch response status:", response.status);

        if (response.status === 401) {
            alert("Сессия истекла. Пожалуйста, войдите снова.");
            logout();
            return;
        }

        if (!response.ok) {
            const text = await response.text();
            console.error("Ошибка сервера:", text);
            throw new Error(`Ошибка загрузки (${response.status})`);
        }

        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            const text = await response.text();
            console.error("Сервер вернул не JSON:", text);
            throw new Error("Ожидался JSON, но получен HTML/другой формат");
        }

        const newQuestions = await response.json();
        if (!Array.isArray(newQuestions)) {
            throw new Error("Неверный формат данных от сервера");
        }

        questions = questions.concat(newQuestions);
        console.log("Fetched questions:", newQuestions);
    } catch (err) {
        console.error("Ошибка при загрузке вопросов:", err);
        throw err;
    } finally {
        fetchingQuestions = false;
    }
}

async function submitAnswer() {
    const userAnswer = parseInt(document.getElementById("answer").value);
    if (isNaN(userAnswer)) {
        document.getElementById("feedback").textContent = "Введите число!";
        return;
    }

    const q = questions[currentQuestionIndex];
    const correct = userAnswer === q.CorrectAnswer;
    let pointsChange = 0;

    if (correct) {
        pointsChange = q.Points;
        score += pointsChange;
        document.getElementById("feedback").textContent = `✅ Правильно! +${pointsChange} очков`;
    } else {
        pointsChange = -10;
        score = Math.max(0, score + pointsChange);
        document.getElementById("feedback").textContent = `❌ Неправильно! ${pointsChange} очков`;
    }

    updateScoreDisplay();
    currentQuestionIndex++;

    if (questions.length - currentQuestionIndex <= QUESTION_THRESHOLD) {
        fetchMoreQuestions().catch((err) => {
            console.error("Ошибка фоновой загрузки вопросов:", err);
            alert("Не удалось загрузить новые вопросы. Попробуйте снова.");
        });
    }

    setTimeout(showQuestion, 1000);
}

async function showQuestion() {
    if (currentQuestionIndex >= questions.length) {
        if (mode === "sequential" || mode === "timed") {
            try {
                await fetchMoreQuestions();
                if (questions.length > 0) {
                    currentQuestionIndex = 0;
                    showQuestion();
                } else {
                    document.getElementById("question").textContent =
                        mode === "timed"
                            ? "Вопросов нет, ждите окончания времени!"
                            : "Вопросы закончились!";
                    if (mode !== "timed") endGame();
                }
            } catch (err) {
                alert("Не удалось загрузить новые вопросы. Пожалуйста, войдите заново.");
                window.location.href = "login.html";
            }
            return;
        }
    }

    const q = questions[currentQuestionIndex];
    if (!q) {
        document.getElementById("question").textContent = "Вопросы закончились!";
        return;
    }

    document.getElementById("question").textContent = q.Text;
    document.getElementById("answer").value = "";
    document.getElementById("feedback").TextContent = "";
}

function startTimer() {
    timeLeft = 60;
    document.getElementById("timer").textContent = `Оставшееся время: ${timeLeft} сек.`;

    timer = setInterval(() => {
        timeLeft--;
        document.getElementById("timer").textContent = `Оставшееся время: ${timeLeft} сек.`;

        if (timeLeft <= 0) {
            clearInterval(timer);
            endGame();
        }
    }, 1000);
}

async function endGame() {
    clearInterval(timer);

    try {
        const response = await fetch("https://localhost:7049/api/quiz/saveScore", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${user.token}`,
            },
            body: JSON.stringify({ score }),
        });

        if (response.status === 401) {
            alert("Сессия истекла. Пожалуйста, войдите снова.");
            logout();
            return;
        }

        if (!response.ok) {
            const text = await response.text();
            throw new Error("Ошибка при сохранении очков: " + text);
        }

        const result = await response.json();
        console.log("Очки сохранены:", result);
    } catch (err) {
        console.error("Не удалось сохранить очки:", err);
    }

    document.getElementById("game-area").classList.add("d-none");
    document.getElementById("result-area").classList.remove("d-none");
    document.getElementById("final-score").textContent = `Ваш результат: ${score} очков`;
}

function endGameEarly() {
    endGame();
}

function updateScoreDisplay() {
    const scoreEl = document.getElementById("current-score");
    if (scoreEl) {
        scoreEl.textContent = `Текущий счёт: ${score} очков`;
    } else {
        console.error("Element 'current-score' not найден!");
    }
}
