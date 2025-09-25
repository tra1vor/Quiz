let user = null;

document.addEventListener('DOMContentLoaded', () => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    if (storedUser && storedToken) {
        user = { ...JSON.parse(storedUser), token: storedToken };
    }
    updateNavbar(user);

    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            register();
        });
    }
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

function showNotification(message, type) {
    const notification = document.getElementById('notification');
    if (notification) {
        notification.textContent = message;
        notification.className = `notification ${type}`;
        notification.style.display = 'block';
        setTimeout(() => notification.style.display = 'none', 3000);
    } else {
        alert(message);
    }
}

async function register() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const email = document.getElementById('email').value.trim();

    if (!username || !password || !email) {
        showNotification('Введите имя, пароль и email!', 'error');
        return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showNotification('Некорректный email!', 'error');
        return;
    }

    try {
        const response = await fetch('https://localhost:7049/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password, email })
        });

        if (!response.ok) {
            const errData = await response.json();
            const errorMessage = errData.message || 'Произошла ошибка при регистрации. Попробуйте снова.';
            showNotification(errorMessage, 'error');
            return;
        }

        const data = await response.json();

        localStorage.setItem('user', JSON.stringify({
            id: data.id,
            username: data.username,
            email: data.email
        }));
        localStorage.setItem('token', data.token);

        user = { id: data.id, username: data.username, email: data.email, token: data.token };
        updateNavbar(user);

        showNotification('Регистрация успешна!', 'success');
        setTimeout(() => window.location.href = 'index.html', 1000);
    } catch (error) {
        showNotification('Ошибка соединения. Проверьте интернет и попробуйте снова.', 'error');
    }
}

function logout() {
    user = null;
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    updateNavbar(user);
    showNotification('Вы вышли из аккаунта.', 'success');
    setTimeout(() => window.location.href = 'index.html', 500);
}

