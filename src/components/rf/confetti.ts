import confetti from "canvas-confetti";

export function fireConfetti(mode: "celebrate" | "burst" = "celebrate") {
  if (mode === "celebrate") {
    // Initial big burst
    confetti({
      particleCount: 60,
      spread: 80,
      origin: { y: 0.5 },
      colors: ["#1a73e8", "#f5b301", "#1e8e5a", "#e8543e", "#9c27b0"],
      startVelocity: 35,
    });

    // Continuous side cannons
    const duration = 2200;
    const end = Date.now() + duration;
    const frame = () => {
      confetti({
        particleCount: 2,
        angle: 60,
        spread: 45,
        origin: { x: 0, y: 0.65 },
        colors: ["#1a73e8", "#f5b301", "#1e8e5a", "#e8543e"],
        startVelocity: 30,
      });
      confetti({
        particleCount: 2,
        angle: 120,
        spread: 45,
        origin: { x: 1, y: 0.65 },
        colors: ["#1a73e8", "#f5b301", "#1e8e5a", "#e8543e"],
        startVelocity: 30,
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  } else {
    // Quick celebratory burst for 4-star ratings
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.55 },
      colors: ["#1a73e8", "#f5b301", "#1e8e5a"],
      startVelocity: 30,
    });
  }
}
