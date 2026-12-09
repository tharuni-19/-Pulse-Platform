/**
 * 10 handcrafted single-screen levels for G0366: Pulse Platform (960x540).
 *
 * Physics reference:
 *  - Player size: 24x32
 *  - Max jump height: ~116 px (keep vertical climbs <= 80 px)
 *  - Max flat jump gap: ~210 px (keep edge-to-edge gaps <= 135 px)
 */

export const LEVELS = [
  {
    id: 1,
    name: "First Pulse",
    subtitle: "Training: Platforms appear only on their numbered beats. No time limit!",
    bpm: 82,
    timeLimit: null, // Infinite / Practice mode
    duty: 1.0,
    spawn: { x: 85, y: 408 },
    goal: { x: 865, y: 212, w: 38, h: 48 },
    platforms: [
      { x: 40, y: 440, w: 140, h: 24, type: "solid" },
      { x: 230, y: 405, w: 120, h: 20, type: "pulse", beats: [1, 3] },
      { x: 400, y: 370, w: 120, h: 20, type: "pulse", beats: [2, 4] },
      { x: 570, y: 340, w: 105, h: 24, type: "solid" },
      { x: 715, y: 300, w: 100, h: 20, type: "pulse", beats: [1, 2] },
      { x: 835, y: 260, w: 95, h: 24, type: "solid" }
    ],
    blockers: [],
    orbs: [
      { x: 290, y: 365 },
      { x: 460, y: 330 },
      { x: 765, y: 260 }
    ]
  },
  {
    id: 2,
    name: "Moving Blockers",
    subtitle: "Escalate: Dodge moving blockers with tighter beat timing!",
    bpm: 100,
    timeLimit: 36,
    duty: 0.90,
    spawn: { x: 70, y: 418 },
    goal: { x: 855, y: 212, w: 38, h: 48 },
    platforms: [
      { x: 30, y: 450, w: 120, h: 24, type: "solid" },
      { x: 200, y: 410, w: 105, h: 20, type: "pulse", beats: [1, 3] },
      { x: 360, y: 370, w: 105, h: 20, type: "pulse", beats: [2, 4] },
      { x: 520, y: 340, w: 95, h: 24, type: "solid" },
      { x: 665, y: 300, w: 100, h: 20, type: "pulse", beats: [1, 3] },
      { x: 815, y: 260, w: 110, h: 24, type: "solid" }
    ],
    blockers: [
      { x: 325, y: 250, w: 22, h: 28, dx: 0, dy: 140, period: 2.3, phase: 0 },
      { x: 645, y: 248, w: 28, h: 22, dx: 120, dy: 0, period: 2.1, phase: 0.5 }
    ],
    orbs: [
      { x: 252, y: 370 },
      { x: 412, y: 330 },
      { x: 715, y: 260 }
    ]
  },
  {
    id: 3,
    name: "Four-Beat Ladder",
    subtitle: "Ride the 1 → 2 → 3 → 4 sequential beat staircase.",
    bpm: 106,
    timeLimit: 32,
    duty: 0.90,
    spawn: { x: 75, y: 438 },
    goal: { x: 845, y: 172, w: 38, h: 48 },
    platforms: [
      { x: 35, y: 470, w: 120, h: 24, type: "solid" },
      { x: 205, y: 420, w: 95, h: 18, type: "pulse", beats: [1, 2] },
      { x: 355, y: 370, w: 95, h: 18, type: "pulse", beats: [2, 3] },
      { x: 505, y: 320, w: 95, h: 18, type: "pulse", beats: [3, 4] },
      { x: 655, y: 270, w: 95, h: 18, type: "pulse", beats: [4, 1] },
      { x: 805, y: 220, w: 115, h: 24, type: "solid" }
    ],
    blockers: [
      { x: 472, y: 215, w: 22, h: 28, dx: 0, dy: 135, period: 2.2, phase: 0.25 },
      { x: 770, y: 165, w: 22, h: 28, dx: 0, dy: 120, period: 2.0, phase: 0.75 }
    ],
    orbs: [
      { x: 252, y: 382 },
      { x: 402, y: 332 },
      { x: 552, y: 282 },
      { x: 702, y: 232 }
    ]
  },
  {
    id: 4,
    name: "Crossfire Rhythm",
    subtitle: "Alternate Odd (1·3) and Even (2·4) beats through patrol lanes.",
    bpm: 112,
    timeLimit: 34,
    duty: 0.88,
    spawn: { x: 65, y: 268 },
    goal: { x: 845, y: 172, w: 38, h: 48 },
    platforms: [
      { x: 30, y: 300, w: 110, h: 24, type: "solid" },
      { x: 195, y: 300, w: 92, h: 18, type: "pulse", beats: [1, 3] },
      { x: 345, y: 255, w: 92, h: 18, type: "pulse", beats: [2, 4] },
      { x: 495, y: 305, w: 92, h: 18, type: "pulse", beats: [1, 3] },
      { x: 645, y: 255, w: 92, h: 18, type: "pulse", beats: [2, 4] },
      { x: 800, y: 220, w: 120, h: 24, type: "solid" }
    ],
    blockers: [
      { x: 308, y: 175, w: 22, h: 28, dx: 0, dy: 145, period: 2.0, phase: 0 },
      { x: 445, y: 215, w: 28, h: 22, dx: 125, dy: 0, period: 2.2, phase: 0.4 },
      { x: 608, y: 175, w: 22, h: 28, dx: 0, dy: 145, period: 1.9, phase: 0.6 }
    ],
    orbs: [
      { x: 241, y: 262 },
      { x: 391, y: 217 },
      { x: 541, y: 267 },
      { x: 691, y: 217 }
    ]
  },
  {
    id: 5,
    name: "Syncopated Steps",
    subtitle: "Read asymmetric beat pairs carefully before you leap.",
    bpm: 118,
    timeLimit: 35,
    duty: 0.86,
    spawn: { x: 65, y: 408 },
    goal: { x: 865, y: 132, w: 38, h: 48 },
    platforms: [
      { x: 30, y: 440, w: 110, h: 24, type: "solid" },
      { x: 195, y: 395, w: 90, h: 18, type: "pulse", beats: [1, 4] },
      { x: 345, y: 345, w: 90, h: 18, type: "pulse", beats: [2, 3] },
      { x: 490, y: 345, w: 85, h: 24, type: "solid" },
      { x: 620, y: 290, w: 85, h: 18, type: "pulse", beats: [1, 2] },
      { x: 715, y: 235, w: 85, h: 18, type: "pulse", beats: [3, 4] },
      { x: 830, y: 180, w: 100, h: 24, type: "solid" }
    ],
    blockers: [
      { x: 295, y: 270, w: 22, h: 28, dx: 0, dy: 140, period: 1.9, phase: 0.1 },
      { x: 580, y: 225, w: 22, h: 28, dx: 0, dy: 135, period: 1.85, phase: 0.5 },
      { x: 710, y: 155, w: 28, h: 22, dx: 105, dy: 0, period: 2.0, phase: 0.25 }
    ],
    orbs: [
      { x: 240, y: 355 },
      { x: 390, y: 305 },
      { x: 662, y: 250 },
      { x: 757, y: 195 }
    ]
  },
  {
    id: 6,
    name: "Laser Gate",
    subtitle: "Sprint low, drop through the beat gate, then climb to safety.",
    bpm: 122,
    timeLimit: 32,
    duty: 0.85,
    spawn: { x: 60, y: 188 },
    goal: { x: 855, y: 352, w: 38, h: 48 },
    platforms: [
      { x: 25, y: 220, w: 105, h: 24, type: "solid" },
      { x: 185, y: 220, w: 85, h: 18, type: "pulse", beats: [1, 3] },
      { x: 330, y: 265, w: 85, h: 18, type: "pulse", beats: [2, 4] },
      { x: 470, y: 310, w: 90, h: 18, type: "pulse", beats: [1, 2] },
      { x: 470, y: 440, w: 90, h: 24, type: "solid" },
      { x: 625, y: 425, w: 85, h: 18, type: "pulse", beats: [3, 4] },
      { x: 725, y: 385, w: 80, h: 18, type: "pulse", beats: [1, 3] },
      { x: 825, y: 400, w: 105, h: 24, type: "solid" }
    ],
    blockers: [
      { x: 290, y: 165, w: 22, h: 28, dx: 0, dy: 140, period: 1.8, phase: 0 },
      { x: 455, y: 345, w: 115, h: 18, dx: 0, dy: 65, period: 2.1, phase: 0.5 },
      { x: 660, y: 325, w: 28, h: 22, dx: 115, dy: 0, period: 1.9, phase: 0.25 }
    ],
    orbs: [
      { x: 227, y: 182 },
      { x: 372, y: 227 },
      { x: 515, y: 398 },
      { x: 667, y: 387 }
    ]
  },
  {
    id: 7,
    name: "Double-Time Ascent",
    subtitle: "Zig-zag up the pulse tower before the timer runs out!",
    bpm: 128,
    timeLimit: 34,
    duty: 0.84,
    spawn: { x: 75, y: 448 },
    goal: { x: 845, y: 92, w: 38, h: 48 },
    platforms: [
      { x: 40, y: 480, w: 115, h: 24, type: "solid" },
      { x: 215, y: 435, w: 85, h: 18, type: "pulse", beats: [1, 3] },
      { x: 360, y: 385, w: 85, h: 18, type: "pulse", beats: [2, 4] },
      { x: 215, y: 330, w: 85, h: 18, type: "pulse", beats: [1, 3] },
      { x: 360, y: 275, w: 90, h: 24, type: "solid" },
      { x: 515, y: 235, w: 85, h: 18, type: "pulse", beats: [2, 3] },
      { x: 660, y: 185, w: 85, h: 18, type: "pulse", beats: [4, 1] },
      { x: 805, y: 140, w: 115, h: 24, type: "solid" }
    ],
    blockers: [
      { x: 185, y: 380, w: 26, h: 20, dx: 180, dy: 0, period: 2.1, phase: 0 },
      { x: 315, y: 220, w: 22, h: 28, dx: 0, dy: 125, period: 1.75, phase: 0.35 },
      { x: 585, y: 145, w: 22, h: 28, dx: 0, dy: 125, period: 1.7, phase: 0.7 }
    ],
    orbs: [
      { x: 257, y: 396 },
      { x: 257, y: 291 },
      { x: 557, y: 196 },
      { x: 702, y: 146 }
    ]
  },
  {
    id: 8,
    name: "Pendulum Tempo",
    subtitle: "Single-beat stepping stones at 132 BPM — stay locked to the pulse.",
    bpm: 132,
    timeLimit: 34,
    duty: 0.84,
    spawn: { x: 60, y: 328 },
    goal: { x: 860, y: 262, w: 38, h: 48 },
    platforms: [
      { x: 25, y: 360, w: 100, h: 24, type: "solid" },
      { x: 185, y: 340, w: 80, h: 18, type: "pulse", beats: [1, 2] },
      { x: 330, y: 300, w: 78, h: 18, type: "pulse", beats: [2, 3] },
      { x: 475, y: 260, w: 78, h: 18, type: "pulse", beats: [3, 4] },
      { x: 620, y: 300, w: 78, h: 18, type: "pulse", beats: [4, 1] },
      { x: 750, y: 310, w: 55, h: 18, type: "pulse", beats: [1, 3] },
      { x: 830, y: 310, w: 100, h: 24, type: "solid" }
    ],
    blockers: [
      { x: 290, y: 210, w: 22, h: 28, dx: 0, dy: 155, period: 1.65, phase: 0 },
      { x: 440, y: 180, w: 22, h: 28, dx: 0, dy: 155, period: 1.65, phase: 0.5 },
      { x: 585, y: 210, w: 22, h: 28, dx: 0, dy: 155, period: 1.65, phase: 0.25 },
      { x: 690, y: 235, w: 28, h: 22, dx: 110, dy: 0, period: 1.75, phase: 0.6 }
    ],
    orbs: [
      { x: 225, y: 300 },
      { x: 369, y: 260 },
      { x: 514, y: 220 },
      { x: 659, y: 260 }
    ]
  },
  {
    id: 9,
    name: "Overload Gauntlet",
    subtitle: "High-speed blockers and tight beat windows across two tiers.",
    bpm: 138,
    timeLimit: 36,
    duty: 0.82,
    spawn: { x: 55, y: 428 },
    goal: { x: 855, y: 142, w: 38, h: 48 },
    platforms: [
      { x: 25, y: 460, w: 95, h: 24, type: "solid" },
      { x: 175, y: 420, w: 75, h: 18, type: "pulse", beats: [1, 3] },
      { x: 310, y: 370, w: 75, h: 18, type: "pulse", beats: [2, 4] },
      { x: 445, y: 320, w: 75, h: 18, type: "pulse", beats: [1, 4] },
      { x: 575, y: 270, w: 80, h: 24, type: "solid" },
      { x: 705, y: 230, w: 72, h: 18, type: "pulse", beats: [2, 3] },
      { x: 575, y: 175, w: 75, h: 18, type: "pulse", beats: [4, 1] },
      { x: 705, y: 155, w: 72, h: 18, type: "pulse", beats: [2, 4] },
      { x: 825, y: 190, w: 105, h: 24, type: "solid" }
    ],
    blockers: [
      { x: 275, y: 295, w: 22, h: 28, dx: 0, dy: 145, period: 1.55, phase: 0 },
      { x: 410, y: 245, w: 22, h: 28, dx: 0, dy: 145, period: 1.55, phase: 0.5 },
      { x: 655, y: 190, w: 28, h: 22, dx: 115, dy: 0, period: 1.65, phase: 0.25 },
      { x: 785, y: 100, w: 22, h: 28, dx: 0, dy: 135, period: 1.5, phase: 0.7 }
    ],
    orbs: [
      { x: 212, y: 382 },
      { x: 347, y: 332 },
      { x: 482, y: 282 },
      { x: 741, y: 190 },
      { x: 612, y: 137 }
    ]
  },
  {
    id: 10,
    name: "Heartbeat Core",
    subtitle: "Finale: Master 144 BPM pulse precision and reach the Core!",
    bpm: 144,
    timeLimit: 38,
    duty: 0.80,
    spawn: { x: 55, y: 438 },
    goal: { x: 860, y: 102, w: 38, h: 48 },
    platforms: [
      { x: 25, y: 470, w: 95, h: 24, type: "solid" },
      { x: 170, y: 430, w: 70, h: 18, type: "pulse", beats: [1, 3] },
      { x: 295, y: 380, w: 70, h: 18, type: "pulse", beats: [2, 4] },
      { x: 420, y: 330, w: 70, h: 18, type: "pulse", beats: [1, 2] },
      { x: 545, y: 285, w: 72, h: 18, type: "pulse", beats: [3, 4] },
      { x: 670, y: 240, w: 70, h: 18, type: "pulse", beats: [1, 3] },
      { x: 545, y: 185, w: 70, h: 18, type: "pulse", beats: [2, 4] },
      { x: 685, y: 150, w: 75, h: 18, type: "pulse", beats: [1, 4] },
      { x: 825, y: 150, w: 105, h: 24, type: "solid" }
    ],
    blockers: [
      { x: 258, y: 300, w: 22, h: 28, dx: 0, dy: 145, period: 1.45, phase: 0 },
      { x: 385, y: 255, w: 22, h: 28, dx: 0, dy: 145, period: 1.45, phase: 0.5 },
      { x: 510, y: 215, w: 22, h: 28, dx: 0, dy: 140, period: 1.45, phase: 0.2 },
      { x: 585, y: 205, w: 28, h: 22, dx: 135, dy: 0, period: 1.55, phase: 0.4 },
      { x: 785, y: 80, w: 22, h: 28, dx: 0, dy: 130, period: 1.4, phase: 0.75 }
    ],
    orbs: [
      { x: 205, y: 392 },
      { x: 330, y: 342 },
      { x: 455, y: 292 },
      { x: 581, y: 247 },
      { x: 705, y: 202 },
      { x: 580, y: 147 },
      { x: 722, y: 112 }
    ]
  }
];
