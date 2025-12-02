(function(){
  const form = document.querySelector('form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const id = formData.get('id').trim();
    const password = formData.get('password');
    if (!id || !password) return alert('ID/PW 입력');

    try {
      const res = await fetch('/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ id, password })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'LOGIN_FAILED');
      localStorage.setItem('access_token', data.token);
      location.href = '/home';
    } catch (e) {
      alert('로그인 실패: ' + e.message);
    }
  });

  // 이미 토큰이 있으면 /home으로
  const token = localStorage.getItem('access_token');
  if (token) location.replace('/home');
})();
