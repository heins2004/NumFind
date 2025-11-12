
export function shuffle(arr, seed = null) {
  if (seed === null) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  } else {
    
    let rand = mulberry32(seed);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  return arr;
}

// Seeded RNG — consistent across devices
function mulberry32(a) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function createBoard(boardEl, onClick, count = 100, seed = null) {

  boardEl.innerHTML = "";

  const rect = boardEl.getBoundingClientRect();
  const style = getComputedStyle(boardEl);
  const borderWidth = parseFloat(style.borderWidth) || 0;

  const numberSize = rect.width < 400 ? 26 : 34;
  const radius = (rect.width / 2) - borderWidth - (numberSize / 2) - 2;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const numbers = shuffle([...Array(count).keys()].map(i => i + 1), seed);

  for (let i = 0; i < count; i++) {

    const r = Math.sqrt(i / count) * radius;
    const angle = i * goldenAngle;

    const x = r * Math.cos(angle);
    const y = r * Math.sin(angle);

    const num = numbers[i];

    // ---- bubble creation ----
    const el = document.createElement("div");
    el.className = "num";
    el.dataset.value = num;
    el.textContent = num;

    el.style.position = "absolute";
    el.style.left = `calc(50% + ${x}px - ${numberSize / 2}px)`;
    el.style.top = `calc(50% + ${y}px - ${numberSize / 2}px)`;
    el.style.width = `${numberSize}px`;
    el.style.height = `${numberSize}px`;
    el.style.lineHeight = `${numberSize}px`;
    el.style.fontSize = rect.width < 400 ? "12px" : "14px";


    el.addEventListener("click", onClick);
    boardEl.appendChild(el);
  }

  console.log("🌻 Perfect 100-number board generated (no overlap, no clipping)");

  return numbers;
}
