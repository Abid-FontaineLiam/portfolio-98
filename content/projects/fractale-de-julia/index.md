---
title: "Fractale de Julia"
date: 2026-11-18
weight: 3
category: "Visualisation"
role: "Expérimentation visuelle en JS"
description: "Une implémentation JS animée et rendue avec un tramage/dithering Bayer 8×8 de la fractale de Julia."
---

## La base du projet

Sur la page d'accueil, la fractale de Julia z⁵ + c évolue avec un paramètre c animé. La position du pointeur pilote aussi ce paramètre. Le rendu utilise trois couleurs Lava-GB réparties par tramage Bayer 8×8.

Suite à la video de _2swap_ ([cf. source](https://youtu.be/Ed1gsyxxwM0)) étudiant et montrant une visualisation de [l'ensemble de _Mandelbort_](https://fr.wikipedia.org/wiki/Ensemble_de_Mandelbrot), j'ai voulu implémenter cette représentation visuel cependant en ajoutant une particularité par l'utilisation du [tramage de Bayer](https://en.wikipedia.org/wiki/Ordered_dithering).

Ce dernier et un algorithme de représentation d'images qui visait à utiliser le moins de couleurs possible afin qu'une palette complexe soit représentable sur seulement 16 bits.

## Les détails

D'abord pour que la réprésentation visuel puisse marcher il a fallu permettre l'itération de nombres complexes pour utiliser la formule z^2 + c.
Pour les couleurs, je me suis contanté d'utiliser une palette de trois couleurs claires issue du modèle de référence palette [ST GAMEBOY DELUXE](https://lospec.com/palette-list/st-gameboy-deluxe).

Puis pour le tramage j'ai utiliser la matrice Bayer 8×8 pour que l'on puisse avoir le plus de détailles sur l'affichage. Cette même matrice cependant et issue d'un modèle précalculer pour optimiser les performances.

Enfin l'animation consiste à faire orbité le paramètre c qui représente la constante que l'on ajoute à chaque fois en plus de respecter des préférences de mouvement réduit.

## Résulta
Le résulta obtenue et visualisable en allant dans la section du lecteur média de la page principale.
Cependant par rapport à la vidéo la fractale et animé avec un ralenti et un flou pour évité des changement de couleurs trops brut.