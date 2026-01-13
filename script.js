const DAYS = 31;
const thead = document.getElementById("tableHead");
const tbody = document.getElementById("tableBody");
const mobileView = document.getElementById("mobileView");
const createBtn = document.getElementById("createBtn");
const createForm = document.getElementById("createForm");
const backBtn = document.getElementById("backBtn");
const saveBtn = document.getElementById("saveBtn");
const nameInput = document.getElementById("nameInput");
const colorInput = document.getElementById("colorInput");
const questionInput = document.getElementById("questionInput");
const frequencySelect = document.getElementById("frequencySelect");
const reminderSelect = document.getElementById("reminderSelect");
const notesInput = document.getElementById("notesInput");

const canvas = document.getElementById("celebrationCanvas");
const ctx = canvas.getContext("2d");

let habits = JSON.parse(localStorage.getItem("habits")) || [];
let particles = [];

// Responsive canvas
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ── Shorter & snappier Celebration Particle ────────────────────────────────
class CelebrationParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 7 + 4;
    this.velocityX = (Math.random() - 0.5) * 11;
    this.velocityY = Math.random() * -11 - 6;      // ← less upward force
    this.gravity = 0.18;
    this.friction = 0.982;
    this.rotation = Math.random() * 360;
    this.rotSpeed = (Math.random() - 0.5) * 15;
    this.alpha = 1;
    this.fadeSpeed = 0.014 + Math.random() * 0.008; // ← faster fade
    this.life = 65 + Math.random() * 45;            // ← significantly shorter life

    const colors = [
      '#ff6b6b', '#4ecdc4', '#45b7d1', '#96c93d', '#feca57',
      '#ff9ff3', '#54a0ff', '#a55eea', '#ee5253', '#26de81',
      '#fdcb6e', '#778beb', '#b2f2bb', '#ffeaa7', '#74b9ff'
    ];
    this.color = colors[Math.floor(Math.random() * colors.length)];

    const shapes = ['circle', 'square', 'triangle', 'star', 'cross'];
    this.shape = shapes[Math.floor(Math.random() * shapes.length)];
  }

  update() {
    this.velocityX *= this.friction;
    this.velocityY *= this.friction;
    this.velocityY += this.gravity;
    this.x += this.velocityX;
    this.y += this.velocityY;
    this.rotation += this.rotSpeed;
    this.alpha -= this.fadeSpeed;
    this.life--;
  }

  draw() {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation * Math.PI / 180);
    ctx.fillStyle = this.color;
    ctx.strokeStyle = this.color;

    const s = this.size;

    if (this.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, s/2, 0, Math.PI*2);
      ctx.fill();
    }
    else if (this.shape === 'square') {
      ctx.fillRect(-s/2, -s/2, s, s);
    }
    else if (this.shape === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(0, -s/2);
      ctx.lineTo(s/2, s/2);
      ctx.lineTo(-s/2, s/2);
      ctx.closePath();
      ctx.fill();
    }
    else if (this.shape === 'star') {
      const spikes = 5;
      const outer = s/2;
      const inner = s/4;
      ctx.beginPath();
      for (let i = 0; i < spikes*2; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const angle = (Math.PI / spikes) * i;
        ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      ctx.closePath();
      ctx.fill();
    }
    else { // cross
      ctx.lineWidth = s/3;
      ctx.beginPath();
      ctx.moveTo(-s/2, -s/2);
      ctx.lineTo(s/2, s/2);
      ctx.moveTo(s/2, -s/2);
      ctx.lineTo(-s/2, s/2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles = particles.filter(p => p.life > 0 && p.alpha > 0.02);

  particles.forEach(p => {
    p.update();
    p.draw();
  });

  requestAnimationFrame(animate);
}
animate();

// Trigger celebration
function celebrateAt(x, y) {
  const isMobile = window.innerWidth <= 768;
  const count = isMobile ? 68 : 48;

  for (let i = 0; i < count; i++) {
    particles.push(new CelebrationParticle(x, y));
  }
}

/* ── STATE MANAGEMENT ──────────────────────────────────────── */
function nextState(state) {
  if (state === null) return 1;
  if (state === 1) return -1;
  if (state === -1) return 0;
  return null;
}

function applyState(el, state, rect = null) {
  el.textContent = "";
  el.classList.remove("done", "missed", "partial");

  if (state === 1) {
    el.textContent = "✔";
    el.classList.add("done");
    if (rect) {
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      celebrateAt(centerX, centerY);
    }
  } else if (state === -1) {
    el.textContent = "✖";
    el.classList.add("missed");
  } else if (state === 0) {
    el.textContent = "○";
    el.classList.add("partial");
  }
}

/* ── RENDER ────────────────────────────────────────────────── */
function render() {
  tbody.innerHTML = "";
  mobileView.innerHTML = "";

  habits.forEach(habit => {
    // Desktop
    const tr = document.createElement("tr");
    const nameTd = document.createElement("td");
    nameTd.textContent = habit.name;
    nameTd.className = "protocol";
    nameTd.style.backgroundColor = habit.color + "22";
    tr.appendChild(nameTd);

    habit.days.forEach((state, i) => {
      const td = document.createElement("td");
      td.className = "cell";
      applyState(td, state);

      td.onclick = () => {
        const newState = nextState(state);
        habit.days[i] = newState;
        const rect = td.getBoundingClientRect();
        applyState(td, newState, rect);
        save();
        render();
      };

      tr.appendChild(td);
    });
    tbody.appendChild(tr);

    // Mobile
    const row = document.createElement("div");
    row.className = "habit-row";

    const title = document.createElement("div");
    title.className = "habit-name";
    title.textContent = habit.name;
    title.style.backgroundColor = habit.color + "33";
    row.appendChild(title);

    const days = document.createElement("div");
    days.className = "days-scroll";

    habit.days.forEach((state, i) => {
      const cell = document.createElement("div");
      cell.className = "day-cell";
      applyState(cell, state);

      cell.onclick = () => {
        const newState = nextState(state);
        habit.days[i] = newState;
        const rect = cell.getBoundingClientRect();
        applyState(cell, newState, rect);
        save();
        render();
      };

      days.appendChild(cell);
    });

    row.appendChild(days);
    mobileView.appendChild(row);
  });
}

/* ── FORM LOGIC ────────────────────────────────────────────── */
function showCreateForm() {
  createForm.style.display = "flex";
  nameInput.value = "";
  colorInput.value = "#81d4fa";
  questionInput.value = "";
  frequencySelect.value = "Every day";
  reminderSelect.value = "Off";
  notesInput.value = "";
}

function hideCreateForm() {
  createForm.style.display = "none";
}

function addHabit() {
  if (!nameInput.value.trim()) return;

  habits.push({
    name: nameInput.value.trim(),
    color: colorInput.value,
    question: questionInput.value.trim(),
    frequency: frequencySelect.value,
    reminder: reminderSelect.value,
    notes: notesInput.value.trim(),
    days: Array(DAYS).fill(null)
  });

  hideCreateForm();
  save();
  render();
}

function save() {
  localStorage.setItem("habits", JSON.stringify(habits));
}

createBtn.onclick = showCreateForm;
backBtn.onclick = hideCreateForm;
saveBtn.onclick = addHabit;

function buildHeader() {
  const tr = document.createElement("tr");
  const th = document.createElement("th");
  th.textContent = "Habit";
  tr.appendChild(th);

  for (let i = 1; i <= DAYS; i++) {
    const d = document.createElement("th");
    d.textContent = i;
    tr.appendChild(d);
  }
  thead.appendChild(tr);
}

buildHeader();
render();