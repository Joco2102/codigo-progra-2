class Medialuna {
  constructor(centroX, centroY, tamanoMax, colorElegido, inclinacion, apertura) {
    this.x = centroX;
    this.y = centroY;
    this.tamanoMax = tamanoMax;
    this.nombreColor = colorElegido;
    this.inclinacion = inclinacion;
    this.anguloInicio = PI * 0.7;
    this.aperturaArco = apertura; 
    this.semillaPropia = floor(random(100000)); 
    this.aplastado = random(0.88, 1.04);
    this.arrugado = random(1.3, 2.1);
    this.tiempoDibujo = 0;
    this.tiempoFinal = 150;
    this.fuerzaColor = 1.0;
    this.deformacionPropia = 1.0;
    this.modificadorGrosor = 0.5;
    this.image = random([manchaImg, manchaImg2]);
    this.blueTint = random(200, 220);
    this.greenTint = random(100, 200);
    this.bluesky = color(0, 244, 255);
    this.blue = color(0, 0, 255);
    this.color = lerpColor(this.bluesky, this.blue, Math.random());
  }

  agrandar(volume) {
    this.tiempoDibujo++;
    if (volume > 0.05) {
      this.modificadorGrosor = min(this.modificadorGrosor + volume * 0.1, 1.25);
      this.fuerzaColor = min(this.fuerzaColor + volume, 2.2); 
    }
  }

  dibujar() {
    let progreso = constrain(this.tiempoDibujo / this.tiempoFinal, 0, 1);
    let radioActual = this.tamanoMax * (1 - pow(1 - progreso, 3)) * this.modificadorGrosor;
    if (radioActual < 5) return;

    push();
    translate(this.x, this.y);
    rotate(this.inclinacion);
    tint(...this.color.levels.slice(0, 3), progreso * 512 * this.fuerzaColor);
    image(this.image, -radioActual / 2, -radioActual / 2, radioActual, radioActual);
    noTint();
    pop();
  }
}
