import { createBoard } from "./utils.js";
import { sounds } from "./sound.js";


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
      checkGameEnd("Bot got a point");
    }, botDelay);
  }

  function handleClick(e) {
    if (gameOver || !clickable) return;
  
    const el = e.currentTarget;
    const value = Number(el.dataset.value);
  
    if (value === currentTarget) {
      clickable = false;
  
      // 🔊 Correct sound
      sounds.correct.currentTime = 0;
      sounds.correct.play();
  
      // 💡 Green flash
      el.style.background = "#00aa44";
      el.style.color = "#ffffff";
      el.style.border = "2px solid #00ff66";
  
      if (botTimer) {
        clearTimeout(botTimer);
        botTimer = null;
      }
  
      playerScore++;
      updateScore();
      checkGameEnd("You got a point");
    } 
    else {
      // 🔊 Wrong sound
      sounds.wrong.currentTime = 0;
      sounds.wrong.play();
  
      // ❌ Wrong flash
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
  
    setTimeout(() => {
      resetColors();   // 🔥 FIX: Remove the green highlight from old numbers
      nextRound();
    }, 1000);
  }
  function resetColors() {
    document.querySelectorAll(".num").forEach(el => {
      el.style.background = "";
      el.style.color = "";
      el.style.border = "";
    });
  }
  
}
