import { LEVELS } from "./levels.js";
import { RhythmAudio } from "./audio.js";
import { PulseGame } from "./engine.js";

const canvas = document.getElementById("game-canvas");
const hudLevel = document.getElementById("hud-level");
const hudTimer = document.getElementById("hud-timer");
const hudScore = document.getElementById("hud-score");
const hudCombo = document.getElementById("hud-combo");
const hudLevelName = document.getElementById("hud-level-name");
const hudLevelHint = document.getElementById("hud-level-hint");
const hudBpm = document.getElementById("hud-bpm");
const beatDots = Array.from(document.querySelectorAll(".beat-dot"));
const beatBarFill = document.getElementById("beat-bar-fill");

const btnLevels = document.getElementById("btn-levels");
const btnMute = document.getElementById("btn-mute");
const btnRestart = document.getElementById("btn-restart");

const overlay = document.getElementById("overlay");
const overlayTag = document.getElementById("overlay-tag");
const overlayTitle = document.getElementById("overlay-title");
const overlayDesc = document.getElementById("overlay-desc");
const overlayMetrics = document.getElementById("overlay-metrics");
const overlayPrimaryBtn = document.getElementById("overlay-primary-btn");
const overlaySecondaryBtn = document.getElementById("overlay-secondary-btn");

const levelModal = document.getElementById("level-modal");
const levelGrid = document.getElementById("level-grid");
const btnCloseLevels = document.getElementById("btn-close-levels");

const audio = new RhythmAudio();
let primaryAction = null;
let secondaryAction = null;

const game = new PulseGame(canvas, audio, {
  onHudUpdate: (data) => {
    hudLevel.textContent = `${data.levelNum} / ${data.totalLevels}`;
    hudLevelName.textContent = `Level ${data.levelNum}: ${data.levelName}`;
    hudLevelHint.textContent = data.subtitle;
    hudBpm.textContent = `${data.bpm} BPM`;
    hudScore.textContent = data.score.toLocaleString();
    hudCombo.textContent = `x${data.combo}`;

    if (data.timeLeft === null) {
      hudTimer.textContent = "∞";
      hudTimer.classList.remove("danger");
    } else {
      hudTimer.textContent = `${data.timeLeft.toFixed(1)}s`;
      hudTimer.classList.toggle("danger", data.timeLeft <= 7);
    }
  },
  onBeatUpdate: ({ currentBeat, beatPhase }) => {
    beatDots.forEach((dot) => {
      const b = Number(dot.dataset.beat);
      dot.classList.toggle("active", b === currentBeat);
      dot.classList.toggle("beat-1", b === 1);
    });
    const totalProgress = ((currentBeat - 1 + beatPhase) / 4) * 100;
    beatBarFill.style.width = `${totalProgress}%`;
  },
  onWin: (res) => {
    showOverlay({
      tag: res.isFinalLevel ? "ALL 10 LEVELS COMPLETE!" : "LEVEL CLEAR",
      tagClass: "win",
      title: res.isFinalLevel ? "Pulse Master!" : `Level ${res.level.id} Cleared!`,
      desc: res.isFinalLevel
        ? "You conquered all 10 rhythm courses and mastered Pulse Platform!"
        : `Great rhythm! Ready for Level ${res.level.id + 1}: ${LEVELS[res.level.id].name}?`,
      metrics: [
        { label: "Level Score", value: res.levelScore.toLocaleString() },
        { label: "Total Score", value: res.totalScore.toLocaleString() },
        { label: "Orbs", value: `${res.orbsCollected} / ${res.orbsTotal}` }
      ],
      primaryText: res.isFinalLevel ? "Play Again (Lv 1)" : "Next Level →",
      onPrimary: () => {
        hideOverlay();
        const nextIdx = res.isFinalLevel ? 0 : game.levelIndex + 1;
        if (res.isFinalLevel) game.score = 0;
        game.loadLevel(nextIdx, true);
      },
      secondaryText: "Replay Level",
      onSecondary: () => {
        hideOverlay();
        game.loadLevel(game.levelIndex, true);
      }
    });
  },
  onLose: (res) => {
    showOverlay({
      tag: res.reason,
      tagClass: "lose",
      title: `Level ${res.level.id} Failed`,
      desc: res.message,
      metrics: [
        { label: "BPM", value: `${res.level.bpm}` },
        { label: "Total Score", value: res.score.toLocaleString() }
      ],
      primaryText: "↻ Retry Level",
      onPrimary: () => {
        hideOverlay();
        game.loadLevel(game.levelIndex, true);
      },
      secondaryText: "Level Select",
      onSecondary: () => {
        hideOverlay();
        openLevelModal();
      }
    });
  },
  onShortcut: (action) => {
    if (action === "restart") {
      audio.unlock();
      hideOverlay();
      closeLevelModal();
      game.loadLevel(game.levelIndex, true);
    } else if (action === "mute") {
      toggleMute();
    } else if (action === "levels") {
      if (levelModal.classList.contains("hidden")) openLevelModal();
      else closeLevelModal();
    } else if (action === "confirm") {
      if (!overlay.classList.contains("hidden") && primaryAction) {
        primaryAction();
      }
    }
  }
});

function showOverlay({
  tag,
  tagClass = "",
  title,
  desc,
  metrics = [],
  primaryText,
  onPrimary,
  secondaryText = null,
  onSecondary = null
}) {
  overlayTag.textContent = tag;
  overlayTag.className = `overlay-tag ${tagClass}`.trim();
  overlayTitle.textContent = title;
  overlayDesc.textContent = desc;

  overlayMetrics.innerHTML = metrics
    .map((m) => `<div class="metric-chip"><span>${m.label}</span><strong>${m.value}</strong></div>`)
    .join("");

  overlayPrimaryBtn.textContent = primaryText;
  primaryAction = onPrimary;

  if (secondaryText && onSecondary) {
    overlaySecondaryBtn.textContent = secondaryText;
    overlaySecondaryBtn.classList.remove("hidden");
    secondaryAction = onSecondary;
  } else {
    overlaySecondaryBtn.classList.add("hidden");
    secondaryAction = null;
  }

  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function openLevelModal() {
  game.setPaused(true);
  levelGrid.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const tile = document.createElement("button");
    tile.className = "level-tile";
    if (idx === game.levelIndex) tile.classList.add("current");
    if (game.clearedLevels.has(lvl.id)) tile.classList.add("cleared");
    const timerTxt = lvl.timeLimit === null ? "No Timer" : `${lvl.timeLimit}s`;
    tile.innerHTML = `
      <div class="lt-num">LEVEL ${lvl.id} ${game.clearedLevels.has(lvl.id) ? "✓" : ""}</div>
      <div class="lt-name">${lvl.name}</div>
      <div class="lt-meta">${lvl.bpm} BPM · ${timerTxt}</div>
    `;
    tile.addEventListener("click", () => {
      audio.unlock();
      closeLevelModal();
      hideOverlay();
      game.loadLevel(idx, true);
    });
    levelGrid.appendChild(tile);
  });
  levelModal.classList.remove("hidden");
}

function closeLevelModal() {
  levelModal.classList.add("hidden");
  game.setPaused(false);
}

function toggleMute() {
  const muted = audio.toggleMute();
  btnMute.textContent = muted ? "🔇 Muted" : "🔊 Audio";
}

overlayPrimaryBtn.addEventListener("click", () => {
  audio.unlock();
  primaryAction?.();
});

overlaySecondaryBtn.addEventListener("click", () => {
  audio.unlock();
  secondaryAction?.();
});

btnRestart.addEventListener("click", () => {
  audio.unlock();
  hideOverlay();
  closeLevelModal();
  game.loadLevel(game.levelIndex, true);
});

btnMute.addEventListener("click", () => {
  audio.unlock();
  toggleMute();
});

btnLevels.addEventListener("click", () => {
  audio.unlock();
  openLevelModal();
});

btnCloseLevels.addEventListener("click", () => {
  closeLevelModal();
});

// Boot Level 1 with an inviting start prompt
game.loadLevel(0, false);
game.startLoop();

showOverlay({
  tag: "G0366 · RHYTHM PLATFORMER",
  title: "Pulse Platform",
  desc: "Platforms materialize ONLY on their numbered beats (1–4). Level 1 is an untimed training course; Levels 2–10 add moving blockers and tighter tempos!",
  metrics: [
    { label: "Levels", value: "10" },
    { label: "Core", value: "Beat Sync" },
    { label: "Controls", value: "WASD / Space" }
  ],
  primaryText: "Start Level 1",
  onPrimary: () => {
    hideOverlay();
    game.loadLevel(0, true);
  },
  secondaryText: "Choose Level",
  onSecondary: () => {
    hideOverlay();
    openLevelModal();
  }
});
