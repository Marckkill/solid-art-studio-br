# Solid Art Studio BR — SolidCalculator

**🔗 App no ar: https://marckkill.github.io/solid-art-studio-br/**

Calculadora avançada de **custos de impressão 3D FDM**. Faça upload de vários `.stl` de uma vez,
veja cada modelo num visualizador 3D e receba um **orçamento detalhado por peça e do projeto inteiro**:
tempo, peso (peça + suportes), material, energia, desgaste de máquina e margem de lucro.

Os presets padrão são baseados nos **perfis oficiais do Bambu Studio** (impressora, qualidade e
filamento) — todos editáveis.

## Como funciona

- **100% no navegador.** Parsing do STL, geometria (volume, bounding box), heurística de suportes e
  todo o cálculo de custo rodam num **Web Worker** — seus arquivos nunca saem do seu computador.
- **Motor plugável.** A heurística fica atrás de uma interface `Estimator`; um backend com slicer real
  (CuraEngine/PrusaSlicer) pode ser adicionado depois sem reescrever a UI.

## Rodando

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes do núcleo (geometria + suportes + custo + integração)
npm run build      # build de produção (estático)
```

## Estrutura

```
src/
  geometry/    parser STL próprio (bin+ASCII), volume assinado, bbox, área, watertight
  engine/
    support/   heurística de overhang (60° da vertical = 30° Bambu) + projeção base/surface (BVH)
    estimator/ motor de custo/tempo puro (HeuristicEstimator)
  constants/   presets Bambu: printers, qualityPresets, filaments, supportDefaults
  workers/     Web Worker + pool + protocolo tipado
  store/       zustand + registry de geometria (não reativo) + seletores de custo
  components/  upload, visualizador (R3F/three), configurações, resultados/exportação
```

## Modelo de estimativa (resumo)

- **Volume**: soma de tetraedros assinados `|Σ v0·(v1×v2)/6|`, sinalizado como aproximado se a malha
  não for estanque.
- **Material efetivo**: casca (`área × paredes × largura`) + top/bottom sólidos + infill do interior,
  com teto no volume sólido.
- **Overhang**: `normal.z < -sin(ângulo_da_vertical)`. Default **60° da vertical = 30° da horizontal**
  (padrão Bambu). Suportes vêm em **Auto** (ligam só quando há overhang).
- **Tempo** (mini-modelo de fatiamento): comprimento de caminho de **parede** (lento) + **infill/sólido**
  (rápido), cada um ÷ velocidade efetiva, + **overhead por camada × nº de camadas**, com o *Max Volumetric
  Speed* do filamento como teto físico. Captura "detalhado/alto = lento" (miniaturas são dominadas por
  parede). As velocidades são **efetivas médias** (bem abaixo do nominal por causa da aceleração) — calibre
  o multiplicador contra seu slicer. Alvo = *model printing time* (não inclui preparo/timelapse).
- **Custos**: material + energia (`W/1000 × h × tarifa`) + máquina (`R$/h × h`), com margem sobre o
  subtotal.

> ⚠️ São **estimativas heurísticas** (sem fatiar de verdade): tempo pode variar ~15–30% e o volume de
> suporte tende a superestimar. Ótimo para orçar; não substitui um slicer.

## Presets Bambu Studio

Impressoras (potência média de impressão), qualidade (alturas 0.08–0.28mm, 2 paredes, top 5 / bottom 3,
15% grid) e filamentos (PLA Basic, PETG Basic/HF, ABS, TPU 95A) vêm dos perfis oficiais do Bambu Studio.
Impressora padrão: **Bambu Lab A1**. Preços são hints em USD — troque a moeda e os valores conforme sua
região.
