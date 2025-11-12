// main.js 
console.log("✅ main.js loaded successfully");

import { startSinglePlayerGame } from "./singlePlayer.js";
import { startLocalMultiplayerGame } from "./localMultiplayer.js";
import { startOnlineMultiplayerGame } from "./onlineMultiplayer.js";

window.addEventListener("DOMContentLoaded", () => {
  console.log("📦 DOM ready");

  const modeSelection = document.getElementById("modeSelection");
  const modeOptions = document.getElementById("modeOptions");
  const gameArea = document.getElementById("gameArea");
  const backToMenuBtn = document.getElementById("backToMenuBtn");

  const singlePlayerBtn = document.getElementById("singlePlayerBtn");
  const localMultiplayerBtn = document.getElementById("localMultiplayerBtn");
  const onlineMultiplayerBtn = document.getElementById("onlineMultiplayerBtn");

  const singlePlayerOptions = document.getElementById("singlePlayerOptions");
  const localMultiplayerOptions = document.getElementById("localMultiplayerOptions");
  const onlineMultiplayerOptions = document.getElementById("onlineMultiplayerOptions");

  const startSinglePlayer = document.getElementById("startSinglePlayer");

  const difficultyButtons = document.querySelectorAll(".difficulty-btn");
  let selectedDifficulty = "easy";

  difficultyButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      difficultyButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedDifficulty = btn.dataset.difficulty;
      console.log("🎚 Difficulty set to:", selectedDifficulty);
    });
  });

  function hideAllModes() {
    [singlePlayerOptions, localMultiplayerOptions, onlineMultiplayerOptions].forEach((el) => {
      if (el) el.classList.add("hidden");
    });
  }

  // Single Player button
  if (singlePlayerBtn) {
    singlePlayerBtn.addEventListener("click", () => {
      modeSelection?.classList.add("hidden");
      modeOptions?.classList.remove("hidden");
      hideAllModes();
      singlePlayerOptions?.classList.remove("hidden");
    });
  } else console.warn("singlePlayerBtn not found");

  // Local Multiplayer button
  if (localMultiplayerBtn) {
    localMultiplayerBtn.addEventListener("click", () => {
      modeSelection?.classList.add("hidden");
      modeOptions?.classList.remove("hidden");
      hideAllModes();
      localMultiplayerOptions?.classList.remove("hidden");

      const playerCountInput = document.getElementById("playerCount");
      const playerNamesContainer = document.getElementById("playerNamesContainer");
      const confirmBtn = document.getElementById("confirmPlayers");

      if (!playerCountInput || !playerNamesContainer || !confirmBtn) {
        console.warn("Local multiplayer setup elements missing");
        return;
      }

      function renderNameInputs() {
        const count = Math.min(parseInt(playerCountInput.value) || 2, 7);
        playerNamesContainer.innerHTML = "";
        for (let i = 1; i <= count; i++) {
          playerNamesContainer.innerHTML += `<input type="text" id="playerName${i}" placeholder="Player ${i}">`;
        }
      }

      playerCountInput.addEventListener("input", renderNameInputs);
      renderNameInputs();

      confirmBtn.onclick = () => {
        const count = Math.min(parseInt(playerCountInput.value) || 2, 7);
        const names = [];
        for (let i = 1; i <= count; i++) {
          const input = document.getElementById(`playerName${i}`);
          const name = input?.value.trim() || `Player ${i}`;
          names.push(name);
        }

        modeOptions?.classList.add("hidden");
        gameArea?.classList.remove("hidden");
        startLocalMultiplayerGame(names);
      };
    });
  } else console.warn("localMultiplayerBtn not found");

  // Online Multiplayer 
  if (onlineMultiplayerBtn) {
    onlineMultiplayerBtn.addEventListener("click", () => {
      modeSelection?.classList.add("hidden");
      modeOptions?.classList.remove("hidden");
      hideAllModes();
      onlineMultiplayerOptions?.classList.remove("hidden");

      setTimeout(() => {
        console.log("🕹 Initializing Online Multiplayer (will attach create/join handlers)");
        startOnlineMultiplayerGame();
      }, 200);
    });
  } else console.warn("onlineMultiplayerBtn not found");

  // Start single player
  if (startSinglePlayer) {
    startSinglePlayer.addEventListener("click", () => {
      modeOptions?.classList.add("hidden");
      gameArea?.classList.remove("hidden");

      const board = document.getElementById("board");
      const targetNumber = document.getElementById("targetNumber");
      const winnerDisplay = document.getElementById("winnerDisplay");
      const playersArea = document.getElementById("playersArea");

      // Draw circular board numbers
      const numbers = Array.from({ length: 15 }, (_, i) => i + 1);
      if (board) {
        board.innerHTML = "";
        const radius = board.clientWidth / 2 - 25;
        numbers.forEach((num, i) => {
          const angle = (i / numbers.length) * 2 * Math.PI;
          const x = radius * Math.cos(angle);
          const y = radius * Math.sin(angle);
          const div = document.createElement("div");
          div.className = "num";
          div.dataset.value = num;
          div.style.left = `${50 + (x / radius) * 40}%`;
          div.style.top = `${50 + (y / radius) * 40}%`;
          div.textContent = num;
          board.appendChild(div);
        });
      }

      startSinglePlayerGame({ board, numbers, targetNumber, winnerDisplay, playersArea });
    });
  } else console.warn("startSinglePlayer button missing");

  if (backToMenuBtn) {
    backToMenuBtn.addEventListener("click", () => {
      console.log("🔄 Back to menu pressed");
      gameArea?.classList.add("hidden");
      modeOptions?.classList.add("hidden");
      modeSelection?.classList.remove("hidden");
      setTimeout(() => location.reload(), 300);
    });
  } else console.warn("backToMenuBtn not found");
});
