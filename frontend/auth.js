// Auth Management Script

const showToast = (message) => {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => { toast.classList.remove('show'); }, 3000);
};

window.switchForm = (formType) => {
    if (formType === 'signup') {
        document.getElementById('login-form').classList.remove('active');
        document.getElementById('signup-form').classList.add('active');
        document.getElementById('form-signup').reset();
    } else {
        document.getElementById('signup-form').classList.remove('active');
        document.getElementById('login-form').classList.add('active');
        document.getElementById('form-login').reset();
    }
};

document.addEventListener('DOMContentLoaded', () => {
    
    // Login Submission
    document.getElementById('form-login').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch('http://localhost:3000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();

            if (response.ok) {
                // Save user session details
                localStorage.setItem('attendpro_user', JSON.stringify(data.user));
                localStorage.setItem('attendpro_token', data.token);
                // Redirect to main admin dashboard
                window.location.href = 'index.html';
            } else {
                showToast(data.error || 'Login failed');
            }
        } catch (error) {
            console.error('Error:', error);
            showToast('Network error, could not connect to server.');
        }
    });

    // Signup Submission
    document.getElementById('form-signup').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;

        try {
            const response = await fetch('http://localhost:3000/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            
            const data = await response.json();

            if (response.ok) {
                showToast('Account created successfully! Please login.');
                switchForm('login'); 
            } else {
                showToast(data.error || 'Signup failed');
            }
        } catch (error) {
            console.error('Error:', error);
            showToast('Network error, could not connect to server.');
        }
    });

    // Check if user is already logged in
    const token = localStorage.getItem('attendpro_token');
    if(token) {
        window.location.href = 'index.html'; // auto redirect if session active
    }
});
