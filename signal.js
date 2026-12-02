const stages = [
  ["Заявка", "Покупатель оставил заявку на сайте", "Передать в Битрикс24"],
  ["Сделка", "В CRM появилась сделка с контактом покупателя", "Передать в 1С"],
  ["Учёт", "В 1С создан заказ покупателя", "Начать сначала"]
];
const board = document.querySelector("#score");
const brush = board.getContext("2d");
const waves = document.createElement("canvas");
waves.setAttribute("aria-hidden", "true");
board.before(waves);
const pen = waves.getContext("2d");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const desktop = matchMedia("(min-width:741px)");
const route = [...document.querySelectorAll(".route li")];
const next = document.querySelector(".advance");
const stops = document.querySelectorAll(".lit-stop");
let selected = 0, frame = 0;
let waveFrame = 0, waveTime = 0, lastTick = 0, visible = false;

const staticPreview = new URLSearchParams(location.search).get("preview") === "static";

let contours;

function buildContours(width, height) {
  const path = new Path2D();
  for (let row = 0; row < 26; row++) {
    const lane = (row - 12.5) / 13;
    for (let step = 0; step <= 145; step++) {
      const t = step / 145;
      const envelope = Math.pow(Math.abs(2*t - 1), 2.3);
      const bend = Math.sin(t*11 + lane*1.3);
      const y = height * (.51 + lane*.20 + envelope*.24*bend);
      if (step === 0) path.moveTo(0, y);
      else path.lineTo(t*width, y);
    }
  }
  return path;
}
function drawEtching(width, height) {
  if (!contours) contours = buildContours(width, height);
  pen.clearRect(0, 0, width, height);
  pen.lineWidth = .85;
  pen.strokeStyle = "rgba(86,59,154,.17)";
  pen.stroke(contours);

  // Raking light catches only the raised lip, leaving the ground unlit.
  const center = width * (.50 - .48 * Math.cos(waveTime));
  const radius = width * .24;
  const gradient = () => pen.createLinearGradient(center-radius, height*.32, center+radius, height*.68);
  const relief = gradient();
  relief.addColorStop(0, "rgba(77,59,160,0)");
  relief.addColorStop(.31, "rgba(92,75,182,.24)");
  relief.addColorStop(.50, "rgba(91,70,181,.74)");
  relief.addColorStop(.72, "rgba(99,80,169,.26)");
  relief.addColorStop(1, "rgba(77,59,160,0)");
  pen.lineWidth = 1.35;
  pen.strokeStyle = relief;
  pen.stroke(contours);
  const light = gradient();
  light.addColorStop(0, "rgba(255,255,255,0)");
  light.addColorStop(.50, "white");
  light.addColorStop(1, "rgba(255,255,255,0)");
  pen.save();
  pen.translate(0, -1.35);
  pen.strokeStyle = light;
  pen.stroke(contours);
  pen.restore();
}
function drawWaves(now) {
  const width = board.clientWidth, height = board.clientHeight;
  if (lastTick) waveTime += Math.min(64, now-lastTick)*.00084;
  lastTick = now;
  drawEtching(width, height);
  const phase = waveTime % (2 * Math.PI);
  stops.forEach((stop, index) => {
    const progress = (phase - index * .68) / .95;
    const active = !staticPreview && !motion.matches && progress >= 0 && progress <= 1;
    if (active) {
      stop.style.setProperty("--glint", (100 * (1 - progress)).toFixed(1) + "%");
      stop.style.setProperty("--gleam", Math.sin(Math.PI * progress).toFixed(3));
    } else if (stop.style.length) {
      stop.style.removeProperty("--glint");
      stop.style.removeProperty("--gleam");
    }
  });
  if (!staticPreview && visible && !document.hidden && !motion.matches) {
    waveFrame = requestAnimationFrame(drawWaves);
  }
}
function refreshWaves(){
  cancelAnimationFrame(waveFrame);
  lastTick=0;
  drawWaves(performance.now());
}
function wordDots(word,width,height){
  const mask=document.createElement("canvas");
  mask.width=420; mask.height=95;
  const ctx=mask.getContext("2d",{willReadFrequently:true});
  ctx.font="800 102px Manrope, Arial, sans-serif";
  ctx.textBaseline="middle";
  ctx.fillText(word.toLocaleUpperCase("ru"),0,50);
  const pixels=ctx.getImageData(0,0,420,95).data, points=[];
  for(let x=0;x<420;x+=3) for(let y=0;y<95;y+=3){
    if(pixels[(y*420+x)*4+3]>120) points.push([x,y]);
  }
  const end=points.at(-1)?.[0]||1;
  const scale=Math.min(width*.81/end,height*.80/86);
  return points.map(([x,y])=>[(width-end*scale)/2+x*scale,height*.50+(y-50)*scale,scale*1.25]);
}
const layouts = new Map();
let positions = [];
function render(animate) {
  cancelAnimationFrame(frame);
  const {width, height} = board.getBoundingClientRect();
  if (!animate || !layouts.size) {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    for (const canvas of [board, waves]) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    contours = null;
    refreshWaves();
    const words = stages.map(([word]) => wordDots(word, width, height));
    const count = Math.max(...words.map(points => points.length));
    words.forEach((points, index) => {
      // Shorter words share destinations so every moving pixel retains an origin.
      layouts.set(index, Array.from({length: count}, (_, i) =>
        points[Math.floor(i * points.length / count)]));
    });
  }
  const target = layouts.get(selected);
  const moving = animate && positions.length === target.length && !motion.matches && !staticPreview;
  const from = positions;
  if (moving) positions = from.map(point => point.slice());
  else positions = target;
  const start = performance.now();
  function draw() {
    const t = moving ? Math.min(1, (performance.now() - start) / 400) : 1;
    // A little initial velocity gives immediate feedback, then settles to rest.
    const blend = t * (0.65 + t * (1.7 - 1.35 * t));
    const arc = 4 * blend * (1 - blend);
    brush.clearRect(0, 0, width, height);
    for (let i = 0; i < target.length; i++) {
      let [x, y, r] = target[i];
      if (moving && t < 1) {
        const [sx, sy, sr] = from[i];
        const bend = Math.min(height * .025, (Math.abs(x-sx) + Math.abs(y-sy)) * .08);
        x = sx + (x-sx) * blend;
        y = sy + (y-sy) * blend + bend * arc * Math.sin(i * .077);
        r = sr + (r-sr) * blend;
        positions[i][0] = x;
        positions[i][1] = y;
        positions[i][2] = r;
      }
      brush.fillStyle = y < height * .38 ? "#7961df" : "#4729a9";
      brush.fillRect(x-r, y-r, r*2, r*1.64);
    }
    if (t < 1) frame = requestAnimationFrame(draw);
    else positions = target;
  }
  board.parentElement.classList.add("ready");
  if (moving) frame = requestAnimationFrame(draw);
  else draw();
}
let stageTimer;
function scheduleStage() {
  clearTimeout(stageTimer);
  if (visible && !document.hidden && !motion.matches && !staticPreview) {
    stageTimer = setTimeout(() => select((selected + 1) % stages.length), 7500);
  }
}
function select(index){
  scheduleStage();
  if (selected === index) return;
  selected=index;
  const [word,description,action]=stages[index];
  document.querySelector(".record b").textContent=description;
  document.querySelector(".fallback").textContent=word;
  next.textContent=action;
  route.forEach((step,i)=>i===index ? step.setAttribute("aria-current","step") : step.removeAttribute("aria-current"));
  render(true);
}
function configureRoute(){
  route.forEach((step,i)=>{
    const name=step.textContent;
    if(!desktop.matches){step.textContent=name;return;}
    const button=document.createElement("button");
    button.type="button"; button.textContent=name;
    button.setAttribute("aria-label","Показать этап «"+name+"»");
    button.addEventListener("click",()=>select(i));
    step.replaceChildren(button);
  });
}
configureRoute();
desktop.addEventListener("change",configureRoute);
next.addEventListener("click",()=>select((selected+1)%3));
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refreshWaves();scheduleStage();}).observe(board);
document.addEventListener("visibilitychange", () => { refreshWaves(); scheduleStage(); });
motion.addEventListener("change", () => { render(false); scheduleStage(); });
new ResizeObserver(()=>render(false)).observe(board);
document.fonts.ready.then(()=>render(false));
