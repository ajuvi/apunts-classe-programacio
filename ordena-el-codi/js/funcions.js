'use strict';
/* =============================================================================
   Funcions dels exercicis: cada una s'escriu una sola vegada aquí i
   cada exercici (exercici-N.html) diu quines fa servir.

   capcalera: la línia static ... (fixa, no es mou)
   peces:     el que l'alumne ha d'ordenar
     linia('...')  una línia de codi
     bloc('...')   un for o un if: porta les seves claus i a dins s'hi poden posar peces
   Les peces s'escriuen en l'ordre de la solució, per llegir-les còmodament:
   la pàgina les barreja cada vegada. Els blocs surten buits.
   ============================================================================= */

const linia = codi => ({ codi });
const bloc = codi => ({ codi, esBloc: true });

const FUNCIONS = {
  ConverteixAText: {
    capcalera: 'static string ConverteixAText(int[] taula)',
    peces: [
      linia('string text = "[";'),
      bloc('for (int i = 0; i < taula.Length; i++)'),
      linia('text += taula[i];'),
      bloc('if (i < taula.Length - 1)'),
      linia('text += ", ";'),
      linia('text += "]";'),
      linia('return text;'),
    ],
  },

  OmpleNaturals: {
    capcalera: 'static int[] OmpleNaturals(int quantitat)',
    peces: [
      linia('int[] naturals = new int[quantitat];'),
      bloc('for (int i = 0; i < naturals.Length; i++)'),
      linia('naturals[i] = i + 1;'),
      linia('return naturals;'),
    ],
  },

  GeneraTaula: {
    capcalera: 'static int[] GeneraTaula(int quantitat, int llavor)',
    peces: [
      linia('Random generador = new Random(llavor);'),
      linia('int[] aleatoris = new int[quantitat];'),
      bloc('for (int i = 0; i < aleatoris.Length; i++)'),
      linia('aleatoris[i] = generador.Next(-100, 101);'),
      linia('return aleatoris;'),
    ],
  },

  SumaTaula: {
    capcalera: 'static int SumaTaula(int[] taula)',
    peces: [
      linia('int suma = 0;'),
      bloc('for (int i = 0; i < taula.Length; i++)'),
      linia('suma += taula[i];'),
      linia('return suma;'),
    ],
  },

  CalculaMitjana: {
    capcalera: 'static double CalculaMitjana(int[] taula)',
    peces: [
      linia('int suma = SumaTaula(taula);'),
      linia('double mitjana = (double)suma / taula.Length;'),
      linia('return mitjana;'),
    ],
  },
};
