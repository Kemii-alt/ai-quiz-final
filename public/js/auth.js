
(() => {
  const client = window.supabaseClient;

  const btnAuth = document.getElementById('btnAuth');
  const btnLogout = document.getElementById('btnLogout');
  const userEmail = document.getElementById('userEmail');
  const dialog = document.getElementById('authDialog');
  const form = document.getElementById('authForm');
  const title = document.getElementById('authTitle');
  const submit = document.getElementById('authSubmit');
  const toggle = document.getElementById('authToggle');
  const message = document.getElementById('authMessage');
  const password = document.getElementById('authPassword');

  let mode = 'login';

  function showMessage(text) {
    message.textContent = text;
  }

  function setMode(newMode) {
    mode = newMode;
    title.textContent = mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản';
    submit.textContent = mode === 'login' ? 'Đăng nhập' : 'Đăng ký';
    toggle.textContent = mode === 'login'
      ? 'Chưa có tài khoản? Đăng ký'
      : 'Đã có tài khoản? Đăng nhập';
    showMessage('');
    password.value = '';
  }

  function updateUser(session) {
    const user = session?.user;

    btnAuth.hidden = !!user;
    btnLogout.hidden = !user;
    userEmail.hidden = !user;
    userEmail.textContent = user?.email || '';
  }

  btnAuth.addEventListener('click', () => {
    setMode('login');
    dialog.showModal();
  });

  toggle.addEventListener('click', () => {
    setMode(mode === 'login' ? 'signup' : 'login');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('authEmail').value.trim();
    const passwordValue = password.value;

    submit.disabled = true;
    showMessage('Đang xử lý...');

    try {
      let result;

      if (mode === 'signup') {
        result = await client.auth.signUp({
          email,
          password: passwordValue
        });

        if (!result.error && !result.data.session) {
          showMessage('Đăng ký thành công! Hãy kiểm tra email để xác nhận tài khoản.');
          return;
        }
      } else {
        result = await client.auth.signInWithPassword({
          email,
          password: passwordValue
        });
      }

      if (result.error) throw result.error;

      dialog.close();
      form.reset();
    } catch (error) {
      showMessage(error.message || 'Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      submit.disabled = false;
    }
  });

  btnLogout.addEventListener('click', async () => {
    const { error } = await client.auth.signOut();

    if (error) {
      alert(error.message);
    }
  });

  client.auth.onAuthStateChange((_event, session) => {
    updateUser(session);
    window.dispatchEvent(new CustomEvent('auth-state-changed', {
      detail: { session }
    }));
  });

  client.auth.getSession().then(({ data, error }) => {
    if (error) {
      console.error(error.message);
      return;
    }
    updateUser(data.session);
  });
})();
