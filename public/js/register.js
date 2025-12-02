(function(){
  const idInput  = document.getElementById('regId');
  const dupBtn   = document.getElementById('dupBtn');
  const dupMsg   = document.getElementById('dupMsg');
  const pw1      = document.getElementById('pw1');
  const pw2      = document.getElementById('pw2');
  const pwMsg    = document.getElementById('pwMsg');
  const submit   = document.getElementById('submitBtn');

  let idChecked = false;
  let pwMatched = false;

  function updateSubmit() { submit.disabled = !(idChecked && pwMatched); }
  function setDup(ok, msg) {
    dupMsg.textContent = msg || '';
    dupMsg.className = 'muted ' + (ok === 'ok' ? 'ok' : ok === 'err' ? 'err' : '');
  }

  function checkPw() {
    const a = pw1.value, b = pw2.value;
    if (!a || !b) { pwMsg.textContent = ''; pwMatched = false; }
    else if (a !== b) { pwMsg.textContent = '비밀번호가 일치하지 않습니다.'; pwMatched = false; }
    else { pwMsg.textContent = '비밀번호가 일치합니다.'; pwMatched = true; }
    updateSubmit();
  }
  pw1.addEventListener('input', checkPw);
  pw2.addEventListener('input', checkPw);

  dupBtn.addEventListener('click', async () => {
    const id = (idInput.value || '').trim();
    if (!id) { setDup('err', 'ID를 입력하세요.'); idChecked = false; return updateSubmit(); }
    try {
      const res = await fetch('/api/users/exists?id=' + encodeURIComponent(id));
      const data = await res.json();
      if (!data.ok) { setDup('err', '확인 실패'); idChecked = false; }
      else if (data.exists) { setDup('err', '이미 사용 중인 ID입니다.'); idChecked = false; }
      else { setDup('ok', '사용 가능한 ID입니다!'); idChecked = true; }
    } catch (e) { setDup('err', '네트워크 오류'); idChecked = false; }
    updateSubmit();
  });
})();

// --- submit handler to call /register and store token ---
(function(){
  const form = document.querySelector('form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const id = (fd.get('id')||'').trim();
    const password = fd.get('pw1') || fd.get('password') || '';
    const name = (fd.get('name')||'').trim();
    try {
      const res = await fetch('/register', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ id, password, name })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'REGISTER_FAILED');
      localStorage.setItem('access_token', data.token);
      location.href = '/home';
    } catch (e) {
      alert('회원가입 실패: '+ e.message);
    }
  });

  const token = localStorage.getItem('access_token');
  if (token) location.replace('/home');
})();
