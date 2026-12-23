# MATERIA · Câmara de Incidência

## Identidade

MATERIA é uma exposição sobre a reação de uma mesma forma à luz. A abertura assimétrica e a dobra permanecem reconhecíveis nas quatro peças. O símbolo reproduz esse contorno com dois traços fechados e uma ligação diagonal na região da dobra. Na assinatura, o símbolo em cobre acompanha o nome em versais serifadas e espacejadas. Usar o SVG vetorial em public/materia-mark.svg, também como favicon.

A composição aproxima texto de parede e peça de galeria. No desktop, o título ocupa a margem esquerda e o objeto, o campo à direita. No celular, a leitura passa do título ao índice, à imagem e ao texto do material. Os números 01–04 pertencem ao índice e à legenda da peça. A luz da cena e a forma são os elementos de maior contraste no campo de exposição.

## Tokens em src/editorial.css

| Papel | Token | Valor |
|---|---|---|
| Fundo editorial | ground | #141210 |
| Campo da cena | chamber | #1A1616 |
| Estado selecionado e hover | surface | #241E1B |
| Texto principal | ivory | #F0E6D8 |
| Texto secundário | muted | #BDB0A3 |
| Ação, capítulos e símbolo | copper | #DCA383 |
| Foco e realce | focus | #FFD4AE |
| Divisórias de composição | line | #514338 |
| Contorno de interação | control | #8F7665 |

Grafite domina, marfim sustenta a leitura e cobre sinaliza navegação e foco editorial. A proporção é avaliada pela hierarquia percebida. Existe um único tema escuro. O cobre dos controles é distinto dos valores materiais usados no render.

| Tipografia | Uso |
|---|---|
| Georgia, Times New Roman, serif | Nome, títulos e índice editorial. H1 de 52 a 124 px. H2 de 44 a 86 px. |
| system-ui, sans-serif | Texto corrido e controles. Corpo de 16 px com entrelinha de 1,6. |
| Consolas, ui-monospace, monospace | Legendas, numeração e informação editorial curta. Normalmente 12 px. |

Usar o ritmo de 4/8 px para ajustes locais. O espaçamento estrutural usa margens fluidas de 16 a 60 px e respiros próprios entre abertura, legenda, índice e leitura. Limitar a introdução a 39 caracteres médios por linha e a descrição a 42. A cena mantém relação de aspecto 9:7, comum aos pôsteres e à vista ao vivo.

## Composição responsiva

- **1440 px** · Abertura em duas colunas. Índice de quatro entradas abaixo da cena. Texto da peça e controles lado a lado.
- **768 px** · Abertura, índice, cena e leitura em uma coluna. Entradas do índice na horizontal.
- **360 px** · Índice com número acima do nome. Ações adicionais podem quebrar linha. Botões de passo permanecem junto ao slider.
- Até 840 px, a hierarquia passa à coluna única. Sem JavaScript, os capítulos aparecem como uma galeria de imagens e textos, em duas colunas quando há espaço.

## Componentes e estados

| Componente | Interação e estados |
|---|---|
| Assinatura | Link para início com nome acessível. O símbolo decorativo tem alt vazio. |
| Índice | Links e âncoras nativos. Com JS, o capítulo atual recebe sublinhado, linha inferior e aria-current. As setas do navegador restauram o capítulo. |
| Painel de cena | Pôster inicial, canvas em 3D, pôster na saída e na falha. A legenda identifica a peça e o estágio mantém as mesmas dimensões. |
| Abrir 3D | Botão em cobre com texto grafite. Tem estado de preparação, recuperação e retorno à vista estática. Erros ficam próximos do acionador e são anunciados na região de status. |
| Ajuste | Slider nativo com rótulo por capítulo, botões de passo e restauração. Setas ajustam um ponto e os botões ajustam cinco. Valores ficam disponíveis ao trocar de capítulo. |
| Qualidade | Select nativo com Automática, Completa e Leve. O estado leve automático é anunciado. |
| Foco | Contorno de 2 px com afastamento de 3 px. O primeiro Tab expõe o atalho para a exposição. Abrir a cena move o foco para o ajuste e fechá-la retorna ao acionador. Na perda de contexto com foco nos ajustes, o índice recebe o foco. |

Os alvos de controle adotam no mínimo 44 px de altura. O contraste calculado sobre o fundo editorial é de 15,14:1 para marfim, 8,81:1 para texto secundário, 8,55:1 para cobre e 13,60:1 para foco. O contorno funcional sobre a superfície elevada mede 3,88:1. A divisória de composição tem papel exclusivamente visual.

## Movimento e linguagem

O índice atualiza âncora e texto imediatamente. O campo da cena faz uma passagem de opacidade de 240 ms sem deslocar a câmera. Seleções sucessivas cancelam a transição anterior. Hover e cor respondem em 140 ms. A preferência por movimento reduzido remove ambas as transições. Ajustes da escultura respondem de imediato em qualquer configuração. Não há animação em repouso.

Os verbos dos controles identificam uma ação concreta. A descrição de cada peça informa qual efeito observar e o que muda ao manipular o controle. A navegação mantém os nomes Glass, Alloy, Obsidian e Flux em inglês. O texto curatorial está em português.


## Interações dos materiais · Etapa 05

O rótulo do slider nomeia a propriedade manipulada. O valor visível combina uma leitura descritiva com a posição de 0 a 100%. O mesmo texto é oferecido como aria-valuetext, com uma única fonte para a leitura visual e por tecnologia assistiva. As setas, Home e End continuam nativos. Os botões de passo de cinco pontos e Restaurar ajuste oferecem alternativas ao arraste.

| Material | Controle | Ajuste restaurado |
|---|---|---|
| Glass | Direção da luz | Em diagonal, 50% |
| Alloy | Rugosidade do metal | Semipolido, 38% |
| Obsidian | Ângulo da luz rasante | Incidência oblíqua, 50% |
| Flux | Torção da forma | Forma original, 0% |

A resposta acompanha o gesto no próximo quadro disponível. Movimento reduzido mantém essa resposta direta, sem interpolação temporal do controle ou deslocamento automático de câmera. Os porcentuais representam a posição do controle, não uma unidade de material ou medida em graus.

## Motion System · Etapa 06

Esta seção atualiza o comportamento de navegação descrito na seção anterior. O índice, o histórico e as âncoras continuam sendo as entradas da narrativa. O conteúdo ativo, o rótulo, o valor do controle e o estado aria-current mudam de imediato. A rolagem permanece nativa.

| Evento | Duração | Curva e propriedade |
|---|---:|---|
| Glass para Alloy | 260 ms | Smoothstep na posição da câmera e na exposição. Pequeno vale de luz. |
| Alloy para Obsidian | 300 ms | Smoothstep na posição e na exposição. Vale de luz mais marcado. |
| Obsidian para Flux e demais saltos | 280 ms | Smoothstep na câmera e na exposição. Corte imediato do material. |
| Flux para epílogo | 320 ms | Smoothstep na câmera, exposição e peso Flux até a forma original. |
| Troca de pôster com JS | Duração do corte | Opacidade de 0,78 a 1, com cubic-bezier(.2,.7,.25,1). |
| Hover dos controles | 140 ms | Cor e fundo com cubic-bezier(.2,.7,.25,1). |
| Ajuste direto, foco e troca de texto | Imediato | O próximo RAF consome o valor mais recente. |

A abertura permanece no mesmo ponto de mira. A seleção corta diretamente para o novo material, sem compor dois renders. Em interrupções, o novo movimento parte do plano efetivamente desenhado. O epílogo retorna visualmente Flux à origem e conserva o ajuste do visitante para uma revisita ao capítulo. Navegação a partir de um link no texto foca o próximo título, com preventScroll e sem deslocamento automático.

Com prefers-reduced-motion ativo, câmera, exposição, pôster e pose final mudam em corte imediato. Se a preferência mudar durante um corte, o plano final substitui a animação em andamento. Navegação fora da viewport e página oculta não iniciam desenho contínuo. Se a cena ou o contexto se encerrarem, a transição pendente é cancelada.

[Storyboard final](STORYBOARD.md)

## Refinamento e revisão · Etapa 07

O acionador Explorar em 3D pertence ao prólogo. Só aparece com JavaScript e mantém o foco recuperável quando o WebGL falha. No estado ativo, o slider recebe foco. A saída da vista interativa devolve o foco ao acionador. Em coluna única, o painel de ajuste precede a leitura do capítulo e vem logo após a peça. Em duas colunas, ações à direita e leitura à esquerda. O texto e o epílogo continuam nas âncoras originais.

O índice atualiza uma região polite com o capítulo selecionado. Links que avançam a leitura focam o próximo título, evitando uma segunda mensagem do índice. O atalho tem alvo de foco explícito. A assinatura do rodapé pode quebrar em linhas antes do link de retorno. São mantidos o contorno visível de 2 px, os alvos principais de 44 px e o tema grafite.

Os pôsteres têm variantes WebP de 480 e 960 px com seleção pelo tamanho e DPR disponíveis. Em Obsidian, o fundo fixo isola visualmente a resposta das facetas, preservando o contraste e a direção de luz do capítulo.
