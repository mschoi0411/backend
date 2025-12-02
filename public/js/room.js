// public/js/room.js

(function () {
  const token = localStorage.getItem('access_token');
  if (!token) {
    location.replace('/login');
    return;
  }

  const params = new URLSearchParams(location.search);
  const roomId = params.get('roomId');
  const roomTitleParam = params.get('title');

  if (!roomId) {
    alert('roomId가 없습니다.');
    location.replace('/home');
    return;
  }

  const roomTitleEl = document.getElementById('roomTitle');
  const roomInfoEl = document.getElementById('roomInfo');
  const videoGrid = document.getElementById('videoGrid');
  const chatLog = document.getElementById('chatLog');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');

  const btnToggleCam = document.getElementById('btnToggleCam');
  const btnToggleMic = document.getElementById('btnToggleMic');

  if (roomTitleEl && roomTitleParam) {
    roomTitleEl.textContent = roomTitleParam;
  }

  let me = null;
  let localStream = null;
  let cameraOn = true;
  let micOn = true;

  const peers = {};

  async function fetchMe() {
    const res = await fetch('/api/me', {
      headers: { Authorization: 'Bearer ' + token }
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error('ME_FAILED');
    me = data;
    if (roomInfoEl) {
      roomInfoEl.textContent = `내 ID: ${me.id}${me.name ? ` / 이름: ${me.name}` : ''}`;
    }
  }

  /* ============================================================
      채팅 메시지
     ============================================================ */
  function appendChatMessage({ name, userId, text, timestamp }) {
    const div = document.createElement('div');
    div.style.marginBottom = '6px';

    const timeStr = timestamp
      ? new Date(timestamp).toLocaleTimeString('ko-KR', { hour12: false })
      : '';

    div.innerHTML = `<span class="muted">[${timeStr}] ID:${userId} (${name})</span>: ${text}`;
    chatLog.appendChild(div);
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  /* ============================================================
      장치 버튼 상태 표시 (색상 업데이트)
     ============================================================ */
  function updateDeviceButtons() {
    const hasVideo = localStream && localStream.getVideoTracks().length > 0;
    const hasAudio = localStream && localStream.getAudioTracks().length > 0;

    // ---- 카메라 버튼 ----
    if (btnToggleCam) {
      if (!hasVideo) {
        btnToggleCam.textContent = '카메라 없음';
        btnToggleCam.classList.remove('device-on', 'device-off');
        btnToggleCam.classList.add('device-disabled');
        btnToggleCam.disabled = true;
      } else {
        btnToggleCam.disabled = false;
        btnToggleCam.classList.remove('device-disabled');

        if (cameraOn) {
          btnToggleCam.textContent = '카메라 끄기';
          btnToggleCam.classList.add('device-on');
          btnToggleCam.classList.remove('device-off');
        } else {
          btnToggleCam.textContent = '카메라 켜기';
          btnToggleCam.classList.add('device-off');
          btnToggleCam.classList.remove('device-on');
        }
      }
    }

    // ---- 마이크 버튼 ----
    if (btnToggleMic) {
      if (!hasAudio) {
        btnToggleMic.textContent = '마이크 없음';
        btnToggleMic.classList.remove('device-on', 'device-off');
        btnToggleMic.classList.add('device-disabled');
        btnToggleMic.disabled = true;
      } else {
        btnToggleMic.disabled = false;
        btnToggleMic.classList.remove('device-disabled');

        if (micOn) {
          btnToggleMic.textContent = '마이크 끄기';
          btnToggleMic.classList.add('device-on');
          btnToggleMic.classList.remove('device-off');
        } else {
          btnToggleMic.textContent = '마이크 켜기';
          btnToggleMic.classList.add('device-off');
          btnToggleMic.classList.remove('device-on');
        }
      }
    }
  }

  /* ============================================================
      토글 기능
     ============================================================ */
  function toggleCamera() {
    const hasVideo = localStream && localStream.getVideoTracks().length > 0;
    if (!hasVideo) return alert('사용 가능한 카메라가 없습니다.');

    cameraOn = !cameraOn;
    localStream.getVideoTracks().forEach((t) => (t.enabled = cameraOn));
    updateDeviceButtons();
  }

  function toggleMic() {
    const hasAudio = localStream && localStream.getAudioTracks().length > 0;
    if (!hasAudio) return alert('사용 가능한 마이크가 없습니다.');

    micOn = !micOn;
    localStream.getAudioTracks().forEach((t) => (t.enabled = micOn));
    updateDeviceButtons();
  }

  /* ============================================================
      로컬 장치 초기화 (카메라/마이크 없어도 입장 가능)
     ============================================================ */
  async function initLocalMedia() {
    let stream = null;

    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        } catch {
          stream = null;
        }
      }
    }

    localStream = stream;

    // 내 영상 출력
    const myLabel = `ID: ${me.id}${me.name ? ` (${me.name})` : ''}`;
    createVideoTile('local', myLabel, localStream, true);

    // 버튼 상태 업데이트
    updateDeviceButtons();
  }

  /* ============================================================
      영상 타일 생성
     ============================================================ */
  function createVideoTile(id, label, stream, isLocal) {
    const tile = document.createElement('div');
    tile.style.background = '#080c1e';
    tile.style.border = '1px solid var(--line)';
    tile.style.borderRadius = '8px';
    tile.style.padding = '6px';
    tile.style.display = 'flex';
    tile.style.flexDirection = 'column';
    tile.style.alignItems = 'center';

    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    video.muted = !!isLocal;
    video.style.width = '100%';
    video.style.maxHeight = '260px';

    if (stream) video.srcObject = stream;
    else video.style.background = '#1e293b';

    const labelDiv = document.createElement('div');
    labelDiv.textContent = label;
    labelDiv.className = 'muted';
    labelDiv.style.marginTop = '4px';
    labelDiv.style.fontSize = '12px';

    tile.appendChild(video);
    tile.appendChild(labelDiv);

    videoGrid.appendChild(tile);
    return { tile, video };
  }

  /* ============================================================
      WebRTC PeerConnection
     ============================================================ */
  function createPeerConnection(remoteSocketId, remoteName, remoteUserId, isInitiator, socket) {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    if (localStream) {
      localStream.getTracks().forEach((t) => pc.addTrack(t, localStream));
    }

    peers[remoteSocketId] = { pc, name: remoteName, userId: remoteUserId };

    pc.ontrack = (event) => {
      const [stream] = event.streams;
      const label = `ID: ${remoteUserId}${remoteName ? ` (${remoteName})` : ''}`;
      createVideoTile(remoteSocketId, label, stream, false);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('webrtc_ice_candidate', { to: remoteSocketId, candidate: event.candidate });
      }
    };

    if (isInitiator) {
      (async () => {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('webrtc_offer', { to: remoteSocketId, sdp: offer });
      })();
    }

    return pc;
  }

  /* ============================================================
      메인 start()
     ============================================================ */
  async function start() {
    try {
      await fetchMe();
    } catch {
      alert('로그인 정보 오류');
      location.replace('/login');
      return;
    }

    await initLocalMedia();

    const socket = io();

    btnToggleCam.addEventListener('click', toggleCamera);
    btnToggleMic.addEventListener('click', toggleMic);

    // 채팅 전송
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      socket.emit('chat_message', { roomId, text });
      chatInput.value = '';
    });

    socket.on('connect', () => {
      socket.emit('join_room', { roomId, token });
    });

    socket.on('room_full', () => {
      alert('방 정원이 가득 찼습니다.');
      location.replace('/home');
    });

    socket.on('joined_room', ({ participants }) => {
      participants.forEach((p) =>
        createPeerConnection(p.socketId, p.name, p.userId, true, socket)
      );
    });

    socket.on('user_joined', ({ socketId, userId, name }) => {
      createPeerConnection(socketId, name, userId, false, socket);
    });

    socket.on('webrtc_offer', async ({ from, sdp }) => {
      const pc =
        peers[from] ||
        createPeerConnection(from, '참가자', '', false, socket);

      await pc.pc.setRemoteDescription(new RTCSessionDescription(sdp));
      const answer = await pc.pc.createAnswer();
      await pc.pc.setLocalDescription(answer);
      socket.emit('webrtc_answer', { to: from, sdp: answer });
    });

    socket.on('webrtc_answer', async ({ from, sdp }) => {
      const pc = peers[from];
      if (!pc) return;
      await pc.pc.setRemoteDescription(new RTCSessionDescription(sdp));
    });

    socket.on('webrtc_ice_candidate', async ({ from, candidate }) => {
      const pc = peers[from];
      if (!pc || !candidate) return;
      await pc.pc.addIceCandidate(new RTCIceCandidate(candidate));
    });

    socket.on('chat_message', (msg) => appendChatMessage(msg));
  }

  start();
})();
