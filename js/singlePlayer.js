import { createBoard } from "./utils.js";

export function startSinglePlayerGame({ board, targetNumber, winnerDisplay, playersArea }) {
  console.log("🎮 Single Player Mode Started (final)");

  let playerScore = 0;
  let botScore = 0;
  let currentTarget = null;
  let gameOver = false;
  let clickable = true;
  let numbers = [];
  let botTimer = null;

  const activeBtn = document.querySelector(".difficulty-btn.active");
const difficulty = activeBtn ? activeBtn.dataset.difficulty : "easy";

  const baseDelay =
    difficulty === "hard" ? 6000 :
    difficulty === "medium" ? 9000 :
    12000; 

  function updateScore() {
    playersArea.innerHTML = `
      <div class="playerChip">👤 You: ${playerScore}</div>
      <div class="playerChip">🤖 Bot: ${botScore}</div>
    `;
  }

  updateScore();
  nextRound();

  function nextRound() {
    if (gameOver) return;

    if (botTimer) {
      clearTimeout(botTimer);
      botTimer = null;
    }

    clickable = true;
    updateScore();
    board.innerHTML = "";

    numbers = createBoard(board, handleClick);
    currentTarget = numbers[Math.floor(Math.random() * numbers.length)];
    targetNumber.textContent = `🎯 Find: ${currentTarget}`;
    targetNumber.classList.remove("hidden");

    const jitter = Math.floor((Math.random() - 0.5) * 2000);
    const botDelay = Math.max(2000, baseDelay + jitter);

    botTimer = setTimeout(() => {
      if (gameOver || !clickable) return;

      clickable = false;
      botScore++;
      updateScore();
      checkGameEnd("🤖 Bot found it first!");
    }, botDelay);
  }

  function handleClick(e) {
    if (gameOver || !clickable) return;

    const el = e.currentTarget;
    const value = Number(el.dataset.value);
    if (value === currentTarget) {
      clickable = false;

    el.style.background = "#00aa44";
    el.style.color = "#ffffff";
    el.style.border = "2px solid #00ff66";
      if (botTimer) {
        clearTimeout(botTimer);
        botTimer = null;
      }

      playerScore++;
      updateScore();
      checkGameEnd("🎉 You found it!");
    } else {
      el.classList.add("wrong");
      setTimeout(() => el.classList.remove("wrong"), 500);
    }
  }

  function checkGameEnd(message) {
    if (playerScore >= 10 || botScore >= 10) {
      gameOver = true;
      clickable = false;
      if (botTimer) clearTimeout(botTimer);

      board.innerHTML = "";
      targetNumber.classList.add("hidden");
      winnerDisplay.classList.remove("hidden");
      winnerDisplay.textContent =
        playerScore >= 10 ? "🏆 You Win!" : "🤖 Bot Wins!";
      updateScore();
      return;
    }

    targetNumber.textContent = message;
    setTimeout(nextRound, 1000);
  }
}
