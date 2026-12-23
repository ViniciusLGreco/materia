# MATERIA — The Art of Surface

[English](README.en.md) · [Demonstração pública](https://viniciuslgreco.github.io/materia/)

![Prólogo da Câmara de Incidência com a escultura em vidro](docs/media/prologo.webp)

**Câmara de Incidência** é uma exposição digital interativa. Uma fita procedural com abertura assimétrica atravessa quatro estudos de superfície. A forma oferece um ponto de comparação quando a luz atravessa o vidro, se espalha sobre o metal ou encontra as facetas da obsidiana.

| Capítulo | Experimento |
|---|---|
| Glass | Vire a luz e observe a faixa de referência através da dobra. |
| Alloy | Mude a rugosidade do polido ao satinado e acompanhe o alargamento do reflexo. |
| Obsidian | Altere a incidência rasante para revelar arestas e facetas. |
| Flux | Torça a fita e restaure o contorno original. |

[Glass](docs/media/glass.webp) · [Alloy](docs/media/alloy.webp) · [Obsidian](docs/media/obsidian.webp) · [Flux](docs/media/flux.webp) · [Vista móvel emulada](docs/media/mobile-flux.webp) · [Demonstração](docs/media/demo.webm)

## Direção artística e Creative Development

A direção combina tipografia editorial, grafite, marfim e cobre com uma escultura criada em Three.js. Um canvas WebGL 2 compartilha câmera, luz e ambiente entre os capítulos. O motion design corta entre materiais e reposiciona a câmera em torno da abertura. O rendering é sob demanda. Telas compactas e DPR alto iniciam em qualidade Leve.

A página oferece navegação nativa, foco visível, ajustes por teclado e toque, movimento reduzido e pôsteres estáticos. O conteúdo é entregue em HTML, e o módulo 3D carrega ao solicitar a cena. A hospedagem serve arquivos estáticos.

## Executar localmente

Use Node.js 26, a versão usada na homologação, e npm.

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Astro. Para validar o projeto e construir a versão de produção:

```sh
npm test
npm run check
npm run build
npm run preview
```

Para repetir a homologação em subdiretório, use `npx playwright install firefox webkit`, tenha Microsoft Edge disponível e execute `npm run build:pages` seguido de `npm run test:release`. O runner serve o build em loopback e registra resultados localmente.

[Design System](DESIGN.md) · [Arquitetura](ARCHITECTURE.md) · [Storyboard](STORYBOARD.md) · [Estudo de caso](docs/CASE-STUDY.md) · [Acessibilidade](docs/ACCESSIBILITY.md) · [Preparação para GitHub Pages](docs/PUBLISHING.md)

Versão **1.0.0**, sob [licença MIT](LICENSE).
