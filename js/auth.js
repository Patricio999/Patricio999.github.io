// js/auth.js - Sistema completo de autenticación

// Función para manejar el login
function handleLogin() {
    const loginForm = document.getElementById('loginForm');
    const messageDiv = document.getElementById('message');
    
    if (!loginForm) return; // Solo ejecutar en la página de login
    
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        
        // Validar credenciales
        if (username === 'admin' && password === 'admin123') {
            // Credenciales correctas
            showMessage('Login exitoso! Redirigiendo...', 'success');
            localStorage.setItem('isAuthenticated', 'true');
            localStorage.setItem('username', username);
            
            // Redirigir después de un breve delay
            setTimeout(() => {
                window.location.href = 'admin.html';
            }, 1000);
        } else {
            // Credenciales incorrectas
            showMessage('Usuario o contraseña incorrectos', 'error');
        }
    });
    
    function showMessage(message, type) {
        messageDiv.textContent = message;
        messageDiv.className = `message ${type}`;
        messageDiv.style.display = 'block';
        
        // Ocultar mensaje después de 3 segundos
        setTimeout(() => {
            messageDiv.style.display = 'none';
        }, 3000);
    }
    
    // Verificar si ya está autenticado
    if (localStorage.getItem('isAuthenticated') === 'true') {
        window.location.href = 'admin.html';
    }
}

// Función para verificar autenticación en otras páginas
function checkAuthentication() {
    const isAuthenticated = localStorage.getItem('isAuthenticated');
    if (!isAuthenticated || isAuthenticated !== 'true') {
        window.location.href = 'index.html';
        return false;
    }
    return true;
}

// Función para cerrar sesión
function logout() {
    if (confirm('¿Estás seguro de que quieres cerrar sesión?')) {
        localStorage.removeItem('isAuthenticated');
        localStorage.removeItem('username');
        window.location.href = 'index.html';
    }
}

// Función para obtener el nombre de usuario actual
function getCurrentUsername() {
    return localStorage.getItem('username') || 'Administrador';
}

// Inicializar el sistema de login cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    handleLogin();
});