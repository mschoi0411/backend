// public/js/home.js

(async function () {
  const token = localStorage.getItem('access_token');
  if (!token) {
    location.replace('/login');
    return;
  }

  const headers = {
    Authorization: 'Bearer ' + token,
    'Content-Type': 'application/json'
  };

  // 사용자 정보
  let me;
  try {
    const res = await fetch('/api/me', { headers });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error();
    me = data;
  } catch (e) {
    localStorage.removeItem('access_token');
    location.replace('/login');
    return;
  }

  const welcome = document.getElementById('welcome');
  const userInfo = document.getElementById('userInfo');
  if (welcome) welcome.textContent = '방 목록';
  if (userInfo) {
    userInfo.textContent = `로그인: ${me.name || me.id}님`;
  }

  // 로그아웃
  const logout = document.getElementById('logout');
  if (logout) {
    logout.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        await fetch('/logout');
      } catch (e) {}
      localStorage.removeItem('access_token');
      location.replace('/login');
    });
  }

  const roomTbody = document.getElementById('roomTbody');
  const noRoomsMsg = document.getElementById('noRoomsMsg');

  async function loadRooms() {
    try {
      const res = await fetch('/api/rooms', { headers });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error('ROOM_LIST_FAILED');
      const rooms = data.rooms || [];
      renderRooms(rooms);
    } catch (e) {
      console.error(e);
      alert('방 목록을 불러오지 못했습니다.');
    }
  }

  function renderRooms(rooms) {
    roomTbody.innerHTML = '';
    if (!rooms.length) {
      noRoomsMsg.style.display = 'block';
      return;
    } else {
      noRoomsMsg.style.display = 'none';
    }

    rooms.forEach((room) => {
      const tr = document.createElement('tr');
      tr.style.borderBottom = '1px solid var(--line)';

      const tdTitle = document.createElement('td');
      tdTitle.style.padding = '8px';
      tdTitle.textContent = room.title;

      const tdCount = document.createElement('td');
      tdCount.style.padding = '8px';
      tdCount.style.textAlign = 'center';
      tdCount.textContent = `${room.participants} / ${room.capacity}`;

      const tdJoinable = document.createElement('td');
      tdJoinable.style.padding = '8px';
      tdJoinable.style.textAlign = 'center';
      tdJoinable.textContent = room.joinable ? '가능' : '불가';

      const tdAction = document.createElement('td');
      tdAction.style.padding = '8px';
      tdAction.style.textAlign = 'center';
      const btn = document.createElement('button');
      btn.textContent = '접속';
      btn.className = 'btn-primary';
      btn.disabled = !room.joinable;
      btn.style.opacity = room.joinable ? '1' : '0.3';
      btn.addEventListener('click', () => {
        const url = `/room?roomId=${encodeURIComponent(
          room.id
        )}&title=${encodeURIComponent(room.title)}`;
        location.href = url;
      });
      tdAction.appendChild(btn);

      tr.appendChild(tdTitle);
      tr.appendChild(tdCount);
      tr.appendChild(tdJoinable);
      tr.appendChild(tdAction);

      roomTbody.appendChild(tr);
    });
  }

  // 방 만들기
  const btnCreateRoom = document.getElementById('btnCreateRoom');
  if (btnCreateRoom) {
    btnCreateRoom.addEventListener('click', async () => {
      const title = prompt('방 제목을 입력하세요:');
      if (!title || !title.trim()) return;

      try {
        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers,
          body: JSON.stringify({ title })
        });
        const data = await res.json();
        if (!res.ok || !data.ok)
          throw new Error(data.error || 'CREATE_FAILED');
        const room = data.room;
        const url = `/room?roomId=${encodeURIComponent(
          room.id
        )}&title=${encodeURIComponent(room.title)}`;
        location.href = url;
      } catch (e) {
        console.error(e);
        alert('방 생성에 실패했습니다.');
      }
    });
  }

  loadRooms();
})();
