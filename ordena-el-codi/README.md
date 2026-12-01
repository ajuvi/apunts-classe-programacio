# Ordena el codi (Parsons puzzle)

Exercicis de C# on l'alumne ordena les línies d'una funció i prem **Valida**.

Obre `index.html` amb el navegador (no cal servidor ni connexió) o
directament un exercici, per exemple `exercici-3.html`.

## Fitxers

| Fitxer | Què hi ha |
|---|---|
| `index.html` | L'índex amb l'enllaç a cada exercici. |
| `exercici-1.html` … `exercici-5.html` | Un fitxer per exercici, amb les seves dades: títol, enunciat, `main`, funcions que cal ordenar i sortida esperada. |
| `js/funcions.js` | Les funcions (capçalera i peces). Cada una s'escriu una sola vegada i la fan servir tots els exercicis que la necessiten. |
| `js/app.js` | La pantalla d'exercici: pinta les targetes, arrossega les peces i valida. |
| `js/interpret.js` | Un mini intèrpret de C# que executa el codi de l'alumne i dona la sortida o l'error. |
| `css/estil.css` | Tot l'estil. Els colors són variables a dalt de tot. |

## Afegir un exercici

1. Si fa servir una funció nova, afegeix-la a `FUNCIONS` dins de `js/funcions.js`:
   ```js
   CalculaMaxim: {
     capcalera: 'static int CalculaMaxim(int[] taula)',
     peces: [
       linia('int maxim = taula[0];'),
       bloc('for (int i = 1; i < taula.Length; i++)'),
       bloc('if (taula[i] > maxim)'),
       linia('maxim = taula[i];'),
       linia('return maxim;'),
     ],
   },
   ```
   Escriu les peces en l'ordre de la solució; la pàgina les barreja.
2. Copia un `exercici-N.html`, canvia-li el nom i les dades de `EXERCICI`:
   `main`, `funcions` (la nova primer i després les anteriors que faci servir) i `sortida`.
3. Afegeix l'enllaç a `index.html`.

L'intèrpret només entén el C# dels exercicis: `int`, `double`, `string`, `bool`,
`int[]`, `Random`, `for`, `if`/`else`, funcions `static`, `Console.WriteLine` i `Math.Round`.
Si un exercici nou necessita més coses (per exemple `while`), cal afegir-les a `js/interpret.js`.
