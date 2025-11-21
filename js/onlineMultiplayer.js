import { createBoard } from "./utils.js";
import { sounds } from "./sound.js";
import { db, ref, set, update, get, onValue, child, serverTimestamp } from "./firebase.js";

export function startOnlineMultiplayerGame() {
  console.log("✅ Online Multiplayer initialized");

  const createBtn = document.getElementById("createRoomBtn");
  const joinBtn = document.getElementById("joinRoomBtn");
  const overlay = document.getElementById("overlay");
  const createForm = document.getElementById("createForm");
  const joinForm = document.getElementById("joinForm");
  const roomInfo = document.getElementById("roomInfo");
  const closeOverlay = document.getElementById("closeOverlay");

  const hostNameInput = document.getElementById("hostNameInput");
  const playerNameInput = document.getElementById("playerNameInput");
  const roomIdInput = document.getElementById("roomIdInput");

  const confirmCreateBtn = document.getElementById("confirmCreateBtn");
  const confirmJoinBtn = document.getElementById("confirmJoinBtn");
  const enterRoomBtn = document.getElementById("enterRoomBtn");
  const copyRoomId = document.getElementById("copyRoomId");
  const roomIdDisplay = document.getElementById("roomIdDisplay");

  const readyOverlay = document.getElementById("readyOverlay");
  const readyBtn = document.getElementById("readyBtn");
  const readyList = document.getElementById("readyList");
  const readyRoomIdBottom = document.getElementById("readyRoomIdBottom");

  // Game area
  const gameArea = document.getElementById("gameArea");
  const board = document.getElementById("board");
  const targetNumber = document.getElementById("targetNumber");
  const winnerDisplay = document.getElementById("winnerDisplay");
  const playersArea = document.getElementById("playersArea");
  const backToMenuBtn = document.getElementById("backToMenuBtn");

  let playerId = "p_" + Math.random().toString(36).substring(2, 8);
  let playerName = "";
  let roomId = "";
  let roomRef = null;
  let isHost = false;
  let roomListener = null;
  let numbers = [];
  let clickable = true;
  let usedTargets = new Set();
  let targetTimer = null;
  let lastFlashHandledAt = 0; 
  let finished = false; 
  let heartbeatTimer = null;

  const WIN_SCORE = 10;
  const MAX_PLAYERS = 7;

  const SCORE_FLASH_MS = 1500;
  const TARGET_TIMEOUT_MS = 50000;
  const OFFLINE_GRACE_MS = 15000; 
  const START_GRACE_MS = 3000;   
  const HEARTBEAT_MS = 7000;    

  function showOverlay(section) {
    overlay.classList.remove("hidden");
    createForm.classList.add("hidden");
    joinForm.classList.add("hidden");
    roomInfo.classList.add("hidden");
    if (section === "create") createForm.classList.remove("hidden");
    if (section === "join") joinForm.classList.remove("hidden");
    if (section === "info") roomInfo.classList.remove("hidden");
  }
  function hideOverlay() { overlay.classList.add("hidden"); }
  function clearTargetTimer() { if (targetTimer) { clearTimeout(targetTimer); targetTimer = null; } }
  function clearHeartbeat() { if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; } }

  createBtn.onclick = () => showOverlay("create");
  joinBtn.onclick = () => showOverlay("join");
  closeOverlay.onclick = hideOverlay;

  // ---------- CREATE ROOM ----------
  confirmCreateBtn.onclick = async () => {
    playerName = hostNameInput.value.trim() || "Host";
    roomId = "ROOM_" + Math.random().toString(36).substring(2, 6).toUpperCase();
    isHost = true;

    roomRef = ref(db, `rooms/${roomId}`);
    await set(roomRef, {
      createdAt: serverTimestamp(),
      started: false,
      startedAt: null,
      target: null,
      winner: null,    
      scoreFlash: null,    
      hostId: playerId,
      players: {
        [playerId]: { name: playerName, score: 0, ready: false, isHost: true, online: true, left: false, lastSeen: serverTimestamp() }
      }
    });

    await setupPresence();

    roomIdDisplay.textContent = roomId;
    showOverlay("info");
  };

  copyRoomId.onclick = () => {
    navigator.clipboard.writeText(roomId);
    copyRoomId.textContent = "✅";
    setTimeout(() => (copyRoomId.textContent = "📋"), 1000);
  };

  enterRoomBtn.onclick = () => {
    hideOverlay();
    showReadyOverlay();
    attachRoomListener();
  };


  confirmJoinBtn.onclick = async () => {
    playerName = playerNameInput.value.trim() || "Player";
    roomId = roomIdInput.value.trim().toUpperCase();
    if (!roomId) return alert("Room ID required!");

    roomRef = ref(db, `rooms/${roomId}`);
    const snap = await get(roomRef);
    if (!snap.exists()) return alert("❌ Room not found!");

    const data = snap.val();
    if (Object.keys(data.players || {}).length >= MAX_PLAYERS) return alert("❌ Room is full (max 7 players).");
    if (data.started) return alert("❌ Game already started.");

    await update(roomRef, {
      [`players/${playerId}`]: {
        name: playerName, score: 0, ready: false, isHost: false, online: true, left: false, lastSeen: serverTimestamp()
      }
    });

    await setupPresence();

    hideOverlay();
    showReadyOverlay();
    attachRoomListener();
  };

  async function setupPresence() {
    try {
      const { onDisconnect } = await import("https://www.gstatic.com/firebasejs/11.0.1/firebase-database.js");
      const pRef = child(roomRef, `players/${playerId}`);

      await update(pRef, { online: true, left: false, lastSeen: serverTimestamp() });

      onDisconnect(pRef).update({ online: false, lastSeen: serverTimestamp() });

      clearHeartbeat();
      heartbeatTimer = setInterval(async () => {
        try { await update(pRef, { online: true, lastSeen: serverTimestamp() }); } catch {}
      }, HEARTBEAT_MS);

      document.addEventListener("visibilitychange", async () => {
        try { await update(pRef, { online: !document.hidden, lastSeen: serverTimestamp() }); } catch {}
      });
      window.addEventListener("beforeunload", async () => {
        try { await update(pRef, { online: false, lastSeen: serverTimestamp() }); } catch {}
      });
    } catch (e) {
      console.warn("Presence setup failed (fallback to simple online flag):", e);
      const pRef = child(roomRef, `players/${playerId}`);
      await update(pRef, { online: true, left: false, lastSeen: serverTimestamp() });
    }
  }

  function showReadyOverlay() {
    readyOverlay.classList.remove("hidden");
    document.body.classList.add("blurred");
    readyRoomIdBottom.textContent = roomId;
  }
  function hideReadyOverlay() {
    readyOverlay.classList.add("hidden");
    document.body.classList.remove("blurred");
  }
  readyBtn.onclick = async () => {
    if (!roomRef) return;
    await update(child(roomRef, `players/${playerId}`), { ready: true });
    readyBtn.disabled = true;
  };

  function attachRoomListener() {
    if (roomListener) roomListener();
    roomListener = onValue(roomRef, async (snapshot) => {
      const data = snapshot.val();
      if (!data) return;

      const players = data.players || {};
      renderScoreboard(players);
      renderReadyList(players);

      if (isHost && !data.started) {
        const arr = Object.values(players);
        const allReady = arr.length >= 2 && arr.every(p => p.ready);
        if (allReady) {
          await update(roomRef, { started: true, startedAt: serverTimestamp() });
          await startGame();
        }
      }

      if (data.started && !data.winner) {
        hideReadyOverlay();
        document.getElementById("modeOptions").classList.add("hidden");
        gameArea.classList.remove("hidden");

        if (board.children.length === 0) {
            setTimeout(() => {

                const snap2 = snapshot.val();
                if (!snap2.winner) {
                    numbers = createBoard(board, handleLocalClick, 100);
                }
            }, 150);
        }

        if (data.target !== null && data.target !== undefined && !data.scoreFlash) {
          targetNumber.textContent = `🎯 Find: ${data.target}`;
        } else if (!data.scoreFlash) {
          targetNumber.textContent = "🎯 Waiting for target...";
        }

        clickable = true;
      }


      if (data.scoreFlash && data.scoreFlash.at) {
        handleScoreFlash(data.scoreFlash);
      }

      if (data.started && !finished) {
        handlePlayerLeave(players, data.startedAt);
      }

if (data.winner) {
  try {
    board.innerHTML = "";
    targetNumber.textContent = "--";
  } catch {}

  if (!finished) {
    endGame(` ${data.winner} Wins!`);
  }
}

    });
  }

  function handleLocalClick(e) {
    const val = Number(e.currentTarget.dataset.value);
    handleClick(val, e.currentTarget);
  }

  async function handleClick(val, el) {
    const snap = await get(roomRef);
    const data = snap.val();
    if (!data || !data.started || !clickable || finished) return;
    if (data.scoreFlash) return; 
    clickable = false;
  
    // ==========================
    // ✔️ WRONG CLICK SOUND
    // ==========================
    if (val !== data.target) {
      try { sounds.wrong.currentTime = 0; sounds.wrong.play(); } catch {}
      el.classList.add("wrong");
      setTimeout(() => {
        el.classList.remove("wrong");
        clickable = true;
      }, 300);
      return;
    }
  
    // ==========================
    // ✔️ CORRECT CLICK SOUND
    // ==========================
    try { sounds.correct.currentTime = 0; sounds.correct.play(); } catch {}
  
    // Temporary green highlight
    el.style.background = "#00aa44";
    el.style.color = "#ffffff";
    el.style.border = "2px solid #00ff66";
  
    setTimeout(() => {
      el.style.background = "";
      el.style.color = "";
      el.style.border = "";
    }, 900);
  
    // Score logic
    const pPath = child(roomRef, `players/${playerId}`);
    const pSnap = await get(pPath);
    const newScore = (pSnap.val()?.score || 0) + 1;
  
    // WINNER CHECK
    if (newScore >= WIN_SCORE) {
      finished = true;
      await update(roomRef, {
        [`players/${playerId}/score`]: newScore,
        winner: playerName,
        started: false,
        scoreFlash: {
          name: playerName,
          target: data.target,
          at: serverTimestamp()
        }
      });
      return;
    }
  
    // Normal correct score
    await update(roomRef, {
      [`players/${playerId}/score`]: newScore,
      scoreFlash: {
        name: playerName,
        target: data.target,
        at: serverTimestamp()
      }
    });
  }
  

  function handleScoreFlash(flash) {

    if (flash.at === lastFlashHandledAt) return;

    const serverAt = typeof flash.at === "number" ? flash.at : Date.now();
    const now = Date.now();
    const elapsed = Math.max(0, now - serverAt);
    const remain = Math.max(250, SCORE_FLASH_MS - elapsed);

    lastFlashHandledAt = flash.at;

    const old = targetNumber.textContent;
    targetNumber.textContent = ` ${flash.name} scored!`;
    clickable = false;

    setTimeout(async () => {
      if (finished) return;

      const snap = await get(roomRef);
      const data = snap.val();
      if (!data) return;

      if (isHost) {
        await pickTarget(); 
        await update(roomRef, { scoreFlash: null });
      } else {
        if (data.scoreFlash) await update(roomRef, { scoreFlash: null });
      }

      const snap2 = await get(roomRef);
      const data2 = snap2.val();
      if (data2?.target !== null && data2?.target !== undefined) {
        targetNumber.textContent = `🎯 Find: ${data2.target}`;
      } else {
        targetNumber.textContent = "🎯 Waiting for target...";
      }

      clickable = true;
    }, remain);
  }

  async function startGame() {
    if (!isHost) return;
    await pickTarget();
    restartTargetTimer();
  }

  async function pickTarget() {
    if (!isHost || finished) return;
    if (usedTargets.size >= 100) usedTargets.clear();
    let target;
    do {
      target = Math.floor(Math.random() * 100) + 1;
    } while (usedTargets.has(target));
    usedTargets.add(target);

    await update(roomRef, { target });

    targetNumber.textContent = `🎯 Find: ${target}`;

    restartTargetTimer();
  }

  function restartTargetTimer() {
    clearTargetTimer();
    targetTimer = setTimeout(() => {
  
      if (isHost && !finished) pickTarget();
    }, TARGET_TIMEOUT_MS);
  }

  async function handlePlayerLeave(players, startedAt) {
    const now = Date.now();

    if (startedAt) {
      const startedMs = typeof startedAt === "number" ? startedAt : 0;
      if (now - startedMs < START_GRACE_MS) return;
    }

    const effectiveOnline = Object.values(players || {}).filter(p => {
      if (!p) return false;
      const last = (typeof p.lastSeen === "number") ? p.lastSeen : 0;
      const withinGrace = last ? (now - last) <= OFFLINE_GRACE_MS : true;
      const notHardLeft = !p.left; 
      return notHardLeft && (p.online || withinGrace);
    });

    if (effectiveOnline.length === 1) {
      const last = effectiveOnline[0];

      board.innerHTML = "";
      targetNumber.textContent = "--";
    
      winnerDisplay.textContent = `🏆 ${last.name} Wins! `;
      winnerDisplay.classList.remove("hidden");
      backToMenuBtn.classList.remove("hidden");

      await update(roomRef, { winner: last.name });
    
      return;
    }
     else if (effectiveOnline.length === 0) {

      endGame("🏁 All players left the game.");
    }
  }


  async function endGame(msg) {
    if (finished) return;
    finished = true;

    clearTargetTimer();
    clearHeartbeat();

    board.innerHTML = "";
    targetNumber.textContent = "--";

    winnerDisplay.textContent = msg;
    winnerDisplay.classList.remove("hidden");
    backToMenuBtn.classList.remove("hidden");

    setTimeout(() => {
      location.reload();
    }, 10000);
  }

  function renderScoreboard(players) {
    const now = Date.now();
    playersArea.innerHTML = "";

    Object.values(players || {})
      .sort((a, b) => (b.score || 0) - (a.score || 0))
      .forEach(p => {
        const div = document.createElement("div");
        div.className = "playerChip";
  
        let tag = "";
        const last = (typeof p.lastSeen === "number") ? p.lastSeen : 0;
        const withinGrace = last ? (now - last) <= OFFLINE_GRACE_MS : true;

        if (p.left) {
          tag = " (left game)";
        } else if (!p.online && !withinGrace) {
          tag = " (left game)";
        } else if (!p.online && withinGrace) {
          tag = " (reconnecting...)";
        }

        div.textContent = `${p.name}${tag}: ${p.score || 0}${p.isHost ? "" : ""}`;
        playersArea.appendChild(div);
      });
  }

  function renderReadyList(players) {
    readyList.innerHTML = "";
    Object.values(players || {}).forEach(p => {
      const el = document.createElement("div");
      el.className = "readyItem";
      el.textContent = `${p.name} ${p.ready ? "✅" : "⏳"}`;
      readyList.appendChild(el);
    });
  }
}
