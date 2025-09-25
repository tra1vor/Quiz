let user = null;

document.addEventListener('DOMContentLoaded', () => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    if (storedUser && storedToken) {
        user = { ...JSON.parse(storedUser), token: storedToken };
    }
    updateNavbar(user);
    loadTopPlayers();
});

function updateNavbar(user) {
    const navItems = document.getElementById('nav-items');
    if (!navItems) return;
    navItems.innerHTML = user
        ? `<li class="nav-item"><a class="nav-link" href="profile.html">👤 Профиль</a></li>
           <li class="nav-item"><button class="btn btn-danger nav-link" onclick="logout()">Выйти</button></li>`
        : `<li class="nav-item"><a class="nav-link" href="login.html">Войти</a></li>
           <li class="nav-item"><a class="nav-link" href="register.html">Регистрация</a></li>`;
}

function logout() {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    window.location.href = "index.html";
}

function navigateToGame() {
    window.location.href = "game.html";
}

async function loadTopPlayers() {
    try {
        const response = await fetch("https://localhost:7049/api/quiz/topPlayers?count=10");
        if (!response.ok) throw new Error("Ошибка загрузки топа игроков");
        const players = await response.json();
        const tbody = document.querySelector("#top-players tbody");
        tbody.innerHTML = "";
        players.forEach((p, index) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${index + 1}</td>
                <td>${p.Username}</td>
                <td>${p.BonusPoints}</td>
                <td>${p.LastScore}</td>`;
            tbody.appendChild(row);
        });
    } catch (err) {
        console.error(err);
    }
}
