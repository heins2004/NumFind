
import { createBoard } from "./utils.js";

export function startLocalMultiplayerGame(playerNames = []) {
  const board = document.getElementById("board");
  const targetNumber = document.getElementById("targetNumber");
  const winnerDisplay = document.getElementById("winnerDisplay");
  const playersArea = document.getElementById("playersArea");

  const players = playerNames.map(name => ({ name, score: 0 }));

  const pointOverlay = document.getElementById("pointSelectionOverlay");
  const pointPlayerList = document.getElementById("pointPlayerList");
  const cancelPointSelection = document.getElementById("cancelPointSelection");

  const numbers = createBoard(board, onClick);

  let target = null;
  let clickable = true;

  renderScores();
  nextRound();

  function renderScores() {
    playersArea.innerHTML = "";
    players.forEach(p => {
      const el = document.createElement("div");
      el.className = "playerChip";
      el.textContent = `${p.name}: ${p.score}`;
      playersArea.appendChild(el);
    });
  }

  function pickTarget() {
    target = numbers[Math.floor(Math.random() * numbers.length)];
    targetNumber.textContent = `🎯 Find: ${target}`;
  }

  function nextRound() {
    clickable = true;
    pickTarget();
  }

  function onClick(e) {
    if (!clickable) return;
    clickable = false;
  
    const targetEl = e.currentTarget;
    const val = Number(targetEl.dataset.value);
  
    if (val === target) {

      showPointSelection();
    } else {
      targetEl.classList.add("wrong");
      setTimeout(() => {
    
        if (targetEl && targetEl.classList) {
          targetEl.classList.remove("wrong");
        }
        clickable = true;
      }, 500);
    }
  }
  

  function showPointSelection() {
    pointOverlay.classList.remove("hidden");
    pointPlayerList.innerHTML = "";

    players.forEach((p, i) => {
      const btn = document.createElement("button");
      btn.textContent = p.name;
      btn.onclick = () => {
        awardPoint(i);
      };
      pointPlayerList.appendChild(btn);
    });

    cancelPointSelection.onclick = () => {
      pointOverlay.classList.add("hidden");
      clickable = true;
    };
  }

  function awardPoint(index) {
    players[index].score++;
    pointOverlay.classList.add("hidden");
    renderScores();

    if (players[index].score >= 10) {
      winnerDisplay.textContent = `${players[index].name} Wins! 🎉`;
      winnerDisplay.classList.remove("hidden");
      board.innerHTML = "";
      return;
    }

    setTimeout(nextRound, 800);
  }
}
