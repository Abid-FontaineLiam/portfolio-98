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

Ce dernier est un algorithme de tramage ordonné qui permet de suggérer un grand nombre de nuances à l'aide d'une palette très réduite, une technique très utilisée à l'époque où les écrans n'affichaient que quelques couleurs (souvent 16, soit 4 bits par pixel).

<!-- PISTE : expliquer en une phrase la différence entre l'ensemble de Mandelbrot (c varie, z₀ = 0) et un ensemble de Julia (c fixé, z₀ varie). -->

## Les détails

D'abord, pour que la représentation visuelle puisse fonctionner, il a fallu permettre l'itération de nombres complexes afin d'appliquer la formule z² + c. Voici un exemple de code simplifié qui en montre le principe :

```
// on définit des valeurs par défaut, mais elles doivent changer en fonction de la taille du canvas
const height = 200; const width = 200;

for(let y = 0; y < height; y++)
{
    for(let x = 0; x < width; x++)
    {
        // on commence à 0
        let real        = 0;
        let imaginary   = 0;

        // pour ne pas trop solliciter la machine, l'exemple se limite à 48 itérations, ce qui donne un résultat simple mais fonctionnel.
        for (let iteration = 0; iteration < 48; iteration++) 
        {
            let powerReal       = real;
            let powerImaginary  = imaginary;

            // la fractale représentée utilise l'exposant 2.
            for (let power = 1; power < 2; power++) 
            {
                // on calcule les puissances suivantes des parties réelle et imaginaire.
                const nextPowerReal         = powerReal * real - powerImaginary * imaginary;
                const nextPowerImaginary    = powerReal * imaginary + powerImaginary * real;
                powerReal                   = nextPowerReal;
                powerImaginary              = nextPowerImaginary;
            }

            const nextReal      = powerReal + parameterReal;
            const nextImaginary = powerImaginary + parameterImaginary;

            // puis on assigne le résultat.
            real        = nextReal;
            imaginary   = nextImaginary;
        }
    }
}
```

Pour les couleurs, je me suis contenté d'une palette de trois couleurs tirée de [ST GAMEBOY DELUXE](https://lospec.com/palette-list/st-gameboy-deluxe).

```
    export const PALETTE_FOREGROUND = Object.freeze(["#09091a", "#442a8c", "#a8bf4c"]); // aucune couleur ne peut changer
    const PALETTE_RGB = new Uint8Array(PALETTE_FOREGROUND.flatMap(hexToRgb)); // pour les représenter de 0 à 255.
```

Puis, pour le tramage, j'ai utilisé la matrice de Bayer 8×8 afin d'obtenir le plus de détails possible à l'affichage. Cette matrice est d'ailleurs précalculée pour optimiser les performances.
La voici :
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

Cependant, pour appliquer cette matrice de Bayer aux pixels de l'image, il faut utiliser une fonction qui retourne le seuil normalisé de ladite matrice.

```
export function bayerThreshold(x, y) 
{
    // (x & 7) est un raccourci plus rapide que (x % 8)
    return (BAYER_8X8[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
}
```

Enfin, l'animation consiste à faire orbiter le paramètre c, qui représente la constante ajoutée à chaque itération, tout en respectant la préférence de mouvement réduit du système (`prefers-reduced-motion`).

## Résultat

Le résultat obtenu est visible dans la section du lecteur multimédia de la page principale.
Contrairement à la vidéo, la fractale est animée au ralenti et légèrement floutée pour éviter des changements de couleurs trop brusques.

<!-- PISTE : conclure par ce que le projet t'a appris et les améliorations possibles (WebGL / shader, zoom interactif…). -->
Serait-il possible d'y apporter des améliorations ?
> Oui, notamment en exploitant la puissance de WebGL et des _shaders_. Le code que je viens de montrer est écrit en JavaScript et s'exécute donc sur le processeur (CPU), pixel après pixel.
> Avec un _shader_, le calcul serait exécuté directement par la carte graphique (GPU), qui traite des milliers de pixels en parallèle : le rendu serait donc bien plus rapide.

Si ce sujet vous intéresse, je vous invite à lire cet article qui présente les bases de WebGL ([cf. source](https://webglfundamentals.org/webgl/lessons/webgl-shaders-and-glsl.html))