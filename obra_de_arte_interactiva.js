// Colores
let misColores = {
  ultramar: [25, 34, 130],
  cobalto: [16, 62, 150],
  grisaceo: [108, 126, 152],
  petroleo: [13, 42, 62],
};

// Arreglos para guardar las formas
let lunasGuardadas = [];
let rayasGuardadas = [];
let lunaActual = null;
let rayaActual = null;

let deformacionFuerte = 1.0;
let semillaRuidoGlobal = 0;

const bassUmbral = 150; // Lunas
const agudoUmbral = 30; // Rayas
const chasquidoUmbral = 0.04; // Cuánto tiene que SALTAR el volumen de golpe para contar como aplauso
const nivelAplausoMin = 0.10; // Volumen mínimo absoluto para que un aplauso cuente
const aperturaLunas = Math.PI * 1.65;

let bestChasquido = 0;
let bassSignal = false;
let nivelAnterior = 0;
let chasquidoTimer = 0;

const CANVAS_WIDTH = 660;
const CANVAS_HEIGHT = 880;

const areaLunas = {
  minY: 60,
  maxY: CANVAS_HEIGHT / 2,
  minX: 60,
  maxX: CANVAS_WIDTH - 60,
};

const areaLineas = {
  minY: CANVAS_HEIGHT / 2,
  maxY: CANVAS_HEIGHT,
  minX: 100,
  maxX: CANVAS_WIDTH - 100,
};

let papel;
let started = false;
let mic, fft, amplitude, peakDetect;
let manchaImg;
let manchaImg2;
let lineaImg;

function preload() {
  // Recordá tener estas imágenes en la misma carpeta o subirlas a tu entorno
  manchaImg = loadImage('mancha-mejorada.png');
  manchaImg2 = loadImage('mancha-mejorada-2.png');
  lineaImg = loadImage('linea-mejorada.png');
}

function setup() {
  let lienzo = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);

  // Iniciar al hacer click
  document.addEventListener('click', () => (started = true), false);

  noStroke();
  peakDetect = new p5.PeakDetect(1200, 1800);
  papel = granoDePapel();

  userStartAudio().then(() => {
    mic = new p5.AudioIn();
    mic.start(() => {
      amplitude = new p5.Amplitude();
      amplitude.setInput(mic);
    });
    fft = new p5.FFT();
    fft.setInput(mic);
  });
}

function showInstructions() {
  fill(60);
  textAlign(CENTER, CENTER);
  textSize(28);
  text('Dibuja la obra utilizando el micrófono', CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.25);

  fill(90);
  textSize(20);
  textAlign(LEFT);
  text('- Los sonidos graves dibujan manchas', 120, CANVAS_HEIGHT * 0.35);
  text('- Los sonidos agudos dibujan líneas', 120, CANVAS_HEIGHT * 0.4);
  text('- Los aplausos y sonidos abruptos distorsionan la obra', 120, CANVAS_HEIGHT * 0.45);

  textAlign(CENTER, CENTER);
  fill(60);
  text('Haz click en la pantalla para iniciar', CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.75);
}

function draw() {
  background(241, 234, 215);

  // Dibujar textura de papel
  for (const r of papel) {
    fill(r.color);
    rect(r.left, r.top, r.width, r.height);
  }

  if (!started) {
    showInstructions();
    return;
  }

  if (!fft || !amplitude) return;

  fft.analyze();
  peakDetect.update(fft);

  let bass = fft.getEnergy('bass');
  let agudoMedio = fft.getEnergy('highMid');
  let volume = amplitude.getLevel();
  let nivelActual = volume;
  let delta = nivelActual - nivelAnterior; // cuánto SUBIÓ el volumen respecto al frame anterior

  // ===================== DETECCIÓN DE APLAUSO / SONIDO ABRUPTO =====================
  // Un aplauso = un golpe de volumen repentino (salto grande) y suficientemente fuerte.
  let esAplauso =
    (delta > chasquidoUmbral && nivelActual > nivelAplausoMin) ||
    (peakDetect.isDetected && nivelActual > nivelAplausoMin);

  if (esAplauso) {
    // Distorsiona TODO lo que ya está dibujado
    for (let l of lunasGuardadas) {
      l.modificadorGrosor = random(0.5, 1);
      l.fuerzaColor = random(0.5, 3);
      l.color = lerpColor(l.bluesky, l.blue, Math.random());
    }
    for (let r of rayasGuardadas) {
      r.modificadorGrosor = random(1, 3);
      r.modificadorLargo = random(1, 2);
      r.color = lerpColor(r.bluesky, r.blue, Math.random());
    }

    // Cierra cualquier forma en progreso para que el aplauso no la siga agrandando
    if (lunaActual) { lunasGuardadas.push(lunaActual); lunaActual = null; }
    if (rayaActual) { rayasGuardadas.push(rayaActual); rayaActual = null; }

    // Pequeño "enfriamiento": durante este ratito NO dibuja lunas ni rayas,
    // así el mismo aplauso no genera formas además de distorsionar.
    chasquidoTimer = 200; // milisegundos
  }

  // ===================== DIBUJO NORMAL (solo si no hubo aplauso reciente) =====================
  if (chasquidoTimer <= 0) {
    // ----- Manchas (graves) -----
    if (bass > bassUmbral) {
      if (lunaActual === null) {
        randomSeed(millis() + hour() + minute() + second());
        lunaActual = nuevaLuna();
      }
      lunaActual.agrandar(volume);
    } else {
      if (lunaActual) lunasGuardadas.push(lunaActual);
      lunaActual = null;
    }

    // ----- Líneas (agudos) -----
    if (agudoMedio > agudoUmbral) {
      if (rayaActual === null) {
        randomSeed(millis() + hour() + minute() + second());
        rayaActual = nuevaRaya();
      }
      rayaActual.agrandar(volume);
    } else {
      if (rayaActual) rayasGuardadas.push(rayaActual);
      rayaActual = null;
    }
  } else {
    chasquidoTimer -= deltaTime;
  }

  // ===================== DIBUJAR TODO =====================
  for (let r of rayasGuardadas) r.dibujar();
  if (rayaActual) rayaActual.dibujar();

  for (let l of lunasGuardadas) l.dibujar();
  if (lunaActual) lunaActual.dibujar();

  nivelAnterior = nivelActual;
}

function crearLuna() {
  semillaRuidoGlobal = random(1000);
  deformacionFuerte = random(0.9, 2.2);
  if (lunaActual) lunaActual.cambiarBordes();
  if (rayaActual) rayaActual.cambiarBordes();
}

function nuevaLuna() {
  let radio = random(250, 600);
  let centroX = random(areaLunas.minX, areaLunas.maxX);
  let centroY = random(areaLunas.minY, areaLunas.maxY);
  let listaColores = ['ultramar', 'cobalto', 'petroleo'];
  let colorElegido = random(listaColores);
  let inclinacion = random(-0.2, 0.2);

  return new Medialuna(centroX, centroY, radio, colorElegido, inclinacion, aperturaLunas);
}

function nuevaRaya() {
  let inicioX = random(areaLineas.minX, areaLineas.maxX);
  let inicioY = random(areaLineas.minY, areaLineas.maxY);
  let anguloGrados = random(45, 65);
  let grosorMax = random(13, 18);
  let listaColores = ['ultramar', 'grisaceo', 'petroleo'];
  let colorElegido = random(listaColores);
  let largoMaximo = random(160, 240);

  return new RayaDiagonal(inicioX, inicioY, anguloGrados, grosorMax, colorElegido, largoMaximo);
}

function aclararColor(col, t) {
  return [lerp(col[0], 241, t), lerp(col[1], 234, t), lerp(col[2], 215, t)];
}

function oscurecerColor(col, t) {
  return [col[0] * (1 - t), col[1] * (1 - t), col[2] * (1 - t)];
}

function granoDePapel() {
  const points = [];
  for (let i = 0; i < 850; i++) {
    const left = random(CANVAS_WIDTH);
    const top = random(CANVAS_HEIGHT);
    const width = random(1, 5);
    const height = random(1, 5);
    const _color = color(118, 104, 78, random(3, 10));
    points.push({ left, top, width, height, color: _color });
  }
  return points;
}

