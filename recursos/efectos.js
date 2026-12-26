/**
 * Efectos con física, sin dependencias. Código propio de Huevo Creativo.
 * El contenido se ve sin JavaScript; cada bucle se apaga solo cuando todo queda quieto.
 */
const PASO = 1 / 120;

export const pideCalma = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const entre = (min, valor, max) => Math.min(max, Math.max(min, valor));

/** Llama a `paso(dt)` a ritmo fijo y a `pintar()` en cada cuadro, hasta que `paso` devuelva `false`. */
export function motor(paso, pintar) {
  let cuadro = 0;
  let antes = 0;
  let resto = 0;
  const girar = (ahora) => {
    resto += Math.min((ahora - antes) / 1000, 1 / 20);
    antes = ahora;
    let sigue = true;
    while (resto >= PASO && sigue) {
      sigue = paso(PASO) !== false;
      resto -= PASO;
    }
    pintar();
    cuadro = sigue ? requestAnimationFrame(girar) : 0;
  };
  return {
    arrancar() {
      if (cuadro) return;
      antes = performance.now();
      resto = 0;
      cuadro = requestAnimationFrame(girar);
    },
    parar() {
      cancelAnimationFrame(cuadro);
      cuadro = 0;
    },
  };
}

/** Una sola vez, cuando el elemento se ve de verdad. */
export function alVerse(elemento, funcion, parte = 0.45) {
  const vigia = new IntersectionObserver((entradas) => {
    if (!entradas.some((entrada) => entrada.isIntersecting)) return;
    vigia.disconnect();
    funcion();
  }, { threshold: parte });
  vigia.observe(elemento);
}

/** Sigue un arrastre con ratón, dedo o lápiz. Si el navegador se queda el gesto para desplazar, avisa `soltar`. */
export function arrastre(elemento, { tomar, mover, soltar }) {
  let activo = null;
  elemento.addEventListener('pointerdown', (e) => {
    if (activo !== null || e.button !== 0 || tomar(e) === false) return;
    activo = e.pointerId;
    elemento.setPointerCapture(activo);
  });
  elemento.addEventListener('pointermove', (e) => { if (e.pointerId === activo) mover(e); });
  for (const fin of ['pointerup', 'pointercancel']) {
    elemento.addEventListener(fin, (e) => {
      if (e.pointerId !== activo) return;
      activo = null;
      soltar(e);
    });
  }
}

/** GRAVEDAD: las letras caen, rebotan y se acomodan. El lector de pantalla oye el texto entero. */
export function gravedad(titulo, { fuerza = 4200, rebote = 0.36, turno = 0.045 } = {}) {
  if (pideCalma()) return;
  const texto = titulo.textContent.trim();
  const leido = document.createElement('span');
  leido.className = 'solo-lector';
  leido.textContent = texto;
  const visto = document.createElement('span');
  visto.setAttribute('aria-hidden', 'true');
  const letras = [];
  texto.split(/\s+/).forEach((palabra, i) => {
    if (i) visto.append(' ');
    const caja = document.createElement('span');
    caja.style.cssText = 'display:inline-block;white-space:nowrap';
    for (const signo of palabra) {
      const letra = document.createElement('span');
      letra.style.display = 'inline-block';
      letra.textContent = signo;
      caja.append(letra);
      letras.push(letra);
    }
    visto.append(caja);
  });
  titulo.replaceChildren(leido, visto);

  const altura = Math.max(titulo.getBoundingClientRect().bottom, 260);
  const cuerpos = letras.map((el, i) => ({
    el, y: -altura, v: 0, espera: i * turno, giro: ((i * 47) % 50) - 25, quieta: false,
  }));
  const pintar = () => {
    for (const c of cuerpos) c.el.style.transform = c.quieta ? '' : `translateY(${c.y}px) rotate(${c.giro * entre(0, -c.y / 160, 1)}deg)`;
  };
  pintar();
  motor((dt) => {
    let vivas = false;
    for (const c of cuerpos) {
      if (c.quieta) continue;
      vivas = true;
      c.espera -= dt;
      if (c.espera > 0) continue;
      c.v += fuerza * dt;
      c.y += c.v * dt;
      if (c.y < 0) continue;
      c.y = 0;
      c.v *= -rebote;
      if (Math.abs(c.v) < 90) c.quieta = true;
    }
    return vivas;
  }, pintar).arrancar();

  for (const letra of letras) {
    let x = 0; let y = 0; let vx = 0; let vy = 0; let suelta = true; let ox = 0; let oy = 0;
    const regreso = motor((dt) => {
      if (!suelta) return true;
      vx += (-260 * x - 11 * vx) * dt; vy += (-260 * y - 11 * vy) * dt;
      x += vx * dt; y += vy * dt;
      if (Math.abs(x) + Math.abs(y) > 0.4 || Math.abs(vx) + Math.abs(vy) > 6) return true;
      x = 0; y = 0; vx = 0; vy = 0;
      return false;
    }, () => { letra.style.transform = x || y ? `translate(${x}px,${y}px) rotate(${entre(-50, x * 0.2, 50)}deg)` : ''; });
    letra.style.touchAction = 'pan-y';
    letra.style.cursor = 'grab';
    letra.style.userSelect = 'none';
    arrastre(letra, {
      tomar(e) { if (cuerpos.some((c) => !c.quieta)) return false; suelta = false; ox = e.clientX - x; oy = e.clientY - y; regreso.arrancar(); return true; },
      mover(e) { x = e.clientX - ox; y = e.clientY - oy; },
      soltar() { suelta = true; vx = 0; vy = 0; },
    });
  }
}

/** PÉNDULO: algo colgado que se mece. Se arrastra o se empuja con un clic o con Enter. */
export function pendulo(boton, { pieza = boton, largo = 1.1, freno = 0.75, empujon = 1.25, alGolpe } = {}) {
  let angulo = 0;
  let v = 0;
  let agarrado = false;
  let movido = false;
  let partida = 0;
  const calma = pideCalma();
  const eje = () => {
    const caja = boton.getBoundingClientRect();
    return { x: caja.left + caja.width / 2, y: caja.top };
  };
  const hacia = (e) => { const o = eje(); return Math.atan2(o.x - e.clientX, Math.max(40, e.clientY - o.y)); };
  const pintar = () => { pieza.style.transform = angulo ? `rotate(${angulo}rad)` : ''; };
  const m = motor((dt) => {
    if (agarrado) return true;
    v += (-(9.8 / largo) * Math.sin(angulo) - freno * v) * dt;
    angulo += v * dt;
    if (Math.abs(angulo) > 0.002 || Math.abs(v) > 0.01) return true;
    angulo = 0;
    v = 0;
    return false;
  }, pintar);
  const empujar = () => {
    if (calma) return;
    v += v < 0 ? -empujon : empujon;
    v = entre(-2.2, v, 2.2);
    m.arrancar();
  };
  boton.addEventListener('click', () => { if (!movido) empujar(); movido = false; alGolpe?.(); });
  if (!calma) {
    let anterior = 0;
    let cuando = 0;
    arrastre(boton, {
      tomar(e) { partida = hacia(e) - angulo; anterior = angulo; cuando = e.timeStamp; movido = false; agarrado = true; v = 0; m.arrancar(); },
      mover(e) {
        const nuevo = entre(-1, hacia(e) - partida, 1);
        if (Math.abs(nuevo - angulo) > 0.01) movido = true;
        const dt = Math.max(0.008, (e.timeStamp - cuando) / 1000);
        v = entre(-6, (nuevo - anterior) / dt, 6);
        angulo = nuevo; anterior = nuevo; cuando = e.timeStamp;
      },
      soltar(e) { agarrado = false; if (e.timeStamp - cuando > 80) v = 0; },
    });
  }
  return { empujar };
}

/**
 * LANZAR: piezas que se agarran, se tiran y chocan entre ellas. Las piezas ya van acomodadas por CSS.
 * `batir()` las revuelve; si hay `ganador`, termina en el centro y más grande.
 * Con `destino`, la pieza que se tira ahí (o que se toca) entra y llama a `alEntrar`; si devuelve `false`, rebota.
 */
export function lanzar(caja, piezas, { ganador = null, crecer = 1.7, roce = 1.5, destino = null, alEntrar, alChocar } = {}) {
  let cuerpos = null;
  let ancho = 0;
  let alto = 0;
  let tomado = null;
  let llamado = 0;
  let meta = null;
  let dentro = null;
  const medir = () => {
    const marco = caja.getBoundingClientRect();
    ancho = marco.width;
    alto = marco.height;
    cuerpos = piezas.map((el) => {
      el.style.transform = '';
      const r = el.getBoundingClientRect();
      const x = r.left - marco.left + r.width / 2;
      const y = r.top - marco.top + r.height / 2;
      return { el, x, y, x0: x, y0: y, vx: 0, vy: 0, giro: 0, r: r.width * 0.43, radio: r.width * 0.43, escala: 1 };
    });
    if (destino) {
      const d = destino.getBoundingClientRect();
      meta = { x: d.left - marco.left + d.width / 2, y: d.top - marco.top + d.height * 0.4, ancho: d.width * 0.46, alto: d.height };
    }
  };
  const pintar = () => {
    for (const c of cuerpos) c.el.style.transform = `translate(${c.x - c.x0}px,${c.y - c.y0}px) rotate(${c.giro}deg) scale(${c.escala})`;
  };
  /** La pieza llegó al destino. La que estaba sale de un salto. */
  const entrar = (c) => {
    c.viaja = false; c.tirado = false;
    if (alEntrar?.(c.el) === false) { c.vx = (Math.random() - 0.5) * 900; c.vy = -1300; return; }
    if (dentro) { dentro.dentro = false; dentro.x = meta.x; dentro.y = meta.y - meta.alto; dentro.vx = (Math.random() - 0.5) * 700; dentro.vy = -900; dentro.el.classList.remove('dentro'); }
    dentro = c; c.dentro = true; c.vx = 0; c.vy = 0; c.el.classList.add('dentro');
  };
  const paso = (dt) => {
    llamado = Math.max(0, llamado - dt);
    let energia = 0;
    for (const c of cuerpos) {
      const premiado = c.el === ganador && c.meta;
      if (premiado && !llamado && c !== tomado) {
        c.vx += ((ancho / 2 - c.x) * 26 - c.vx * 7) * dt;
        c.vy += ((alto / 2 - c.y) * 26 - c.vy * 7) * dt;
        c.escala += (crecer - c.escala) * Math.min(1, dt * 5);
        c.r = c.radio * c.escala;
        energia += Math.abs(crecer - c.escala) * 400;
      }
      if (c === tomado || c.dentro) continue;
      if (c.viaja) { c.vx += ((meta.x - c.x) * 130 - c.vx * 18) * dt; c.vy += ((meta.y - c.y) * 130 - c.vy * 18) * dt; }
      if (meta && (c.viaja || c.tirado)) {
        const llego = Math.abs(c.x - meta.x) < meta.ancho * (c.viaja ? 0.5 : 1) && Math.abs(c.y - meta.y) < meta.alto * 0.55;
        if (llego) { entrar(c); energia += 500; continue; }
        if (c.tirado && Math.hypot(c.vx, c.vy) < 60) c.tirado = false;
      } else if (meta && c.y > alto - meta.alto - c.r) c.vy -= 2600 * dt; // El destino queda despejado.
      const pierde = Math.exp(-roce * dt);
      c.vx *= pierde; c.vy *= pierde;
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.giro += (entre(-28, c.vx * 0.05, 28) - c.giro) * Math.min(1, dt * 8);
      if (c.x < c.r || c.x > ancho - c.r) { c.x = entre(c.r, c.x, ancho - c.r); c.vx *= -0.8; }
      if (c.y < c.r || c.y > alto - c.r) { c.y = entre(c.r, c.y, alto - c.r); c.vy *= -0.8; }
      energia += Math.hypot(c.vx, c.vy) + Math.abs(c.giro);
    }
    for (let i = 0; i < cuerpos.length; i += 1) {
      for (let j = i + 1; j < cuerpos.length; j += 1) {
        const a = cuerpos[i];
        const b = cuerpos[j];
        if (a.dentro || b.dentro || a.viaja || b.viaja) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const cruce = a.r + b.r - d;
        if (cruce <= 0) continue;
        const nx = dx / d;
        const ny = dy / d;
        const pa = a === tomado ? 0 : b === tomado ? 1 : b.r / (a.r + b.r);
        a.x -= nx * cruce * pa; a.y -= ny * cruce * pa;
        b.x += nx * cruce * (1 - pa); b.y += ny * cruce * (1 - pa);
        const choque = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (choque >= 0) continue;
        if (choque < -500) alChocar?.(a.el, b.el, -choque);
        const golpe = choque * 1.85;
        a.vx += golpe * nx * pa; a.vy += golpe * ny * pa;
        b.vx -= golpe * nx * (1 - pa); b.vy -= golpe * ny * (1 - pa);
      }
    }
    return tomado !== null || llamado > 0 || energia > cuerpos.length * 1.2;
  };
  const m = motor(paso, pintar);
  const listo = () => { if (!cuerpos) medir(); };

  if (!pideCalma()) {
    let dx = 0;
    let dy = 0;
    let cuando = 0;
    let toque = 0;
    let andado = 0;
    arrastre(caja, {
      tomar(e) {
        const el = e.target.closest('[data-pieza]');
        if (!el) return false;
        listo();
        tomado = cuerpos.find((c) => c.el === el);
        toque = e.timeStamp; andado = 0;
        dx = tomado.x - e.clientX; dy = tomado.y - e.clientY; cuando = e.timeStamp;
        tomado.vx = 0; tomado.vy = 0;
        m.arrancar();
        return true;
      },
      mover(e) {
        const x = entre(tomado.r, e.clientX + dx, ancho - tomado.r);
        const y = entre(tomado.r, e.clientY + dy, alto - tomado.r);
        const dt = Math.max(0.008, (e.timeStamp - cuando) / 1000);
        tomado.vx = tomado.vx * 0.4 + ((x - tomado.x) / dt) * 0.6;
        tomado.vy = tomado.vy * 0.4 + ((y - tomado.y) / dt) * 0.6;
        andado += Math.hypot(x - tomado.x, y - tomado.y);
        tomado.x = x; tomado.y = y; cuando = e.timeStamp;
      },
      soltar(e) {
        if (e.timeStamp - cuando > 90) { tomado.vx = 0; tomado.vy = 0; }
        const v = Math.hypot(tomado.vx, tomado.vy);
        if (v > 3200) { tomado.vx *= 3200 / v; tomado.vy *= 3200 / v; }
        if (meta && e.type === 'pointerup') {
          if (andado < 8 && e.timeStamp - toque < 400) tomado.viaja = true;
          else tomado.tirado = true;
        }
        tomado = null;
      },
    });
  }
  addEventListener('resize', () => {
    if (!cuerpos || Math.abs(caja.clientWidth - ancho) < 2) return;
    m.parar();
    for (const el of piezas) el.style.transform = '';
    dentro?.el.classList.remove('dentro');
    cuerpos = null;
    tomado = null;
    dentro = null;
  });

  return {
    /** Lleva una pieza al destino sin arrastrarla: para el teclado y los botones. */
    llevar(el) {
      listo();
      const c = cuerpos.find((uno) => uno.el === el);
      if (!meta || c.dentro) return;
      if (pideCalma()) { entrar(c); return; }
      c.viaja = true;
      m.arrancar();
    },
    batir() {
      listo();
      const premiado = cuerpos.find((c) => c.el === ganador);
      if (premiado) premiado.meta = true;
      if (pideCalma()) { // Sin revoltijo: solo crece el escogido, en su puesto.
        if (premiado) { premiado.escala = 1.35; premiado.el.style.zIndex = 1; pintar(); }
        return;
      }
      if (premiado) { premiado.escala = 1; premiado.r = premiado.radio; }
      const v = ancho * 1.9;
      for (const c of cuerpos) {
        const a = Math.random() * Math.PI * 2;
        c.vx += Math.cos(a) * v; c.vy += Math.sin(a) * v;
      }
      llamado = 1.1;
      m.arrancar();
    },
  };
}

/**
 * CUERDA ELÁSTICA: una resortera. Se hala la carga hacia abajo y, al soltarla, sube, cae y avisa `alCaer`.
 * Mide en unidades del `viewBox`. `cuerda` es un <path>; `carga`, un <g>.
 */
export function cuerda(svg, { cuerda: hilo, carga, izquierda, derecha, y, fondo, maximo = 170, alCaer, alSalir }) {
  const centro = (izquierda + derecha) / 2;
  let baja = 0; // Cuánto está halada la cuerda.
  let vc = 0;
  let altura = 0; // La carga, respecto a su puesto.
  let v = 0;
  let giro = 0;
  let fase = 'puesta';
  const pintar = () => {
    hilo.setAttribute('d', `M${izquierda} ${y}Q${centro} ${y + baja * 2} ${derecha} ${y}`);
    carga.setAttribute('transform', `translate(${centro} ${y + altura}) rotate(${giro})`);
  };
  const m = motor((dt) => {
    if (fase === 'halada') return true;
    vc += (-900 * baja - 7 * vc) * dt;
    baja += vc * dt;
    if (fase === 'puesta') altura = baja;
    if (fase === 'vuelo') {
      v += 2600 * dt;
      altura += v * dt;
      giro += 400 * dt;
      if (v > 0 && altura >= fondo - y) {
        fase = 'servida';
        altura = fondo - y;
        giro = 0;
        alCaer?.();
      }
    }
    if (fase === 'vuelo' || Math.abs(baja) > 0.3 || Math.abs(vc) > 4) return true;
    baja = 0;
    vc = 0;
    if (fase === 'puesta') altura = 0;
    return false;
  }, pintar);
  const disparar = () => {
    alSalir?.();
    if (pideCalma()) { fase = 'servida'; baja = 0; altura = fondo - y; pintar(); alCaer?.(); return; }
    fase = 'vuelo';
    v = -(820 + baja * 3.4);
    m.arrancar();
  };
  const ordenar = () => {
    m.parar();
    fase = 'puesta'; baja = 0; vc = 0; altura = 0; v = 0; giro = 0;
    pintar();
  };
  let inicio = 0;
  let escala = 1;
  arrastre(carga, {
    tomar(e) {
      if (fase !== 'puesta') return false;
      fase = 'halada'; inicio = e.clientY; vc = 0;
      escala = svg.viewBox.baseVal.width / svg.getBoundingClientRect().width;
      m.arrancar();
      return true;
    },
    mover(e) {
      const halado = Math.max(0, (e.clientY - inicio) * escala);
      baja = maximo * (1 - Math.exp(-halado / maximo)); // Cada vez cuesta más.
      altura = baja;
    },
    soltar(e) {
      fase = 'puesta';
      if (baja > 34 && e.type === 'pointerup') disparar();
    },
  });
  pintar();
  return {
    lanzar() {
      if (fase === 'servida') ordenar();
      if (fase !== 'puesta') return;
      baja = maximo * 0.8;
      disparar();
    },
  };
}

/** RASPAR: una capa que se quita con el dedo, a pedazos. Al pasar de `basta`, se retira el resto. */
export function raspar(caja, { pintarCapa, basta = 0.42, grosor = 0.075, alTerminar } = {}) {
  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  lienzo.className = 'capa';
  const pincel = lienzo.getContext('2d', { willReadFrequently: true });
  let ancho = 0;
  let alto = 0;
  let ultimo = null;
  let terminado = false;
  let empezado = false;
  const cubrir = () => {
    const densidad = Math.min(2, devicePixelRatio || 1);
    ancho = caja.clientWidth;
    alto = caja.clientHeight;
    lienzo.width = Math.round(ancho * densidad);
    lienzo.height = Math.round(alto * densidad);
    pincel.setTransform(densidad, 0, 0, densidad, 0, 0);
    pintarCapa(pincel, ancho, alto);
  };
  const terminar = () => {
    if (terminado) return;
    terminado = true;
    lienzo.classList.add('fuera');
    setTimeout(() => lienzo.remove(), pideCalma() ? 0 : 520);
    vigia.disconnect();
    alTerminar?.();
  };
  const pedazo = (x, y) => {
    const radio = Math.max(20, ancho * grosor);
    pincel.globalCompositeOperation = 'destination-out';
    pincel.beginPath();
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      const r = radio * (0.72 + Math.random() * 0.5);
      pincel.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    pincel.fill();
  };
  const punto = (e) => { const c = lienzo.getBoundingClientRect(); return { x: e.clientX - c.left, y: e.clientY - c.top }; };
  const seguir = (e) => {
    const p = punto(e);
    const desde = ultimo ?? p;
    const tramos = Math.max(1, Math.ceil(Math.hypot(p.x - desde.x, p.y - desde.y) / (ancho * grosor * 0.45)));
    for (let i = 1; i <= tramos; i += 1) pedazo(desde.x + ((p.x - desde.x) * i) / tramos, desde.y + ((p.y - desde.y) * i) / tramos);
    ultimo = p;
  };
  const destapado = () => {
    const { data } = pincel.getImageData(0, 0, lienzo.width, lienzo.height);
    let libres = 0;
    let vistos = 0;
    for (let i = 3; i < data.length; i += 4 * 97) { vistos += 1; if (data[i] < 128) libres += 1; }
    return libres / vistos;
  };
  arrastre(lienzo, {
    tomar(e) { empezado = true; ultimo = null; seguir(e); },
    mover: seguir,
    soltar() { if (destapado() >= basta) terminar(); },
  });
  const vigia = new ResizeObserver(() => { if (!empezado || Math.abs(caja.clientWidth - ancho) > 2) cubrir(); });
  caja.append(lienzo);
  cubrir();
  vigia.observe(caja);
  return { terminar };
}
