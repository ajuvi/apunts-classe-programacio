---
layout: default
---

# Taules i llistes

## Primers programes

### 📝 Exercici: quina mida té?
{: .exercici}

Digues què escriu aquest codi.

```csharp
int[] taula = new int[5];
Console.WriteLine(taula.Length);
```

{: .solucio}
```console
> 5
```

`Length` és el **nombre de caselles** de la taula, no el valor de cap casella.

<!-- /exercici -->

### 📝 Exercici: quins valors conté la taula?
{: .exercici}

Digues quins valors conté cada taula al final de l'execució.

<div class="graella graella-2">

<div markdown="1">

**Taula `taula`**

```csharp
int[] taula = new int[5];
taula[0] = 5;
taula[1] = 20;
taula[2] = taula[0] + 5;
taula[3] = taula[2];
taula[4] = taula[0] +taula[1];


```

<table class="solucio array" style="border-collapse: collapse; border: none;">
  <tr>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>5</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>20</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>10</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>10</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>25</strong></td>
  </tr>
  <tr>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[0]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[1]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[2]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[3]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[4]</td>
  </tr>
</table>

</div>

<div markdown="1">

**Taula `nums`**

```csharp
int[] nums = new int[5];
nums[0] = 1;
nums[1] = 1;
nums[2] = 1;
nums[3] = 1;
nums[4] = 1;
nums[taula.Length - 1] = 50;
nums[taula.Length - 2] = nums[0] + nums[1];
```

<table class="solucio array" style="border-collapse: collapse; border: none;">
  <tr>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>1</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>1</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>1</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>2</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>50</strong></td>
  </tr>
  <tr>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[0]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[1]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[2]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[3]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[4]</td>
  </tr>
</table>

`taula.Length - 1` és **l'última posició** [4]  
`taula.Length - 2` la penúltima [3]  

</div>

</div>

<!-- /exercici -->

## Recorreguts amb taules

### 📝 Exercici: quins valors conté la taula?
{: .exercici}

Digues quins valors conté cada taula al final de l'execució.

<div class="graella graella-2">

<div markdown="1">

**Taula `t1`**

```csharp
int[] t1 = new int[5];

for (int i = 0; i < t1.Length; i++)
{
    t1[i] = 0;
}
```

<table class="solucio array" style="border-collapse: collapse; border: none;">
  <tr>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>0</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>0</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>0</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>0</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>0</strong></td>
  </tr>
  <tr>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[0]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[1]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[2]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[3]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[4]</td>
  </tr>
</table>

</div>

<div markdown="1">

**Taula `t2`**

```csharp
int[] t2 = new int[5];

for (int i = 0; i < t2.Length; i++)
{
    t2[i] = t2.Length;
}
```

<table class="solucio array" style="border-collapse: collapse; border: none;">
  <tr>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>5</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>5</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>5</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>5</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>5</strong></td>
  </tr>
  <tr>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[0]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[1]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[2]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[3]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[4]</td>
  </tr>
</table>

A totes les caselles hi assignem el valor de la **longitud** de la taula.

</div>

<div markdown="1">

**Taula `t3`**

```csharp
int[] t3 = new int[5] {1, 1, 1, 1, 1};

for (int i = 0; i < t3.Length; i++)
{
    t3[i] = i + 1;
}
```

<table class="solucio array" style="border-collapse: collapse; border: none;">
  <tr>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>1</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>2</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>3</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>4</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>5</strong></td>
  </tr>
  <tr>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[0]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[1]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[2]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[3]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[4]</td>
  </tr>
</table>

Els valors inicials es **sobreescriuen**: cada casella guarda la seva posició + 1.

</div>

<div markdown="1">

**Taula `t4`**

```csharp
int[] t4 = new int[5] {1, 1, 1, 1, 1};

for (int i = 1; i < t4.Length; i++)
{
    t4[i] = t4[i] + t4[i - 1];
}
```

<table class="solucio array" style="border-collapse: collapse; border: none;">
  <tr>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>1</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>2</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>3</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>4</strong></td>
    <td style="border: 1px solid; padding: 0.4em 0.9em; text-align: center;"><strong>5</strong></td>
  </tr>
  <tr>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[0]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[1]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[2]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[3]</td>
    <td style="border: none; background: none; padding: 0.2em 0.9em; text-align: center; font-weight: normal;">[4]</td>
  </tr>
</table>

El bucle comença a **1** perquè fa servir `i - 1`. Cada casella suma el valor que ja tenia l'anterior, que ja s'ha actualitzat.

</div>

</div>

<!-- /exercici -->

<!-- /exercici -->

### 📝 Exercici: mitjana d'una taula
{: .exercici}

Fes un programa que calculi i escrigui la mitjana dels valors de la taula `nums`.

```csharp
int[] nums = new int[6] {2, 3, 5, 1, 5, 6};
```

> Pista: primer recorre la taula per **sumar** tots els valors i, al final, divideix la suma entre `nums.Length`. Compte: si divideixes dos `int`, el resultat també és un `int` i perds els decimals.

```console
> Mitjana: 3,67
```

{: .solucio}

```csharp
public static void Main(string[] args)
{
    int[] nums = new int[6] {2, 3, 5, 1, 5, 6};
    int suma = 0;

    for (int i = 0; i < nums.Length; i++)
    {
        suma = suma + nums[i];
    }

    double mitjana = 1.0 * suma / nums.Length;
    Console.WriteLine($"Mitjana: {mitjana:0.00}");
}
```

<!-- /exercici -->

## Cerques amb taules

## Recorreguts amb llistes

## Cerques amb llistes
