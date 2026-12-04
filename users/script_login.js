const form = document.querySelector('#login-form');
const password = document.querySelector('#password');
const togglePassword = document.querySelector('.toggle-password');
const status = document.querySelector('#form-status');
const submitButton = form.querySelector('.submit-button');

togglePassword.addEventListener('click', () => {
	const isPassword = password.type === 'password';
	password.type = isPassword ? 'text' : 'password';
	togglePassword.textContent = isPassword ? 'Ocultar' : 'Mostrar';
	togglePassword.setAttribute('aria-label', isPassword ? 'Ocultar contraseña' : 'Mostrar contraseña');
});

form.addEventListener('submit', async (event) => {
	event.preventDefault();
	if (!form.checkValidity()) {
		form.reportValidity();
		return;
	}

	status.textContent = 'Iniciando sesión...';
	submitButton.disabled = true;

	try {
		const response = await fetch('/users/login', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				correo: form.email.value.trim(),
				contraseña: form.password.value
			})
		});

		const data = await response.json().catch(() => ({}));
		if (!response.ok) {
			throw new Error(response.status === 401 ? 'Correo o contraseña incorrectos.' : (data.message || 'No se pudo iniciar sesión.'));
		}

		const token = data.token || data.jwt || data.access_token;
		if (token) {
			localStorage.removeItem('bocadito_token');
            sessionStorage.removeItem('bocadito_token');
            (form.remember.checked ? localStorage : sessionStorage).setItem('bocadito_token', token);
		}
		if (!token) throw new Error('El servidor no devolvió un token.');
        window.location.href = '/index.html';
	} catch (error) {
		status.textContent = error.message || 'No se pudo conectar con el servidor.';
	} finally {
		submitButton.disabled = false;
	}
});
