# MATERIA · Verificação de acessibilidade

Referência para critérios aplicáveis: [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

| Verificação | Evidência |
|---|---|
| Refluxo | Playwright mediu conteúdo com a mesma largura da viewport em 320, 360, 390, 768, 1024 e 1440 px. A galeria contém as composições desktop, móveis e estática. |
| Contraste de texto | Cálculo por luminância sRGB dos tokens retidos. Marfim/fundo 15,14:1, texto secundário/fundo 8,81:1, cobre/fundo 8,55:1 e marfim/superfície elevada 13,33:1. |
| Contraste funcional | Contorno de controle/superfície elevada 3,88:1. O foco usa dois pixels em marfim quente, 13,60:1 sobre o fundo e 11,97:1 sobre a superfície elevada. Divisórias decorativas não foram avaliadas como contornos funcionais. |
| Teclado e foco | Percurso verificado a 320 px com Tab e Enter pelo atalho, CTA, slider, botões de passo, restauração, seletor de qualidade, saída e índice. O CTA estava inteiramente visível no foco em teste. O zoom convencional do leitor não substitui a checagem de refluxo. |
| Nomes e valores | O teste consultou o slider pelo nome Direção da luz e verificou valor textual até 100%, ajuste de cinco pontos e retorno a 50%. A escolha do índice atualiza aria-current e texto da região aria-live. |
| Alvos | O índice foi medido nas seis larguras acima do mínimo de 24 × 24 px e com pelo menos 44 px de altura. Botões de passo têm 44 × 44 px por estilo. |
| Movimento e alternativas | O percurso de revisitação foi testado com e sem preferência por movimento reduzido. Sem JavaScript ficaram disponíveis os quatro artigos, seus pôsteres e o epílogo. Sem WebGL, a imagem continuou visível. A perda simulada de contexto voltou à imagem e a cena foi reaberta após restaurar. |

O executável do Narrador existe no Windows. A sessão de controle da interface nativa não iniciou neste ambiente, e NVDA não foi localizado nos caminhos padrão checados. A conferência de anúncio por escuta em leitor de tela fica pendente. Os testes de papel, rótulo, foco e região viva no navegador são evidências de implementação e não equivalem a uma homologação integral WCAG.

[Homologação e limitações](HOMOLOGACAO.md)


