---
title: "Fractale de Julia"
date: 2026-11-18
weight: 3
category: "Visualisation"
role: "Expérimentation visuelle en JS"
description: "Une implémentation JS animée de la fractale de Julia, rendue avec un tramage (dithering) Bayer 8×8."
# PISTE : renseigner "technologies", "depot" (lien GitHub) et "image" (capture de la fractale)
# comme prévu par l'archétype archetypes/projects.md.
---

## La base du projet

<!-- PISTE : insérer ici une capture d'écran ou un GIF de la fractale, ex. ![Fractale de Julia tramée](/images/julia.png) -->

Après avoir vu la vidéo de _2swap_ ([cf. source](https://youtu.be/Ed1gsyxxwM0)) qui étudie et montre une visualisation de [l'ensemble de _Mandelbrot_](https://fr.wikipedia.org/wiki/Ensemble_de_Mandelbrot), j'ai voulu implémenter cette représentation visuelle, en y ajoutant une particularité : l'utilisation du [tramage de Bayer](https://en.wikipedia.org/wiki/Ordered_dithering).

Ce dernier est un algorithme de tramage ordonné qui il permet de suggérer un grand nombre de nuances à l'aide d'une palette très réduite, une technique très utilisée à l'époque où les écrans n'affichaient que quelques couleurs généralement représenté sur 16 bits.

<!-- PISTE : expliquer en une phrase la différence entre l'ensemble de Mandelbrot (c varie, z₀ = 0) et un ensemble de Julia (c fixé, z₀ varie). -->

## Les détails

D'abord, pour que la représentation visuelle puisse fonctionner, il a fallu permettre l'itération de nombres complexes afin d'appliquer la formule z² + c. Voici un code simple d'explication qui montre une itération simple :

```
// l'on défini des valeurs par défault mais elle doivent changer en fonction de la taille du canva
const height = 200; const width = 200;

for(let y = 0; y < height; y++)
{
    for(let x = 0; x < width; x++)
    {
        // on commence à 0
        let real        = 0;
        let imaginary   = 0;

        // pour ne pas de trop stresser la machine, l'exemple reste à 48 itération, ce qui donne un résulta simple mais fonctionnelle.
        for (let iteration = 0; iteration < 48; iteration++) 
        {
            let powerReal       = real;
            let powerImaginary  = imaginary;

            // la fractal représenter et sur un exposant 2.
            for (let power = 1; power < 2; power++) 
            {
                // l'on calcule les prochaines puissance des réels et imaginaires.
                const nextPowerReal         = powerReal * real - powerImaginary * imaginary;
                const nextPowerImaginary    = powerReal * imaginary + powerImaginary * real;
                powerReal                   = nextPowerReal;
                powerImaginary              = nextPowerImaginary;
            }

            const nextReal      = powerReal + parameterReal;
            const nextImaginary = powerImaginary + parameterImaginary;

            // puis l'on assigne le résulta.
            real        = nextReal;
            imaginary   = nextImaginary;
        }
    }
}
```

Pour les couleurs, je me suis contenté d'utiliser une palette de trois couleurs issue du modèle de référence [ST GAMEBOY DELUXE](https://lospec.com/palette-list/st-gameboy-deluxe).

```
    export const PALETTE_FOREGROUND = Object.freeze(["#09091a", "#442a8c", "#a8bf4c "]); // aucune couleurs ne peut changer
    const PALETTE_RGB = new Uint8Array(PALETTE_FOREGROUND.flatMap(hexToRgb)); // pour les représenté sur 255.
```

Puis, pour le tramage, j'ai utilisé la matrice de Bayer 8×8 afin d'obtenir le plus de détails possible à l'affichage. Cette matrice est d'ailleurs précalculée pour optimiser les performances.
Là voici :
```
const BAYER_8X8 = new Uint8Array([
    0, 48, 12, 60, 3, 51, 15, 63,
    32, 16, 44, 28, 35, 19, 47, 31,
    8, 56, 4, 52, 11, 59, 7, 55,
    40, 24, 36, 20, 43, 27, 39, 23,
    2, 50, 14, 62, 1, 49, 13, 61,
    34, 18, 46, 30, 33, 17, 45, 29,
    10, 58, 6, 54, 9, 57, 5, 53,
    42, 26, 38, 22, 41, 25, 37, 21,
]);
```

Cependant pour afficher le résulta de cette matrice Bayer avec les pixels de l'image il faut utiliser une fonction qui retourne le seuil
normalisé de la dite-matrice.

```
export function bayerThreshold(x, y) 
{
    // le (x & 7) et un raccourci plus rapide pour ne pas faire (x % 8)
    return (BAYER_8X8[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
}
```

Enfin, l'animation consiste à faire orbiter le paramètre c, qui représente la constante ajoutée à chaque itération, tout en respectant la préférence de mouvement réduit du système (`prefers-reduced-motion`).

## Résultat

Le résultat obtenu est visible dans la section du lecteur multimédia de la page principale.
Contrairement à la vidéo, la fractale est animée au ralenti et légèrement floutée pour éviter des changements de couleurs trop brusques.

<!-- PISTE : conclure par ce que le projet t'a appris et les améliorations possibles (WebGL / shader, zoom interactif…). -->
Est-ce qu'il serait possible d'apporté des amélioration ?
> Oui, notament en utilisant la puissance de WebGL et des 'shader', le code que je vient de montrée et fait en javascript et donc interprété par le navigateur web.
> Or avec cette amélioration, le code serais compilé en Web Assembly, et donc plus rapide à faire executer.

Si ce topique vous intéresse, je vous invite à regarder cette article qui parle des bases en WebGL ([cf. source](https://webglfundamentals.org/webgl/lessons/webgl-shaders-and-glsl.html))