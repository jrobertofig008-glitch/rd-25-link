// Rodi VTuber: reproductor de las animaciones (videos cortos que empiezan y terminan en la misma pose).
// Lo usan la página del teléfono y la de charla. Cambia de animación al terminar la anterior, así no hay saltos.
(function () {
  "use strict";
  // En el orden en que se cargan: primero lo indispensable.
  const NOMBRES = ["reposo", "hablando", "saluda", "beso", "corazon", "aplauso", "guino", "emocionado", "animar-hablando", "biceps-hablando",
    "rebota-pectorales", "salta-pectorales", "levanta-playera", "quieres-esto", "contenta", "sorprendida", "triste", "piensa", "animar", "travieso",
    "saludo-voz", "piensa-hablando", "travieso-hablando", "enfadado-hablando", "apenado", "acomoda-shorts", "presume-piernas",
    "caricia-torso", "rasca-pecho", "biceps", "abdomen", "te-creiste", "celoso", "risa", "timido", "enfadado", "bostezo", "orgulloso", "respeto",
    "ven-aqui", "cuello", "tirante", "pelo", "secreto", "rasca-pectoral", "no-gratis", "abre-piernas", "mueve-pectorales"];
  // Mientras habla (el peso es la frecuencia con la que sale cada una).
  const CHARLA = [["hablando", 6], ["saludo-voz", 1], ["animar-hablando", 1], ["piensa-hablando", 1], ["travieso-hablando", 1], ["biceps-hablando", 1],
    ["salta-pectorales", 1], ["rebota-pectorales", 1], ["acomoda-shorts", 1], ["presume-piernas", 1]];
  const DESCANSO = ["caricia-torso", "rasca-pecho", "saluda", "contenta", "piensa", "travieso", "guino", "biceps", "abdomen", "risa", "bostezo",
    "orgulloso", "ven-aqui", "cuello", "tirante", "pelo", "secreto", "rasca-pectoral", "mueve-pectorales", "timido"];
  const APAGABLES = NOMBRES.filter((n) => n !== "reposo" && n !== "hablando");

  function crear(caja, base) {
    base = base || "vt/";
    const blobs = {}, apagadas = new Set(), cola = [];
    const vids = [0, 1].map(() => {
      const v = document.createElement("video");
      v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto"; v.disablePictureInPicture = true;
      v.className = "rvt"; caja.appendChild(v); return v;
    });
    let frente = 0, actual = "", prio = 0, hablando = false, vueltas = 0, meta = 3, guarda = 0, turno = 0, anterior = "";
    const url = (n) => blobs[n] || base + n + ".mp4";
    const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
    const sirve = (n) => NOMBRES.includes(n) && !apagadas.has(n);

    function poner(n, p) {
      const yo = ++turno, v = vids[1 - frente], antes = vids[frente];
      actual = n; prio = p || 0; anterior = n;
      clearTimeout(guarda); guarda = setTimeout(siguiente, 4500);   // por si el video no avisa que terminó
      let listo = false;
      const mostrar = () => {
        if (listo || yo !== turno) return; listo = true;
        v.classList.add("ver"); antes.classList.remove("ver"); antes.pause(); frente = 1 - frente;
      };
      v.onplaying = mostrar;
      v.onended = () => { if (yo === turno) siguiente(); };
      v.src = url(n);
      const pr = v.play(); if (pr) pr.catch(() => {});
    }
    function siguiente() {
      const ahora = Date.now();
      for (let i = cola.length - 1; i >= 0; i--) if (cola[i].hasta < ahora) cola.splice(i, 1);
      if (cola.length) {
        cola.sort((a, b) => b.p - a.p || a.t - b.t);
        const g = cola.shift(); return poner(g.n, g.p);
      }
      if (hablando) {
        const bolsa = [];
        CHARLA.forEach(([n, peso]) => { if (sirve(n) && (n === "hablando" || n !== anterior)) for (let i = 0; i < peso; i++) bolsa.push(n); });
        return poner(azar(bolsa) || "hablando", 0);
      }
      if (++vueltas >= meta) {
        vueltas = 0; meta = 2 + Math.floor(Math.random() * 3);
        const n = azar(DESCANSO.filter((x) => sirve(x) && x !== anterior)); if (n) return poner(n, 0);
      }
      poner("reposo", 0);
    }
    const quieto = () => actual === "reposo" || !actual;
    const api = {
      // prioridad: 3 regalo grande, 2 regalo, 1 gesto que pide Rodi
      gesto(n, p) {
        if (!sirve(n)) return false;
        cola.push({ n, p: p || 1, t: Date.now(), hasta: Date.now() + (p >= 3 ? 30000 : 12000) });
        if (cola.length > 6) { cola.sort((a, b) => b.p - a.p || b.t - a.t); cola.length = 6; }
        if (quieto()) siguiente();
        return true;
      },
      habla(si) { const antes = hablando; hablando = !!si; if (si && !antes && quieto()) siguiente(); },
      apagar(lista) { apagadas.clear(); (lista || []).forEach((n) => { if (APAGABLES.includes(n)) apagadas.add(n); }); },
      sirve,
      actual: () => actual,
      reanudar() { const v = vids[frente]; if (v.paused && !v.ended) { const p = v.play(); if (p) p.catch(() => {}); } },
      cargar() {
        const faltan = NOMBRES.slice();
        const uno = () => {
          const n = faltan.shift(); if (!n) return;
          fetch(base + n + ".mp4").then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b) blobs[n] = URL.createObjectURL(b); }).catch(() => {}).then(uno);
        };
        uno(); uno(); uno();
      },
    };
    poner("reposo", 0);
    api.cargar();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) api.reanudar(); });
    document.addEventListener("pointerdown", () => api.reanudar());
    return api;
  }
  window.RodiVT = { crear, NOMBRES, APAGABLES };
})();
