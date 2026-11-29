---
title: "Projet de Stage 2026 : Veille technologique"
date: 2026-06-21
weight: 1
category: "Stage à la STEIM SAS"
description: "Création d'une application web de veille technologique en utilisant un LLM en locale."
---

## Contexte

Lors de mon stage effectuer à la [STEIM](https://www.steim.fr/fr) pendant ma deuxième années de BUT informatique j'ai du créer une application web de _veille technologique (1)_.

Dans le département R&D (Recherche et Développement) un protocole strict était mis en place afin de récupérer le plus d'informations utiles d'un document sans que l'observateur et besoin de le lire, en suivant une méthodologie qui prend en compte les critères de pertinence et de fiabilité des sources. 
D'abord, il faut récupérer le plus d'informations possible sur un sujet données, généralement sous forme de flux RSS, pour ensuite lire chaque document obtenu et écrire une synthèse de quelques lignes. Ensuite, il faut compléter un tableau de critères recherchés en inscrivant une note de 0 à 4 en fonction de la pertinence de la source obtenue.

Un tel tableau serait représenté ainsi :

| Nom de la doc avec lien hypertext | Date du document | Description du document | Critère 1 | Critère 2 | ... |
|:----------------------------------|:----------------:|-------------------------|:---------:|:---------:|:---:|
| [Premier lien]() | 22 Mai 2026 | Article parlant de technologie en lien avec le sujet | 0 | 3 | ... |
| [Deuxième lien]() | 2 Juin 2026 | Article parlant de thèses en lien avec le sujet | 4 | 3 | ... |
| ... | ... | ... | ... | ... | ... |

Mais ce travail demande beaucoup de temps à réaliser à la main, et le principe veut qu'il soit toujours mis à jour pour parler des dernières actualités du sujet souhaité.
C'est pour cela que mon projet de stage visait à créer un outils simple à prendre en main capable de résoudre cette tâche de façon automatique.

## Conception

D'abord marchera sous la forme d'une application Web pour que n'importe qui puisse l'utiliser. Il était important de créer des interfaces simple à utiliser, en plus de fournir une documentation assez exhaustif pour que le projet puisse continuée à être maintenue.

En outre, l'ensemble de l'architecture et hébergé sur Docker avec chaque conteneur agissant comme une couche de l'application.

>__UI/UX__ :
> D'abord la première couche était l'interface graphique utilisant VueJS avec Vuetify pour créer des moyen d'intéractions entre l'utilisateur et l'outil.

>__API__ :
> Puiss la deuxième couche visait à centralliser les données et les opérations de l'outils en créent des API (Application Programming Interface) dédier pour les différents services.

>__Base de données__
> Cette couche faisait marcher la base de données document [_MongoDB_](https://www.mongodb.com/fr-fr/products/platform/atlas-database/features) pour les fichier textes, pdf, csv et vertoriel [_Milvus_](https://milvus.io/fr) pour les embeddings du modèle en utilisant un cache [_Redis_](https://redis.io/solutions/caching/) pour chaque opération afin d'optimiser les temps de réponse.
> De cette façon l'ensemble des données utiles au fonctionnement de l'outils peuvent être à mis à dispositions.

>__Moteur d'interférence (2)__
> Malgré le nom, le principe de cette couche et de faire tourner un modèle génératif aussi appelé LLM (Large Language Model) sur une machine locale.
> Pour cela l'outil utilise le projet open-source [_Llama.cpp_](https://github.com/ggml-org/llama.cpp) en utilisant [_Vulkan_](https://www.vulkan.org/) comme moteur graphique.

>__Cherche + Sécurité__
> Enfin les deux dernière couche ce complète, car pour récupérer des information sur le net, l'application utilise [_SearXNG_](https://docs.searxng.org/)
> qui et une méta-moteur de recherche permettant d'anonymiser son propre traffic internet en plus d'être très modulable.
> Puis à cela j'ai rajouter [_Caddy_](https://caddyserver.com/) qui ormit le fait qu'il permet de mettre en place un certificat TLS de façon simple, il permet aussi de sécurisé les headers des requêtes, de facilité la mise en place de point d'entré de marche très bien avec Docker.

---
1. La __veille technologique__ et constituée par un ensemble de techniques visant à organiser de façon systématique la collecte, l’analyse, la diffusion de l’exploitation des informations techniques utiles à la sauvegarde et à la croissance d'une entreprises. Elle se doit de prévenir et alerter tout responsable d’un changement, d’une nouveauté ou d’une innovation qu’elle soit technique ou scientifique. Dès lors qu’elle peut modifier le paysage ou faire perdre / gagner un avantage économique, la veille devient critique et doit intervenir le plus tôt possible \[...\]. -- ([cf. source](https://liora.io/veille-technologique-definition)) par _Jérémy Robert_

2. l'__Interférence__ de LLM est le processus consistant à utiliser un grand modèle de langage pré-entraîné pour générer des résultats à partir des entrées d'un utilisateur. Contrairement à l'entraînement, qui met à jour les poids du modèle, l'inférence est une opération de passe avant (forward-pass) qui calcule le token suivant ou une séquence de tokens sur la base du prompt fourni. Ce processus se produit à chaque fois qu'un utilisateur interagit avec une application d'IA propulsée par un LLM \[...\]. -- ([cf. source](https://www.truefoundry.com/fr/blog/llm-inferencing)) par Abhishek Choudhary