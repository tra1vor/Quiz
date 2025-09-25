let user = null;

document.addEventListener('DOMContentLoaded', async () => {
    console.log('Profile page loaded');

    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');

    if (storedUser && storedToken) {
        user = { ...JSON.parse(storedUser), token: storedToken };
    } else {
        alert("Вы должны войти!");
        window.location.href = "/login.html";
        return;
    }

    updateNavbar(user);

    try {
        const response = await fetch('https://localhost:7049/api/auth/profile', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${user.token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                localStorage.clear();
                alert("Сессия истекла, войдите снова.");
                window.location.href = "/login.html";
                return;
            }
            throw new Error(`Failed to load profile: ${response.status}`);
        }

        const data = await response.json();
        console.log("Profile data:", data);

        setText('username', data.Username || "-");
        setText('email', data.Email || "-");
        setText('score', data.LastScore ?? "0");
        setText('bonusPoints', data.BonusPoints ?? "0")
        setText('rank', data.Rank ?? "-");

    } catch (error) {
        console.error("Error loading profile:", error);
        alert("Ошибка загрузки профиля!");
    }
});

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) {
        el.textContent = value;
    } else {
        console.warn(`Элемент с id="${id}" не найден на странице`);
    }
}

function updateNavbar(user) {
    const navItems = document.getElementById('nav-items');
    if (navItems) {
        navItems.innerHTML = user
            ? `<li class="nav-item"><button class="btn btn-info nav-link" onclick="navigateToProfile()">Профиль</button></li>
               <li class="nav-item"><button class="btn btn-danger nav-link" onclick="logout()">Выйти</button></li>`
            : `<li class="nav-item"><a class="nav-link" href="login.html">Войти</a></li>
               <li class="nav-item"><a class="nav-link" href="register.html">Регистрация</a></li>`;
    }
}

function logout() {
    user = null;
    localStorage.clear();
    updateNavbar(user);
    alert('Вы вышли из системы.');
    navigateToHome();
}

function navigateToHome() {
    window.location.href = '/index.html';
}

function navigateToProfile() {
    if (user) window.location.href = '/profile.html';
    else {
        alert('Сначала войдите!');
        setTimeout(() => window.location.href = '/login.html', 1000);
    }
}



