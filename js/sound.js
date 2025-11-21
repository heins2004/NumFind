// sound.js — simple sound manager

export const sounds = {
    correct: new Audio("./assets/sounds/correct.mp3"),
    wrong: new Audio("./assets/sounds/wrong.mp3")
  };
  
  // prevents delay on first play
  for (let s of Object.values(sounds)) {
    s.preload = "auto";
    s.volume = 0.6; // adjust volume
  }
  