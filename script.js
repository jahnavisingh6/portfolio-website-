const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  {
    threshold: 0.18,
  },
);

document
  .querySelectorAll(".hero, .section, .project-card")
  .forEach((element) => {
    element.classList.add("reveal");
    observer.observe(element);
  });

const cursorFx = document.querySelector(".cursor-fx");
const cursorCanvas = document.querySelector(".cursor-fx-canvas");
const slides = [...document.querySelectorAll(".gallery-slide")];
let activeSlide = 0;
let rotationTimer;

const updateGallery = (nextIndex) => {
  activeSlide = nextIndex;

  slides.forEach((slide, index) => {
    slide.classList.toggle("is-active", index === nextIndex);
  });
};

const startRotation = () => {
  window.clearInterval(rotationTimer);
  rotationTimer = window.setInterval(() => {
    const nextIndex = (activeSlide + 1) % slides.length;
    updateGallery(nextIndex);
  }, 4200);
};

if (slides.length > 1) {
  startRotation();
}

if (cursorFx && cursorCanvas) {
  const finePointer = window.matchMedia("(pointer: fine)");
  const context = cursorCanvas.getContext("2d");
  const gridUnit = 16;
  const cellInset = 2;
  const cellSize = gridUnit - cellInset * 2;
  const innerRadius = 36;
  const outerRadius = 104;
  const glowRadius = 118;
  const trailEase = 0.22;
  const state = {
    dpr: 1,
    frameId: 0,
    height: 0,
    pointerActive: false,
    targetX: 0,
    targetY: 0,
    visualX: 0,
    visualY: 0,
    width: 0,
  };

  const resizeCanvas = () => {
    state.dpr = window.devicePixelRatio || 1;
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    cursorCanvas.width = Math.round(state.width * state.dpr);
    cursorCanvas.height = Math.round(state.height * state.dpr);
    context.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  };

  const drawFrame = () => {
    state.frameId = 0;
    context.clearRect(0, 0, state.width, state.height);

    if (!state.pointerActive) {
      return;
    }

    state.visualX += (state.targetX - state.visualX) * trailEase;
    state.visualY += (state.targetY - state.visualY) * trailEase;

    const dxToTarget = Math.abs(state.targetX - state.visualX);
    const dyToTarget = Math.abs(state.targetY - state.visualY);
    if (dxToTarget > 0.4 || dyToTarget > 0.4) {
      state.frameId = window.requestAnimationFrame(drawFrame);
    }

    const minColumn = Math.max(0, Math.floor((state.visualX - outerRadius) / gridUnit));
    const maxColumn = Math.min(
      Math.ceil(state.width / gridUnit),
      Math.ceil((state.visualX + outerRadius) / gridUnit),
    );
    const minRow = Math.max(0, Math.floor((state.visualY - outerRadius) / gridUnit));
    const maxRow = Math.min(
      Math.ceil(state.height / gridUnit),
      Math.ceil((state.visualY + outerRadius) / gridUnit),
    );

    for (let row = minRow; row <= maxRow; row += 1) {
      for (let column = minColumn; column <= maxColumn; column += 1) {
        const x = column * gridUnit + gridUnit / 2;
        const y = row * gridUnit + gridUnit / 2;
        const dx = x - state.visualX;
        const dy = y - state.visualY;
        const distance = Math.hypot(dx, dy);

        if (distance > outerRadius) {
          continue;
        }

        let alpha;
        if (distance <= innerRadius) {
          const centerStrength = 1 - distance / innerRadius;
          alpha = 0.72 + centerStrength * 0.18;
        } else {
          const falloff = 1 - (distance - innerRadius) / (outerRadius - innerRadius);
          const breakup = ((row * 13 + column * 17) % 5) * 0.06;
          alpha = Math.max(0, falloff * (0.58 - breakup));
        }

        alpha = Math.round(alpha * 10) / 10;
        if (alpha < 0.1) {
          continue;
        }

        const drawX = column * gridUnit + cellInset;
        const drawY = row * gridUnit + cellInset;

        context.fillStyle = `rgba(255, 96, 173, ${Math.min(1, alpha)})`;
        context.fillRect(drawX, drawY, cellSize, cellSize);

        context.strokeStyle = `rgba(255, 232, 241, ${alpha * 0.55})`;
        context.lineWidth = 1;
        context.strokeRect(drawX + 0.5, drawY + 0.5, cellSize - 1, cellSize - 1);

        if (alpha > 0.35) {
          context.fillStyle = `rgba(255, 177, 214, ${alpha * 0.2})`;
          context.fillRect(drawX - 1, drawY - 1, cellSize + 2, cellSize + 2);
        }
      }
    }

    const glow = context.createRadialGradient(
      state.visualX,
      state.visualY,
      0,
      state.visualX,
      state.visualY,
      glowRadius,
    );
    glow.addColorStop(0, "rgba(255, 79, 163, 0.14)");
    glow.addColorStop(0.34, "rgba(255, 79, 163, 0.07)");
    glow.addColorStop(1, "rgba(255, 79, 163, 0)");
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = glow;
    context.beginPath();
    context.arc(state.visualX, state.visualY, glowRadius, 0, Math.PI * 2);
    context.fill();
    context.globalCompositeOperation = "source-over";
  };

  const requestDraw = () => {
    if (!state.frameId) {
      state.frameId = window.requestAnimationFrame(drawFrame);
    }
  };

  const fadeOut = () => {
    state.pointerActive = false;
    if (state.frameId) {
      window.cancelAnimationFrame(state.frameId);
      state.frameId = 0;
    }
    context.clearRect(0, 0, state.width, state.height);
  };

  if (finePointer.matches && context) {
    resizeCanvas();

    window.addEventListener("pointermove", (event) => {
      state.targetX = event.clientX;
      state.targetY = event.clientY;

      if (!state.pointerActive) {
        state.visualX = event.clientX;
        state.visualY = event.clientY;
      }

      state.pointerActive = true;
      requestDraw();
    });

    document.documentElement.addEventListener("mouseleave", fadeOut);
    window.addEventListener("blur", fadeOut);
    window.addEventListener("resize", () => {
      resizeCanvas();
      requestDraw();
    });
  } else {
    cursorFx.style.display = "none";
  }
}
