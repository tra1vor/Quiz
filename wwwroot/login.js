
async function login() {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();
    const notification = document.getElementById("notification");

    if (!username || !password) {
        notification.textContent = "Заполните все поля!";
        return;
    }

    try {
        const response = await fetch("https://localhost:7049/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        if (!response.ok) {
            notification.textContent = "Неверный логин или пароль";
            return;
        }

        const data = await response.json();


        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify({ username: data.username, email: data.email }));

        notification.textContent = "Вход выполнен!";
        notification.style.color = "green";


        setTimeout(() => window.location.href = "profile.html", 1000);
    } catch (err) {
        console.error("Ошибка авторизации", err);
        notification.textContent = "Ошибка соединения с сервером";
    }
}



