---
title: "Projet de stage 2026 : Veille technologique"
date: 2026-06-21
weight: 1
category: "Stage à la STEIM SAS"
description: "Création d'une application web de veille technologique utilisant un LLM en local."
image: "images/docker_desktop.png"
---

## Contexte

Lors de mon stage de 2 mois effectué à [STEIM SAS](https://www.steim.fr/fr) pendant ma deuxième année de BUT Informatique, j'ai été chargé de la création d'une application web de _veille technologique (1)_.

Dans le département R&D (Recherche et Développement), un protocole strict était mis en place afin de récupérer le plus d'informations utiles d'un document sans que l'observateur ait besoin de le lire, en suivant une méthodologie qui prend en compte les critères de pertinence et de fiabilité des sources.
D'abord, il faut récupérer le plus d'informations possible sur un sujet donné, généralement sous forme de flux RSS, pour ensuite lire chaque document obtenu et en écrire une synthèse de quelques lignes. Ensuite, il faut compléter un tableau de critères en attribuant une note de 0 à 4 selon la pertinence de la source obtenue.

Un tel tableau se présente ainsi :

| Nom du document avec lien hypertexte | Date du document | Description du document | Critère 1 | Critère 2 | ... |
|:----------------------------------|:----------------:|-------------------------|:---------:|:---------:|:---:|
| [Premier lien]() | 22 mai 2026 | Article traitant d'une technologie en lien avec le sujet | 0 | 3 | ... |
| [Deuxième lien]() | 2 juin 2026 | Article traitant de thèses en lien avec le sujet | 4 | 3 | ... |
| ... | ... | ... | ... | ... | ... |

Mais ce travail demande beaucoup de temps lorsqu'il est réalisé à la main, et le principe veut qu'il soit constamment mis à jour pour suivre les dernières actualités du sujet.
C'est pourquoi mon projet de stage visait à créer un outil simple à prendre en main, capable de réaliser cette tâche de façon automatique.

## Conception

L'outil prend la forme d'une application web pour que n'importe qui puisse l'utiliser. Il était important de créer des interfaces simples à utiliser, et de fournir une documentation assez exhaustive pour que le projet puisse continuer à être maintenu.

En outre, l'ensemble de l'architecture repose sur Docker, chaque conteneur jouant le rôle d'une couche de l'application.

<!-- PISTE : un schéma d'architecture (une boîte par conteneur, avec des flèches entre les couches) aiderait beaucoup la lecture ici. -->

>__UI/UX__ :
> La première couche est l'interface graphique, réalisée avec Vue.js et Vuetify, qui offre à l'utilisateur les moyens d'interagir avec l'outil.

>__API__ :
> La deuxième couche centralise les données et les opérations de l'outil grâce à des API (Application Programming Interface) dédiées aux différents services, toutes conçues selon le principe [RESTful](https://www.redhat.com/fr/topics/api/what-is-a-rest-api).

>__Base de données__ :
> Cette couche fait fonctionner la base de données orientée documents [_MongoDB_](https://www.mongodb.com/fr-fr/products/platform/atlas-database/features) pour les fichiers texte, PDF et CSV, et la base vectorielle [_Milvus_](https://milvus.io/fr) pour les embeddings du modèle, avec un cache [_Redis_](https://redis.io/solutions/caching/) pour chaque opération afin d'optimiser les temps de réponse.
> De cette façon, l'ensemble des données utiles au fonctionnement de l'outil est mis à disposition.

>__Moteur d'inférence (2)__ :
> Cette couche fait tourner un modèle génératif, appelé LLM (Large Language Model), sur une machine locale.
> Pour cela, l'outil utilise le projet open source [_llama.cpp_](https://github.com/ggml-org/llama.cpp).

>__Recherche + Sécurité__ :
> Enfin, les deux dernières couches se complètent : pour récupérer des informations sur le Web, l'application utilise [_SearXNG_](https://docs.searxng.org/),
> un méta-moteur de recherche qui permet d'anonymiser son propre trafic Internet tout en étant très modulable.
> J'y ai ajouté [_Caddy_](https://caddyserver.com/) qui, outre la mise en place simple d'un certificat TLS, permet de sécuriser les en-têtes des requêtes, de faciliter la mise en place de points d'entrée et fonctionne très bien avec Docker.


## Les difficultés rencontrées

1. D'abord, la mise en place du modèle pré-entraîné a été très difficile : il était à la fois capable de générer des réponses complètes à partir d'un contexte de base, mais aussi très sensible aux hallucinations du fait de sa taille (≈ 9 milliards de paramètres quantifiés sur 4 bits). Lors de mes tests, le modèle est même tombé dans une boucle où il ne cessait de répéter « nano-elephant ». Ce n'est qu'en cherchant l'origine du problème que j'ai compris qu'il partait de ce que j'avais saisi en entrée, à savoir « machine d'impression 3D », et qu'il avait (je pense) fait le lien avec l'œuvre [Fragile Giant](https://sentient.art/edition/fragile-giant).

   De cette expérience, j'ai retenu qu'il était important de sécuriser et de simplifier le plus possible le contexte d'utilisation d'un LLM. C'est pourquoi je me suis attelé à :
   - créer un contexte de discussion précis et simple, pour ne pas consommer trop de tokens ;
   - modifier le template [_Jinja_](https://palletsprojects.com/projects/jinja/) pour inclure davantage d'informations utiles et mettre en place des garde-fous ;
   - enrichir les embeddings d'entrée pour que le LLM comprenne mieux le contexte de discussion ;
   - traiter les embeddings par lots que l'on appelle _batches_ pour mieux découper le travail initial ;
   - mettre en place un [_RAG (Retrieval-Augmented Generation)_](https://aws.amazon.com/fr/what-is/retrieval-augmented-generation/) pour maximiser la cohérence des résultats ;
   - enfin, utiliser une grammaire [_GBNF_](https://github.com/ggml-org/llama.cpp/blob/master/grammars/README.md) pour formater toutes les réponses en JSON.

2. Une autre difficulté, liée à la précédente, a été de fournir au LLM des outils (_tools_) qu'il puisse utiliser. Cela impliquait la mise en place d'embeddings spécialisés, avec de nombreuses vérifications sur ce qui était demandé, afin de ne transmettre au LLM que les informations utiles à sa réponse.

3. Enfin, le plus difficile et le plus long a été de développer une API capable d'interagir avec les principaux points d'accès de llama.cpp malgré une documentation du système très complexe.

---
### Définition :
1. La __veille technologique__ est constituée d'un ensemble de techniques visant à organiser de façon systématique la collecte, l'analyse, la diffusion et l'exploitation des informations techniques utiles à la sauvegarde et à la croissance d'une entreprise. Elle se doit de prévenir et alerter tout responsable d'un changement, d'une nouveauté ou d'une innovation, qu'elle soit technique ou scientifique. Dès lors qu'elle peut modifier le paysage ou faire perdre / gagner un avantage économique, la veille devient critique et doit intervenir le plus tôt possible \[...\]. -- ([cf. source](https://liora.io/veille-technologique-definition)) par _Jérémy Robert_

2. L'__inférence__ d'un LLM est le processus consistant à utiliser un grand modèle de langage pré-entraîné pour générer des résultats à partir des entrées d'un utilisateur. Contrairement à l'entraînement, qui met à jour les poids du modèle, l'inférence est une opération de passe avant (forward pass) qui calcule le token suivant ou une séquence de tokens sur la base du prompt fourni. Ce processus se produit à chaque fois qu'un utilisateur interagit avec une application d'IA propulsée par un LLM \[...\]. -- ([cf. source](https://www.truefoundry.com/fr/blog/llm-inferencing)) par Abhishek Choudhary