'use strict';
/* =============================================================================
   Mini intèrpret de C# per als exercicis «Ordena el codi».

   Només entén la part de C# que surt als exercicis:
     - tipus int, double, string, bool, int[] i Random
     - variables, for, if / else, funcions static i return
     - Console.WriteLine, Console.Write, Math.Round, new int[n], new Random(llavor)

   Funció pública:
     executaCSharp(linies)
       linies: array de textos, una línia de codi per posició
       retorna { sortida, error }
         sortida: array amb les línies escrites a la consola
         error:   null, o { missatge, linia, tipus }
                  missatge és HTML (pot portar <code>), linia és la posició dins de «linies»
                  tipus és 'compilacio' (C# no ho compilaria) o 'execucio' (peta en marxa)

   El codi va en tres passos: tokenitza → Analitzador (arbre) → Interpret (executa).
   ============================================================================= */

const PARAULES_CLAU = ['int', 'double', 'string', 'bool', 'void', 'static', 'new',
                       'for', 'if', 'else', 'return', 'true', 'false'];
const TIPUS = ['int', 'double', 'string', 'bool', 'void', 'Random'];
const OPERADORS_DOBLES = ['+=', '-=', '++', '--', '<=', '>=', '==', '!=', '&&', '||'];
// Operadors binaris, de menys a més prioritat.
const NIVELLS_OPERADORS = [['||'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];

const MAX_PASSOS = 100000; // per aturar els bucles infinits
const MAX_CRIDES = 30;     // per aturar les funcions que es criden a si mateixes sense parar

const escapa = text => String(text).replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const codi = text => `<code>${escapa(text)}</code>`;


/* ---------- Errors ---------- */

class ErrorCSharp extends Error {
  constructor(missatge, linia, tipus) {
    super(missatge);
    this.linia = linia;
    this.tipus = tipus;
  }
}

// Es llança quan s'executa un return, per sortir de la funció de cop.
class SenyalRetorn {
  constructor(valor) { this.valor = valor; }
}


/* ---------- Valors de C# ----------
   int    → número de JavaScript
   double → Decimal
   string → text de JavaScript
   bool   → booleà de JavaScript
   int[]  → Taula
   Random → RandomNet
   void   → RES                                                                  */

const RES = Symbol('void');

class Decimal {
  constructor(valor) { this.valor = valor; }
}

class Taula {
  constructor(elements) { this.elements = elements; }
}

// Còpia exacta del Random de .NET quan es crea amb una llavor,
// perquè new Random(2026) doni els mateixos números que a C#.
class RandomNet {
  constructor(llavor) {
    const MBIG = 2147483647, MSEED = 161803398;
    const s = new Array(56).fill(0);
    let mj = MSEED - (llavor === -2147483648 ? MBIG : Math.abs(llavor));
    let mk = 1;
    s[55] = mj;
    for (let i = 1; i < 55; i++) {
      const ii = (21 * i) % 55;
      s[ii] = mk;
      mk = mj - mk;
      if (mk < 0) mk += MBIG;
      mj = s[ii];
    }
    for (let k = 1; k < 5; k++) {
      for (let i = 1; i < 56; i++) {
        s[i] -= s[1 + (i + 30) % 55];
        if (s[i] < 0) s[i] += MBIG;
      }
    }
    this.estat = s;
    this.inext = 0;
    this.inextp = 21;
  }

  mostraInterna() {
    const MBIG = 2147483647;
    let a = this.inext + 1; if (a >= 56) a = 1;
    let b = this.inextp + 1; if (b >= 56) b = 1;
    let valor = this.estat[a] - this.estat[b];
    if (valor === MBIG) valor--;
    if (valor < 0) valor += MBIG;
    this.estat[a] = valor;
    this.inext = a;
    this.inextp = b;
    return valor;
  }

  // Igual que Next(minim, maxim) de C#: el màxim no s'inclou.
  next(minim, maxim) {
    return Math.floor(this.mostraInterna() * (1 / 2147483647) * (maxim - minim)) + minim;
  }
}

const esNumero = v => typeof v === 'number' || v instanceof Decimal;
const valorNumeric = v => (v instanceof Decimal ? v.valor : v);

// Arrodoniment de Math.Round: si queda just a la meitat, va al parell (21,875 → 21,88).
function arrodoneix(x, decimals) {
  const factor = 10 ** decimals;
  const y = x * factor;
  let r = Math.round(y);
  if (Math.abs(y % 1) === 0.5) r = 2 * Math.round(y / 2);
  return r / factor;
}

// Com ho escriuria Console.WriteLine (amb coma decimal, com en català).
function textConsola(v) {
  if (v instanceof Decimal) return String(v.valor).replace('.', ',');
  if (v instanceof Taula) return 'System.Int32[]';
  if (v instanceof RandomNet) return 'System.Random';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  return String(v);
}

function descriuTipus(v) {
  if (v === RES) return 'res (void)';
  if (typeof v === 'number') return 'un enter (int)';
  if (v instanceof Decimal) return 'un decimal (double)';
  if (typeof v === 'string') return 'un text (string)';
  if (typeof v === 'boolean') return 'un booleà (bool)';
  if (v instanceof Taula) return 'una taula (int[])';
  if (v instanceof RandomNet) return 'un generador (Random)';
  return 'res';
}

function esDelTipus(tipus, v) {
  switch (tipus) {
    case 'int': return typeof v === 'number';
    case 'double': return esNumero(v);
    case 'string': return typeof v === 'string';
    case 'bool': return typeof v === 'boolean';
    case 'int[]': return v instanceof Taula;
    case 'Random': return v instanceof RandomNet;
    case 'void': return v === RES;
  }
  return false;
}


/* ---------- 1. Tokenitzar: trossejar el text en paraules, números i símbols ---------- */

function tokenitza(linies) {
  const tokens = [];
  linies.forEach((text, linia) => {
    let i = 0;
    while (i < text.length) {
      const c = text[i];
      const resta = text.slice(i);
      if (/\s/.test(c)) { i++; continue; }
      if (resta.startsWith('//')) break; // comentari fins a final de línia
      if (/\d/.test(c)) {
        const numero = /^\d+/.exec(resta)[0];
        tokens.push({ tipus: 'numero', valor: Number(numero), linia });
        i += numero.length;
      } else if (/[A-Za-z_]/.test(c)) {
        const nom = /^\w+/.exec(resta)[0];
        tokens.push({ tipus: 'nom', valor: nom, linia });
        i += nom.length;
      } else if (c === '"') {
        let fi = text.indexOf('"', i + 1);
        if (fi < 0) fi = text.length;
        tokens.push({ tipus: 'text', valor: text.slice(i + 1, fi), linia });
        i = fi + 1;
      } else if (OPERADORS_DOBLES.includes(resta.slice(0, 2))) {
        tokens.push({ tipus: 'simbol', valor: resta.slice(0, 2), linia });
        i += 2;
      } else {
        tokens.push({ tipus: 'simbol', valor: c, linia });
        i++;
      }
    }
  });
  tokens.push({ tipus: 'fi', valor: '', linia: Math.max(0, linies.length - 1) });
  return tokens;
}


/* ---------- 2. Analitzador: convertir els tokens en un arbre d'instruccions ----------
   Si troba una instrucció mal escrita no s'atura de cop: hi deixa un node
   { tipus: 'error' } i deixa de llegir. Així el programa s'executa fins on pot.    */

class Analitzador {
  constructor(tokens) {
    this.tokens = tokens;
    this.posicio = 0;
    this.aturat = false;
  }

  get actual() { return this.tokens[this.posicio]; }
  mira(n) { return this.tokens[Math.min(this.posicio + n, this.tokens.length - 1)]; }
  avanca() { return this.tokens[this.posicio++]; }

  es(valor) {
    const t = this.actual;
    return (t.tipus === 'simbol' || t.tipus === 'nom') && t.valor === valor;
  }

  error(missatge, token = this.actual) {
    throw new ErrorCSharp(missatge, token.linia, 'compilacio');
  }

  espera(valor) {
    if (this.es(valor)) return this.avanca();
    const t = this.actual;
    this.error(`S'esperava «${valor}»` +
      (t.tipus === 'fi' ? " però el codi s'ha acabat." : ` i hi ha «${t.valor}».`));
  }

  programa() { return this.llistaInstruccions(true); }

  llistaInstruccions(esNivellSuperior) {
    const llista = [];
    while (!this.aturat && this.actual.tipus !== 'fi') {
      if (this.es('}')) {
        if (!esNivellSuperior) break;
        this.avanca(); // una «}» de més al nivell superior: la saltem
        continue;
      }
      try {
        llista.push(this.instruccio());
      } catch (e) {
        if (!(e instanceof ErrorCSharp)) throw e;
        llista.push({ tipus: 'error', missatge: e.message, linia: e.linia });
        this.aturat = true;
      }
    }
    return llista;
  }

  bloc() {
    const obertura = this.espera('{');
    const cos = this.llistaInstruccions(false);
    if (!this.aturat && this.es('}')) this.avanca();
    return { tipus: 'bloc', cos, linia: obertura.linia };
  }

  // «int x», «int[] x», «Random x»...
  comencaDeclaracio() {
    const t = this.actual;
    return t.tipus === 'nom' && TIPUS.includes(t.valor) &&
      (this.mira(1).tipus === 'nom' || (this.mira(1).valor === '[' && this.mira(2).valor === ']'));
  }

  tipus() {
    let tipus = this.avanca().valor;
    if (this.es('[')) { this.avanca(); this.espera(']'); tipus += '[]'; }
    return tipus;
  }

  instruccio() {
    const t = this.actual;
    if (t.tipus === 'fi') this.error("S'esperava una instrucció però el codi s'ha acabat.");
    if (this.es('}')) this.error("S'esperava una instrucció i hi ha «}».");
    if (this.es('{')) return this.bloc();
    if (this.es('static')) return this.funcio();
    if (this.es('for')) return this.bucleFor();
    if (this.es('if')) return this.condicional();
    if (this.es('return')) {
      this.avanca();
      const valor = this.es(';') ? null : this.expressio();
      this.espera(';');
      return { tipus: 'retorn', valor, linia: t.linia };
    }
    if (this.comencaDeclaracio()) {
      const declaracio = this.declaracio();
      this.espera(';');
      return declaracio;
    }
    const expr = this.expressio();
    this.espera(';');
    return { tipus: 'expressio', expr, linia: t.linia };
  }

  funcio() {
    const inici = this.avanca(); // static
    const retorna = this.tipus();
    const nom = this.avanca();
    if (nom.tipus !== 'nom') this.error("S'esperava el nom de la funció.", nom);
    this.espera('(');
    const parametres = [];
    while (!this.es(')')) {
      if (this.actual.tipus === 'fi') this.error('Falta «)».');
      const tipus = this.tipus();
      parametres.push({ tipus, nom: this.avanca().valor });
      if (this.es(',')) this.avanca(); else break;
    }
    this.espera(')');
    return { tipus: 'funcio', nom: nom.valor, retorna, parametres, cos: this.bloc(), linia: inici.linia };
  }

  bucleFor() {
    const inici = this.avanca(); // for
    this.espera('(');
    let primer = null;
    if (!this.es(';')) {
      primer = this.comencaDeclaracio()
        ? this.declaracio()
        : { tipus: 'expressio', expr: this.expressio(), linia: inici.linia };
    }
    this.espera(';');
    const condicio = this.es(';') ? null : this.expressio();
    this.espera(';');
    const pas = this.es(')') ? null : this.expressio();
    this.espera(')');
    return { tipus: 'for', inici: primer, condicio, pas, cos: this.instruccio(), linia: inici.linia };
  }

  condicional() {
    const inici = this.avanca(); // if
    this.espera('(');
    const condicio = this.expressio();
    this.espera(')');
    const llavors = this.instruccio();
    let altrament = null;
    if (this.es('else')) { this.avanca(); altrament = this.instruccio(); }
    return { tipus: 'if', condicio, llavors, altrament, linia: inici.linia };
  }

  declaracio() {
    const inici = this.actual;
    const tipusVariable = this.tipus();
    const nom = this.avanca();
    if (nom.tipus !== 'nom') this.error("S'esperava el nom de la variable.", nom);
    let valor = null;
    if (this.es('=')) {
      this.avanca();
      valor = this.es('{') ? this.llistaValors() : this.expressio();
    }
    return { tipus: 'declaracio', tipusVariable, nom: nom.valor, valor, linia: inici.linia };
  }

  // { 10, 20, 30 }
  llistaValors() {
    this.espera('{');
    const elements = [];
    while (!this.es('}')) {
      if (this.actual.tipus === 'fi') this.error('Falta «}» a la llista de valors.');
      elements.push(this.expressio());
      if (this.es(',')) this.avanca(); else break;
    }
    this.espera('}');
    return { tipus: 'llista', elements };
  }

  /* Expressions */

  expressio() {
    const esquerra = this.binaria(0);
    if (this.es('=') || this.es('+=') || this.es('-=')) {
      const operador = this.avanca().valor;
      const valor = this.expressio();
      if (esquerra.tipus !== 'nom' && esquerra.tipus !== 'index') this.error('No es pot assignar un valor a això.');
      return { tipus: 'assignacio', operador, desti: esquerra, valor };
    }
    return esquerra;
  }

  binaria(nivell) {
    if (nivell === NIVELLS_OPERADORS.length) return this.unaria();
    let expr = this.binaria(nivell + 1);
    while (this.actual.tipus === 'simbol' && NIVELLS_OPERADORS[nivell].includes(this.actual.valor)) {
      const operador = this.avanca().valor;
      expr = { tipus: 'binari', operador, esquerra: expr, dreta: this.binaria(nivell + 1) };
    }
    return expr;
  }

  unaria() {
    // (double)suma
    if (this.es('(') && ['int', 'double'].includes(this.mira(1).valor) && this.mira(2).valor === ')') {
      this.avanca();
      const a = this.avanca().valor;
      this.avanca();
      return { tipus: 'conversio', a, valor: this.unaria() };
    }
    if (this.es('-') || this.es('!')) {
      const operador = this.avanca().valor;
      return { tipus: 'unari', operador, valor: this.unaria() };
    }
    if (this.es('++') || this.es('--')) {
      const operador = this.avanca().valor;
      return { tipus: 'increment', operador, desti: this.unaria(), abans: true };
    }
    return this.postfix();
  }

  postfix() {
    let expr = this.primari();
    for (;;) {
      if (this.es('(')) {
        expr = { tipus: 'crida', funcio: expr, arguments: this.arguments() };
      } else if (this.es('[')) {
        this.avanca();
        const index = this.expressio();
        this.espera(']');
        expr = { tipus: 'index', taula: expr, index };
      } else if (this.es('.')) {
        this.avanca();
        const nom = this.avanca();
        if (nom.tipus !== 'nom') this.error("Després del punt s'esperava un nom.", nom);
        expr = { tipus: 'membre', objecte: expr, nom: nom.valor };
      } else if (this.es('++') || this.es('--')) {
        expr = { tipus: 'increment', operador: this.avanca().valor, desti: expr, abans: false };
      } else {
        return expr;
      }
    }
  }

  arguments() {
    this.espera('(');
    const llista = [];
    while (!this.es(')')) {
      if (this.actual.tipus === 'fi') this.error('Falta «)».');
      llista.push(this.expressio());
      if (this.es(',')) this.avanca(); else break;
    }
    this.espera(')');
    return llista;
  }

  primari() {
    const t = this.actual;
    if (t.tipus === 'numero' || t.tipus === 'text') { this.avanca(); return { tipus: 'valor', valor: t.valor }; }
    if (this.es('true') || this.es('false')) { this.avanca(); return { tipus: 'valor', valor: t.valor === 'true' }; }
    if (this.es('new')) return this.creacio();
    if (t.tipus === 'nom') {
      if (PARAULES_CLAU.includes(t.valor)) this.error(`No s'esperava la paraula «${t.valor}» aquí.`);
      this.avanca();
      return { tipus: 'nom', nom: t.valor };
    }
    if (this.es('(')) {
      this.avanca();
      const expr = this.expressio();
      this.espera(')');
      return expr;
    }
    this.error(t.tipus === 'fi' ? "El codi s'ha acabat a mitja instrucció." : `No s'esperava «${t.valor}» aquí.`);
  }

  // new int[n] o new Random(llavor)
  creacio() {
    this.avanca(); // new
    const tipus = this.avanca();
    if (tipus.valor === 'int') {
      this.espera('[');
      const mida = this.expressio();
      this.espera(']');
      return { tipus: 'novaTaula', mida };
    }
    if (tipus.valor === 'Random') return { tipus: 'nouRandom', arguments: this.arguments() };
    this.error(`No es pot fer new de «${tipus.valor}» en aquests exercicis.`, tipus);
  }
}

function trobaErrorSintaxi(node) {
  if (!node || typeof node !== 'object') return null;
  if (node.tipus === 'error') return node;
  for (const fill of Object.values(node)) {
    const trobat = Array.isArray(fill)
      ? fill.map(trobaErrorSintaxi).find(Boolean)
      : trobaErrorSintaxi(fill);
    if (trobat) return trobat;
  }
  return null;
}


/* ---------- 3. Intèrpret: executar l'arbre ----------
   La pila té un element per cada funció en marxa (el programa principal a baix).
   Cada element és una llista d'àmbits (un per cada bloc { } obert),
   i cada àmbit és un Map de nom → { tipus, valor }.                              */

class Interpret {
  constructor(programa) {
    this.programa = programa;
    this.sortida = [];
    this.pila = [];
    this.funcions = new Map();
    this.passos = 0;
    this.linia = 0; // línia que s'està executant, per saber on marcar l'error
    this.errorSintaxi = trobaErrorSintaxi(programa);
  }

  executa() {
    for (const node of this.programa) {
      if (node.tipus === 'funcio') this.funcions.set(node.nom, node);
    }
    this.pila.push([new Map()]);
    for (const node of this.programa) this.instruccio(node);
  }

  errorCompilacio(missatge) { throw new ErrorCSharp(missatge, this.linia, 'compilacio'); }
  errorExecucio(missatge) { throw new ErrorCSharp(missatge, this.linia, 'execucio'); }

  /* Variables */

  get ambits() { return this.pila[this.pila.length - 1]; }

  busca(nom) {
    for (let i = this.ambits.length - 1; i >= 0; i--) {
      const variable = this.ambits[i].get(nom);
      if (variable) return variable;
    }
    return null;
  }

  declara(nom, tipus, valor) {
    if (this.busca(nom)) {
      this.errorCompilacio(`CS0128: ja existeix una variable ${codi(nom)} aquí. No es pot declarar dues vegades.`);
    }
    this.ambits[this.ambits.length - 1].set(nom, { tipus, valor });
  }

  llegeix(nom) {
    const variable = this.busca(nom);
    if (!variable) {
      if (this.funcions.has(nom)) this.errorCompilacio(`${codi(nom)} és una funció: per cridar-la calen parèntesis.`);
      this.errorCompilacio(`CS0103: el nom ${codi(nom)} no existeix en aquest punt. ` +
        "Encara no s'ha declarat, o està declarat dins d'un altre bloc o d'una altra funció.");
    }
    if (variable.valor === undefined) this.errorCompilacio(`CS0165: s'usa ${codi(nom)} sense haver-li donat cap valor.`);
    return variable.valor;
  }

  // Comprova que el valor es pot guardar en aquest tipus (i passa int → double si cal).
  adapta(tipus, valor, onEsGuarda) {
    if (tipus === 'double' && typeof valor === 'number') return new Decimal(valor);
    if (!esDelTipus(tipus, valor)) {
      this.errorCompilacio(`CS0029: no es pot guardar ${descriuTipus(valor)} ${onEsGuarda}, que és de tipus ${codi(tipus)}.`);
    }
    return valor;
  }

  ambitNou(accio) {
    this.ambits.push(new Map());
    try { accio(); } finally { this.ambits.pop(); }
  }

  /* Instruccions */

  instruccio(node) {
    if (++this.passos > MAX_PASSOS) this.errorExecucio("El programa no s'acaba mai (potser és un bucle infinit). L'hem aturat.");
    this.linia = node.linia;
    switch (node.tipus) {
      case 'error':
        throw new ErrorCSharp(node.missatge, node.linia, 'compilacio');
      case 'funcio':
        return; // ja està registrada; només s'executa quan algú la crida
      case 'bloc':
        return this.ambitNou(() => node.cos.forEach(fill => this.instruccio(fill)));
      case 'declaracio':
        return this.declaracio(node);
      case 'expressio':
        this.avalua(node.expr);
        return;
      case 'if':
        if (this.condicio(node.condicio, "de l'if")) this.instruccio(node.llavors);
        else if (node.altrament) this.instruccio(node.altrament);
        return;
      case 'for':
        return this.bucleFor(node);
      case 'retorn':
        if (this.pila.length === 1) this.errorCompilacio(`Hi ha un ${codi('return')} fora de cap funció.`);
        throw new SenyalRetorn(node.valor ? this.avalua(node.valor) : RES);
    }
  }

  declaracio(node) {
    let valor;
    if (node.valor === null) {
      valor = undefined;
    } else if (node.valor.tipus === 'llista') {
      if (node.tipusVariable !== 'int[]') this.errorCompilacio(`Una llista { ... } només pot anar en una taula, no en ${codi(node.tipusVariable)}.`);
      valor = new Taula(node.valor.elements.map(e => this.adapta('int', this.avalua(e), 'dins de la taula')));
    } else {
      valor = this.adapta(node.tipusVariable, this.avalua(node.valor), `dins de ${codi(node.nom)}`);
    }
    this.linia = node.linia;
    this.declara(node.nom, node.tipusVariable, valor);
  }

  bucleFor(node) {
    this.ambitNou(() => {
      if (node.inici) this.instruccio(node.inici);
      for (;;) {
        this.linia = node.linia;
        if (node.condicio && !this.condicio(node.condicio, 'del for')) break;
        this.instruccio(node.cos);
        this.linia = node.linia;
        if (node.pas) this.avalua(node.pas);
      }
    });
  }

  condicio(expr, de) {
    const valor = this.avalua(expr);
    if (typeof valor !== 'boolean') this.errorCompilacio(`La condició ${de} ha de ser cert o fals.`);
    return valor;
  }

  /* Expressions */

  avalua(e) {
    switch (e.tipus) {
      case 'valor': return e.valor;
      case 'nom': return this.llegeix(e.nom);
      case 'membre': return this.membre(e);
      case 'index': {
        const taula = this.comprovaTaula(this.avalua(e.taula));
        return taula.elements[this.comprovaPosicio(taula, this.avalua(e.index))];
      }
      case 'binari': return this.opera(e.operador, this.avalua(e.esquerra), this.avalua(e.dreta));
      case 'unari': return this.unari(e);
      case 'conversio': return this.conversio(e);
      case 'increment': return this.increment(e);
      case 'assignacio': return this.assignacio(e);
      case 'crida': return this.crida(e);
      case 'novaTaula': {
        const mida = this.avalua(e.mida);
        if (typeof mida !== 'number') this.errorCompilacio("La mida d'una taula ha de ser un enter.");
        if (mida < 0) this.errorExecucio('OverflowException: una taula no pot tenir mida negativa.');
        return new Taula(new Array(mida).fill(0));
      }
      case 'nouRandom': {
        const args = e.arguments.map(a => this.avalua(a));
        if (args.length !== 1 || typeof args[0] !== 'number') this.errorCompilacio(`En aquests exercicis, ${codi('new Random(...)')} rep una llavor entera.`);
        return new RandomNet(args[0]);
      }
      case 'llista':
        this.errorCompilacio('Una llista { ... } només pot anar en declarar una taula.');
    }
    this.errorCompilacio('Instrucció no reconeguda.');
  }

  comprovaTaula(valor) {
    if (!(valor instanceof Taula)) this.errorCompilacio(`Els claudàtors ${codi('[ ]')} només es poden fer servir amb una taula.`);
    return valor;
  }

  comprovaPosicio(taula, posicio) {
    if (typeof posicio !== 'number') this.errorCompilacio("La posició d'una taula ha de ser un enter.");
    if (posicio < 0 || posicio >= taula.elements.length) {
      this.errorExecucio(`IndexOutOfRangeException: s'intenta fer servir la posició ${posicio}, ` +
        `però la taula només té les posicions 0 a ${taula.elements.length - 1}.`);
    }
    return posicio;
  }

  membre(e) {
    if (e.objecte.tipus === 'nom' && ['Console', 'Math'].includes(e.objecte.nom)) {
      this.errorCompilacio(`${codi(e.objecte.nom + '.' + e.nom)} s'ha de cridar amb parèntesis.`);
    }
    const objecte = this.avalua(e.objecte);
    if (e.nom === 'Length') {
      if (objecte instanceof Taula) return objecte.elements.length;
      if (typeof objecte === 'string') return objecte.length;
    }
    this.errorCompilacio(`${descriuTipus(objecte)} no té ${codi('.' + e.nom)}.`);
  }

  opera(operador, a, b) {
    if (operador === '+' && (typeof a === 'string' || typeof b === 'string')) {
      return textConsola(a) + textConsola(b);
    }
    if (esNumero(a) && esNumero(b)) {
      const ambDecimals = a instanceof Decimal || b instanceof Decimal;
      const x = valorNumeric(a), y = valorNumeric(b);
      const resultat = r => (ambDecimals ? new Decimal(r) : r);
      switch (operador) {
        case '+': return resultat(x + y);
        case '-': return resultat(x - y);
        case '*': return resultat(x * y);
        case '/':
          if (ambDecimals) return new Decimal(x / y);
          if (y === 0) this.errorExecucio('DivideByZeroException: divisió entera entre 0.');
          return Math.trunc(x / y); // divisió entera, com a C#
        case '%':
          if (!ambDecimals && y === 0) this.errorExecucio('DivideByZeroException: divisió entera entre 0.');
          return resultat(x % y);
        case '<': return x < y;
        case '>': return x > y;
        case '<=': return x <= y;
        case '>=': return x >= y;
        case '==': return x === y;
        case '!=': return x !== y;
      }
    }
    if (operador === '==') return a === b;
    if (operador === '!=') return a !== b;
    if ((operador === '&&' || operador === '||') && typeof a === 'boolean' && typeof b === 'boolean') {
      return operador === '&&' ? a && b : a || b;
    }
    this.errorCompilacio(`No es pot fer ${codi(operador)} entre ${descriuTipus(a)} i ${descriuTipus(b)}.`);
  }

  unari(e) {
    const valor = this.avalua(e.valor);
    if (e.operador === '-' && esNumero(valor)) return valor instanceof Decimal ? new Decimal(-valor.valor) : -valor;
    if (e.operador === '!' && typeof valor === 'boolean') return !valor;
    this.errorCompilacio(`No es pot fer ${codi(e.operador)} a ${descriuTipus(valor)}.`);
  }

  conversio(e) {
    const valor = this.avalua(e.valor);
    if (!esNumero(valor)) this.errorCompilacio(`No es pot convertir ${descriuTipus(valor)} a ${codi(e.a)}.`);
    return e.a === 'double' ? new Decimal(valorNumeric(valor)) : Math.trunc(valorNumeric(valor));
  }

  // i++, i--, ++i, --i
  increment(e) {
    if (e.desti.tipus !== 'nom') this.errorCompilacio(`Només es pot fer ${codi(e.operador)} a una variable.`);
    this.llegeix(e.desti.nom);
    const variable = this.busca(e.desti.nom);
    if (typeof variable.valor !== 'number') this.errorCompilacio(`${codi(e.operador)} només funciona amb enters.`);
    const abans = variable.valor;
    variable.valor += e.operador === '++' ? 1 : -1;
    return e.abans ? variable.valor : abans;
  }

  // x = ..., x += ..., taula[i] = ...
  assignacio(e) {
    const operadorSimple = e.operador === '=' ? null : e.operador[0];
    if (e.desti.tipus === 'nom') {
      const nom = e.desti.nom;
      if (!this.busca(nom)) this.errorCompilacio(`CS0103: el nom ${codi(nom)} no existeix en aquest punt. Cal declarar-lo abans de fer-lo servir.`);
      const anterior = operadorSimple ? this.llegeix(nom) : null;
      const valor = this.avalua(e.valor);
      const variable = this.busca(nom);
      const nou = operadorSimple ? this.opera(operadorSimple, anterior, valor) : valor;
      variable.valor = this.adapta(variable.tipus, nou, `dins de ${codi(nom)}`);
      return variable.valor;
    }
    const taula = this.comprovaTaula(this.avalua(e.desti.taula));
    const posicio = this.comprovaPosicio(taula, this.avalua(e.desti.index));
    const valor = this.avalua(e.valor);
    const nou = operadorSimple ? this.opera(operadorSimple, taula.elements[posicio], valor) : valor;
    taula.elements[posicio] = this.adapta('int', nou, 'dins de la taula');
    return nou;
  }

  crida(e) {
    const f = e.funcio;
    const args = () => e.arguments.map(a => this.avalua(a));

    if (f.tipus === 'membre' && f.objecte.tipus === 'nom' && f.objecte.nom === 'Console') {
      if (f.nom !== 'WriteLine' && f.nom !== 'Write') this.errorCompilacio(`${codi('Console.' + f.nom)} no existeix en aquests exercicis.`);
      const [valor = ''] = args();
      if (valor === RES) this.errorCompilacio("No es pot escriure el resultat d'una funció que no retorna res.");
      if (f.nom === 'Write' && this.sortida.length) this.sortida[this.sortida.length - 1] += textConsola(valor);
      else this.sortida.push(textConsola(valor));
      return RES;
    }

    if (f.tipus === 'membre' && f.objecte.tipus === 'nom' && f.objecte.nom === 'Math') {
      if (f.nom !== 'Round') this.errorCompilacio(`${codi('Math.' + f.nom)} no existeix en aquests exercicis.`);
      const [numero, decimals = 0] = args();
      if (!esNumero(numero)) this.errorCompilacio(`${codi('Math.Round')} necessita un número.`);
      return new Decimal(arrodoneix(valorNumeric(numero), decimals));
    }

    if (f.tipus === 'membre') {
      const objecte = this.avalua(f.objecte);
      if (objecte instanceof RandomNet && f.nom === 'Next') {
        const valors = args();
        if (valors.some(v => typeof v !== 'number')) this.errorCompilacio(`${codi('Next')} rep números enters.`);
        if (valors.length === 2) {
          if (valors[0] > valors[1]) this.errorExecucio('ArgumentOutOfRangeException: a Next(mínim, màxim) el mínim no pot ser més gran que el màxim.');
          return objecte.next(valors[0], valors[1]);
        }
        if (valors.length === 1) return objecte.next(0, valors[0]);
        return objecte.mostraInterna();
      }
      this.errorCompilacio(`${descriuTipus(objecte)} no té el mètode ${codi(f.nom)}.`);
    }

    if (f.tipus !== 'nom') this.errorCompilacio('Aquesta crida no és vàlida.');
    const funcio = this.funcions.get(f.nom);
    if (!funcio) {
      if (this.errorSintaxi) {
        throw new ErrorCSharp(`Cal cridar ${codi(f.nom)}, però el codi està mal escrit i no es pot fer servir. ` +
          this.errorSintaxi.missatge, this.errorSintaxi.linia, 'compilacio');
      }
      this.errorCompilacio(`CS0103: no existeix cap funció ${codi(f.nom)}.`);
    }
    return this.executaFuncio(funcio, args());
  }

  executaFuncio(funcio, valors) {
    if (valors.length !== funcio.parametres.length) {
      this.errorCompilacio(`CS1501: ${codi(funcio.nom)} espera ${funcio.parametres.length} paràmetre(s) i n'ha rebut ${valors.length}.`);
    }
    if (this.pila.length > MAX_CRIDES) {
      this.errorExecucio(`StackOverflowException: ${codi(funcio.nom)} s'està cridant a si mateixa sense parar.`);
    }
    const parametres = new Map();
    funcio.parametres.forEach((p, i) => {
      parametres.set(p.nom, { tipus: p.tipus, valor: this.adapta(p.tipus, valors[i], `al paràmetre ${codi(p.nom)}`) });
    });

    const liniaDeLaCrida = this.linia;
    this.pila.push([parametres]);
    try {
      this.instruccio(funcio.cos);
    } catch (senyal) {
      if (!(senyal instanceof SenyalRetorn)) throw senyal;
      const valor = this.adapta(funcio.retorna, senyal.valor, `com a resultat de ${codi(funcio.nom)}`);
      this.pila.pop();
      this.linia = liniaDeLaCrida;
      return valor;
    }
    if (funcio.retorna !== 'void') {
      this.linia = funcio.linia;
      this.errorCompilacio(`CS0161: la funció ${codi(funcio.nom)} ha arribat al final sense trobar cap ${codi('return')}. ` +
        `Una funció ${codi(funcio.retorna)} sempre ha de retornar un valor.`);
    }
    this.pila.pop();
    this.linia = liniaDeLaCrida;
    return RES;
  }
}


/* ---------- Funció pública ---------- */

function executaCSharp(linies) {
  const programa = new Analitzador(tokenitza(linies)).programa();
  const interpret = new Interpret(programa);
  try {
    interpret.executa();
    return { sortida: interpret.sortida, error: null };
  } catch (e) {
    if (!(e instanceof ErrorCSharp)) throw e;
    return { sortida: interpret.sortida, error: { missatge: e.message, linia: e.linia, tipus: e.tipus } };
  }
}
