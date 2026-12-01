'use strict';
/* =============================================================================
   Pantalla d'un exercici de «Ordena el codi».
   Cada fitxer exercici-N.html defineix la constant EXERCICI i carrega aquest fitxer,
   que pinta la pàgina: enunciat, targetes amb el codi, peces per arrossegar i Valida.
   Fa servir FUNCIONS (funcions.js) i executaCSharp (interpret.js).
   ============================================================================= */

const $ = id => document.getElementById(id);


/* ---------- Colors de sintaxi ---------- */

function acoloreix(text) {
  if (text.trimStart().startsWith('//')) return `<span class="sx-comentari">${escapa(text)}</span>`;
  return text.replace(/"[^"]*"?|\d+|\w+|[^\w"]+/g, tros => {
    if (tros.startsWith('"')) return `<span class="sx-text">${escapa(tros)}</span>`;
    if (/^\d/.test(tros)) return `<span class="sx-numero">${tros}</span>`;
    if (PARAULES_CLAU.includes(tros)) return `<span class="sx-clau">${tros}</span>`;
    if (/^[A-Z]/.test(tros)) return `<span class="sx-tipus">${tros}</span>`;
    return escapa(tros);
  });
}


/* ---------- Pintar el codi d'un exercici ----------
   Cada línia de codi és un <div class="fila"> amb l'atribut data-codi.
   Les peces que es poden moure són <li class="peca">; un bloc (for / if) és una
   peça amb tres files (capçalera, «{», «}») i una <ul> a dins per a les seves peces.
   Cada funció té la seva <ul class="cos" data-funcio="..."> amb les peces.          */

function htmlFila(text, { fixa = false, ambNansa = false } = {}) {
  return `<div class="fila${fixa ? ' fixa' : ''}" data-codi="${escapa(text)}">` +
         `<span class="nansa">${ambNansa ? '⋮⋮' : ''}</span>` +
         `<span class="codi">${acoloreix(text)}</span></div>`;
}

function htmlPeca(p, nomFuncio) {
  if (p.esBloc) {
    return `<li class="peca bloc" data-funcio="${nomFuncio}">` +
           htmlFila(p.codi, { ambNansa: true }) + htmlFila('{') + '<ul></ul>' + htmlFila('}') + '</li>';
  }
  return `<li class="peca" data-funcio="${nomFuncio}">${htmlFila(p.codi, { ambNansa: true })}</li>`;
}

function barreja(llista) {
  const copia = [...llista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

// «ConverteixAText» → «Converteix a text»
function nomLlegible(nomFuncio) {
  const paraules = nomFuncio.replace(/([A-Z])/g, ' $1').trim().toLowerCase();
  return paraules[0].toUpperCase() + paraules.slice(1);
}

function pintaCodi(exercici) {
  const targetaMain = `<div class="targeta"><h3>Main</h3>` +
    exercici.main.map(text => htmlFila(text, { fixa: true })).join('') + '</div>';

  const targetesFuncions = exercici.funcions.map(nom => {
    const funcio = FUNCIONS[nom];
    return `<div class="targeta"><h3>${nomLlegible(nom)}</h3>` +
      htmlFila(funcio.capcalera, { fixa: true }) +
      htmlFila('{', { fixa: true }) +
      `<ul class="cos" data-funcio="${nom}">${barreja(funcio.peces).map(p => htmlPeca(p, nom)).join('')}</ul>` +
      htmlFila('}', { fixa: true }) +
      '</div>';
  });

  $('codi').innerHTML = targetaMain + targetesFuncions.join('');
}

// Llegeix el codi tal com l'ha deixat l'alumne, de dalt a baix.
// Retorna les línies de text i, per a cada línia, la seva fila (per poder marcar l'error).
function llegeixCodi() {
  const linies = [], files = [];
  const afegeix = element => { linies.push(element.dataset.codi); files.push(element); };

  const recorreLlista = ul => {
    for (const li of ul.children) {
      const [capcalera, obre, tanca] = li.querySelectorAll(':scope > .fila');
      afegeix(capcalera);
      if (obre) {
        afegeix(obre);
        recorreLlista(li.querySelector(':scope > ul'));
        afegeix(tanca);
      }
    }
  };

  for (const targeta of $('codi').children) {
    for (const element of targeta.children) {
      if (element.matches('ul.cos')) recorreLlista(element);
      else if (element.matches('.fila')) afegeix(element);
    }
  }
  return { linies, files };
}


/* ---------- Validar ---------- */

function esborraResultat() {
  $('codi').querySelectorAll('.error').forEach(f => f.classList.remove('error'));
  $('missatge').className = 'caixa';
  $('missatge').innerHTML = '<p>Quan tinguis les línies ordenades, prem <b>Valida</b>.</p>';
  $('consola').textContent = '';
}

function valida() {
  esborraResultat();
  const { linies, files } = llegeixCodi();
  const { sortida, error } = executaCSharp(linies);
  $('consola').textContent = sortida.join('\n');

  const missatge = $('missatge');
  if (error) {
    files[error.linia]?.classList.add('error');
    missatge.className = 'caixa malament';
    missatge.innerHTML = `<p><b>Error.</b> ${error.missatge}</p>`;
  } else if (sortida.join('\n') === EXERCICI.sortida) {
    missatge.className = 'caixa be';
    missatge.innerHTML = '<p><b>Correcte!</b> El programa funciona i escriu el que tocava.</p>';
  } else {
    missatge.className = 'caixa malament';
    missatge.innerHTML = "<p><b>No és correcte.</b> El programa funciona, però hauria d'escriure:</p>" +
      `<div class="consola">${escapa(EXERCICI.sortida)}</div>`;
  }
}


/* ---------- Arrossegar peces ----------
   Mentre s'arrossega, la peça es mou de debò dins del codi (no es dibuixa cap còpia).
   Una peça només es pot moure dins de la seva funció.
   Amb ratolí es pot agafar per tota la fila; amb el dit, per la nansa ⋮⋮
   (així el dit encara pot fer desplaçar la pàgina).                               */

let arrossegant = null; // { peca, mogut, yInicial }

function comencaArrossegar(e) {
  const filaTocada = e.target.closest('.fila');
  const li = filaTocada?.parentElement;
  if (!li?.classList.contains('peca')) return;
  if (e.pointerType !== 'mouse' && !e.target.closest('.nansa')) return;
  e.preventDefault();
  arrossegant = { peca: li, mogut: false, yInicial: e.clientY };
}

function mouPeca(e) {
  if (!arrossegant) return;
  const { peca } = arrossegant;
  if (!arrossegant.mogut) {
    if (Math.abs(e.clientY - arrossegant.yInicial) < 4) return;
    arrossegant.mogut = true;
    peca.classList.add('arrossegant');
    esborraResultat();
  }

  const sota = document.elementFromPoint(e.clientX, e.clientY);
  if (!sota || peca.contains(sota) || !sota.closest('#codi')) return;

  const funcio = peca.dataset.funcio;
  const cos = $('codi').querySelector(`ul.cos[data-funcio="${funcio}"]`);
  let llista = sota.closest('#codi ul');
  if (llista && llista.closest('ul.cos') !== cos) llista = null; // és d'una altra funció

  // Fora de qualsevol llista: si som per sobre o per sota de la funció, la peça va al principi o al final.
  if (!llista) {
    const limits = cos.getBoundingClientRect();
    if (e.clientY < limits.top) cos.prepend(peca);
    else if (e.clientY > limits.bottom) cos.append(peca);
    return;
  }

  // Dins d'una llista: la posem davant de la primera peça que tingui el centre per sota del punter.
  const seguent = [...llista.children].find(fill => {
    if (fill === peca) return false;
    const r = fill.getBoundingClientRect();
    return e.clientY < r.top + r.height / 2;
  }) || null;
  if (peca.parentElement !== llista || peca.nextElementSibling !== seguent) llista.insertBefore(peca, seguent);
}

function acabaArrossegar() {
  if (!arrossegant) return;
  arrossegant.peca.classList.remove('arrossegant');
  arrossegant = null;
}


/* ---------- Inici ---------- */

// L'estructura de la pàgina és la mateixa per a tots els exercicis: la pintem aquí
// perquè cada exercici-N.html només hagi de tenir les seves dades.
function pintaPagina(exercici) {
  document.body.innerHTML = `
    <header>
      <p class="tornar"><a href="index.html">← Índex</a></p>
      <h1>${escapa(exercici.titol)}</h1>
      <p>${exercici.enunciat}</p>
    </header>
    <main>
      <section id="codi"></section>
      <section class="resultat">
        <button id="valida" type="button">Valida</button>
        <div id="missatge" class="caixa" aria-live="polite"></div>
        <div class="caixa">
          <h2>Consola</h2>
          <div id="consola" class="consola"></div>
        </div>
      </section>
    </main>`;
}

pintaPagina(EXERCICI);
pintaCodi(EXERCICI);
esborraResultat();

$('valida').addEventListener('click', valida);
$('codi').addEventListener('pointerdown', comencaArrossegar);
document.addEventListener('pointermove', mouPeca);
document.addEventListener('pointerup', acabaArrossegar);
document.addEventListener('pointercancel', acabaArrossegar);
