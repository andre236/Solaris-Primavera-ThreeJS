# Solaris — Prototype Time & Memory Study

<div align="center">

**Um playground 3D experimental feito para medir o processo de desenvolvimento deste jogo.**

[![Three.js](https://img.shields.io/badge/Three.js-0.188-black?logo=threedotjs)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![PixiJS](https://img.shields.io/badge/PixiJS-8-e72264)](https://pixijs.com/)
[![Status](https://img.shields.io/badge/status-prototype-orange)](#)

</div>

## Por que este projeto existe?

Este projeto foi criado **exclusivamente para comparar quanto tempo leva desenvolver um jogo 3D simples e analisar quanto memória ele consome**.

Ele não representa um produto final nem uma arquitetura definitiva. É um registro prático de evolução: cada recurso adiciona contexto sobre complexidade de implementação, custo de assets, uso de memória, animação e interação.

O objetivo é transformar esse protótipo em dados úteis para estimar:

- quanto tempo uma feature leva para sair do conceito ao protótipo;
- quais sistemas ampliam mais a complexidade do projeto;
- quanto memória, CPU e assets são usados em diferentes cenas;
- quais decisões valem a refatoração em fases futuras.

## O que já existe

- cena 3D de primavera em GLB;
- personagem fazendeiro em GLB;
- movimento por clique;
- limites de navegação;
- animações de locomotion, plantio e rega;
- sistema experimental de plantação;
- amontoados de terra;
- crescimento de plantações em quatro etapas;
- vegetais da etapa final carregados do FBX `gameplay_vegetais.fbx`;
- balão de água acima das plantações;
- partículas de poeira e água;
- HUD de colheita;
- inventário de sementes;
- painel de Debug;
- animações ambientais como vento e respiração.

## Stack

- [Three.js](https://threejs.org/) para a cena, câmera, iluminação, GLB e animações;
- [Vite](https://vitejs.dev/) para desenvolvimento e build;
- [PixiJS](https://pixijs.com/) instalado no projeto, atualmente como parte do experimento inicial;
- JavaScript ES Modules;
- assets GLB, PNG e fontes locais.

> PixiJS e Three.js têm papéis diferentes neste projeto. Os modelos e a cena 3D atuais são renderizados pelo Three.js.

## Estrutura

```text
public/
  Assets/
    Animations/
    Fonts/
    HUD/
      Harvest/
    Models/
      Characters/
      Environment/
      Props/
    Textures/
src/
  main.js
  style.css
index.html
package.json
```

## Como executar

Pré-requisitos: Node.js e npm.

```bash
npm install
npm run dev
```

Build de produção:

```bash
npm run build
npm run preview
```

## Medindo desenvolvimento e consumo

O ciclo de crescimento começa após a animação de rega e possui quatro estados:

1. amontoado recém-regado;
2. broto pequeno;
3. planta maior;
4. vegetal final carregado do arquivo FBX.

A duração atual de cada intervalo é configurada em `GROWTH_STAGE_DURATION` no código.

Sugestão para manter o experimento comparável:

1. Registrar data/hora ao iniciar e finalizar cada feature.
2. Separar tempo de implementação, ajuste visual e correção de bugs.
3. Medir o tamanho de assets antes e depois.
4. Comparar bundle, tempo de carregamento e memória em DevTools.
5. Testar no mesmo dispositivo e navegador.
6. Anotar versão do navegador, resolução e hardware.

### Métricas úteis

- tempo real de implementação;
- tamanho dos arquivos em `public/Assets`;
- tamanho do bundle gerado;
- tempo até a primeira renderização;
- uso de memória JavaScript;
- uso de memória da GPU;
- quantidade de draw calls;
- triângulos renderizados;
- impacto ao adicionar modelos, texturas e animações.

## Observação

Este repositório é um experimento de engenharia e produtividade, não uma demonstração de otimização final. Algumas partes podem ser protótipos, áreas de Debug ou implementações que serão substituídas em uma arquitetura mais completa.
