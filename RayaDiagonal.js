class RayaDiagonal {
  constructor(inicioX, inicioY, anguloGrados, grosorMax, colorElegido, largoMaximo) {
    this.x = inicioX;
    this.y = inicioY;
    this.anguloRadianes = radians(anguloGrados);
    this.grosorMax = grosorMax;
    this.nombreColor = colorElegido;
    this.largoMaximo = largoMaximo;
    this.semillaPropia = floor(random(100000));
    this.transparenciaBase = random(30, 60);
    this.tiempoDibujo = 0;
    this.tiempoFinal = 120;
    this.fuerzaColor = 1.0;
    this.modificadorGrosor = 1.0;
    this.modificadorLargo = 1.0;
    this.bluesky = color(0, 244, 255);
    this.blue = color(0, 0, 255);
    this.color = lerpColor(this.bluesky, this.blue, Math.random());
  }

  agrandar(volume) {
    this.tiempoDibujo++;
    if (volume > 0.05) {
      this.fuerzaColor = min(this.fuerzaColor + volume, 2.2);
      this.modificadorGrosor = min(this.modificadorGrosor + volume, 2.5);
    }
  }

  cambiarBordes() {
    this.semillaPropia = floor(random(100000));
  }

  dibujar() {
    let progreso = constrain(this.tiempoDibujo / this.tiempoFinal, 0, 1);
    let largoActual = this.largoMaximo * (1 - pow(1 - progreso, 3)) * this.modificadorLargo;
    if (largoActual < 5) return;

    push();
    translate(this.x, this.y);
    rotate(this.anguloRadianes);
    tint(...this.color.levels.slice(0, 3), progreso * 512 * this.fuerzaColor);
    image(lineaImg, -(this.grosorMax * this.modificadorGrosor * 2) / 2, 0, this.grosorMax * this.modificadorGrosor * 2, largoActual * this.modificadorLargo);
    noTint();
    pop();
  }
}
