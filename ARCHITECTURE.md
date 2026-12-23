# MATERIA · Arquitetura gráfica

A bancada é uma aplicação Astro estática. O HTML entrega índice, descrições e pôsteres. Ao abrir a cena, o controlador importa Three.js e monta o renderer no único canvas da página. A opção de voltar à vista estática continua disponível após a abertura.

## Versões verificadas

| Tecnologia | Versão efetivamente instalada | Papel |
|---|---|---|
| Node.js | 26.13.0 | Ambiente da prova e testes nativos TypeScript |
| Astro | 7.5.3 | HTML estático e empacotamento dos módulos |
| TypeScript | 7.1.2 | Checagem do controlador e dos módulos gráficos |
| Three.js e @types/three | 0.188.0 | WebGL 2, geometria indexada, iluminação e materiais |

As releases estáveis foram conferidas no [registro do Astro](https://registry.npmjs.org/astro/latest), nas releases oficiais de [TypeScript](https://github.com/microsoft/TypeScript/releases/tag/v7.1.2) e [Three.js](https://github.com/mrdoob/three.js/releases/tag/r188). O lockfile registra a resolução reproduzível. A instalação, o build, o TypeScript e a abertura da cena confirmam a combinação no Node usado. O renderer exige WebGL 2. A interface usa HTML e CSS nativos e a geração da malha dispensa assets 3D externos. [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html)

## Diretórios e responsabilidades

```text
materia-lab/
  src/
    pages/index.astro   HTML, estilos e fallback
    chapters.ts        nomes, controles e ajustes iniciais
    lab.ts             estado da interface, foco e ciclo de vida
    geometry.ts        curva, seção e pose Flux
    materials.ts       quatro superfícies
    scene.ts           renderer, câmera, rig, ambiente e descarte
    quality.ts         regra de redução automática
  public/posters/      quatro ilustrações estáticas
  tests/              testes de geometria, qualidade e navegação
  evidence/           capturas e resultados brutos
```

O DOM é a superfície de interação. O controlador possui capítulo, valores e modo de qualidade. A cena recebe capítulo, valor e nível de custo e desenha um quadro. Resize, input e retorno à visibilidade coalescem em um único RAF pendente. IntersectionObserver e visibilitychange impedem renderização de cena oculta. A bancada aplica alterações instantâneas, inclusive sob movimento reduzido.

A cena possui renderer, dois níveis de malha, quatro materiais, fundo e alvo PMREM. A geometria e os materiais temporários do estúdio são liberados assim que o alvo fica pronto. Ao retornar à imagem, sair da página ou perder o contexto, o controlador cancela o RAF e descarta os recursos da cena. Após webglcontextrestored, a ação de reabertura cria os recursos novamente no mesmo canvas. A página conserva conteúdo e valores durante a recuperação.

A modalidade leve reduz as seções da curva de 144 para 72 e limita DPR a 1, contra 1,75 na completa. O lado do buffer de transmissão usa fator 0,42 na leve e 1 na completa. O modo automático reduz custo depois de quatro solicitações consecutivas com latência do agendamento até o retorno de draw acima de 28 ms. A medida inclui a espera por RAF e pode ser afetada pelo navegador. A política oferece seleção manual e não promove automaticamente durante a sessão.

## Geometria procedural · formulação inicial

Para t e a em [0, 2π), defina

```text
r(t) = 1 + 0,19 cos(3t + 0,5) + 0,13 sen(t)
C(t) = (1,27 r cos(t), 1,11 r sen(t), 0,24 sen(2t + 0,4))
T(t) = normalize(C(t + 0,001) - C(t - 0,001))
R(t) = normalize(Ty, -Tx, 0)
B(t) = normalize(T × R)
S(u) = sgn(u) |u|^0,52
x(a) = 0,105 S(cos(a))
y(t,a) = (0,34 + 0,08 sen(t - 0,8)) S(sen(a))
θ(t) = 0,72 + 0,52 sen(t + 0,25) + 0,89 exp(19(cos(t - 1,05) - 1))
V(t,a,θ) = C + (x cos(θ) - y sen(θ)) R + (x sen(θ) + y cos(θ)) B
```

O terceiro termo de θ concentra a dobra em torno de t=1,05. A abertura assimétrica nasce de r(t) e a seção superelíptica produz uma fita espessa, com faces mais largas que as arestas. Amostram-se 16 vértices por seção. Os índices conectam vizinhos com aritmética modular nos dois eixos e dois triângulos por célula, sem duplicar a última seção. As normais são geradas a partir das faces. Flux interpola posições e normais até a pose θ′(t) = θ(t) + 0,86 sen(t + 0,45), mantendo os mesmos índices. [BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html)

## Limites e decisão para a etapa seguinte

Manter Astro estático e Three.js puro preserva o controle do ciclo de vida e limita dependências. A prioridade antes da produção editorial é validar transmissão e qualidade adaptativa em GPU física. Se a transmissão comprometer o orçamento do modo leve, usar vidro estilizado a partir de reflexos de borda e iluminação de fundo. Se facetas produzirem padrões regulares demais, agrupar superfícies em facetas autorais maiores. Confirmar também interseções da pose Flux nos extremos e substituir os SVGs da prova por pôsteres renderizados da direção final.


## Consolidação da Etapa 04

A construção da malha continua procedural. A Etapa 04 mantém o percurso C e o ângulo base θ da formulação inicial. No perfil de seção, o expoente de S passa a 0,56, a espessura usa 0,105(1 + 0,06 cos(t + 0,45)) e a largura soma 0,017 vezes a função localizada de dobra. A amplitude do alvo Flux passa a 0,73. A alternância da diagonal das células reduz a direção preferencial da tesselação. A topologia periódica continua compartilhando os vértices da costura.

| Detalhe | Fita suave | Obsidian dedicado | Limite de DPR | Alvo de transmissão de Glass |
|---|---:|---:|---:|---:|
| Completa | 144 × 16 | 54 × 16 | 1,75 | 100% |
| Leve | 72 × 16 | 36 × 16 | 1,00 | 42% por eixo |

Obsidian redistribui as seções com dois termos senoidais determinísticos e usa a mesma curva, abertura e perfil. O acabamento plano recebe menos facetas e espaçamento irregular. As duas geometrias de pedra dispensam os buffers de pose Flux. As fitas suaves carregam normais de origem e destino, calculadas pelo produto vetorial das diferenças centrais nos dois eixos periódicos. O método mantém as normais independentes da direção das diagonais.

studio.ts prepara o ambiente de reflexão, liberando os objetos temporários. scene.ts monta câmera, luzes, fundo Glass, materiais e níveis no renderer. Cada sessão reaproveita as quatro geometrias e o ambiente entre capítulos. Na troca entre malhas com e sem morph, as influências são reconstruídas. O descarte da cena é idempotente. lab.ts invalida uma inicialização async ao fechar, ocultar a página pelo ciclo de navegação ou perder o contexto, impedindo remontagem tardia. A perda de contexto continua oferecendo pôster, e a reabertura restaura a cena após recuperação do WebGL.

Automática inicia Leve em viewport até 840 px ou DPR de pelo menos 1,5. Em vista ampla de DPR baixo, inicia Completa e preserva a política de reduzir após quatro solicitações lentas consecutivas acima de 28 ms. A escolha manual permite comparar os dois níveis. Enquanto a cena está em repouso ou fora da área visível, não há desenhos recorrentes.

Consulte [a homologação](HOMOLOGACAO.md) e [o procedimento de celular físico](TESTE-MOBILE.md).


## Resposta dos materiais · Etapa 05

chapters.ts define rótulos, limites, valores iniciais e representação compreensível dos ajustes. response.ts converte o valor limitado em parâmetros puros de cena. scene.ts aplica o resultado a objetos existentes. O agendamento consolida múltiplos eventos de input no próximo RAF, e o loop cessa após o último ajuste.

- **Glass** conserva transmissão 0,94, IOR 1,48, espessura 0,42 e a referência fixa. O controle muda o azimute da luz e gira o ambiente de reflexão pré-filtrado. A rotação atualiza uniforms e não gera outro PMREM.
- **Alloy** interpola rugosidade de 0,065 a 0,620, com luz, cor, metalicidade e orientação do ambiente fixas no capítulo.
- **Obsidian** move a luz de incidência por um arco de 3,6 radianos, com preenchimento neutro constante restrito ao capítulo. A malha facetada da Etapa 04 permanece.
- **Flux** interpola o peso dos morph targets de posição e normal de 0 a 1. Restaurar retorna a 0, posição original. A geometria e os limites verificados na Etapa 04 permanecem.
- **Alternativa condicionada para Glass.** Caso o teste físico móvel indique impacto perceptível mesmo no nível Leve, avaliar um material translúcido estilizado de borda clara, junto da faixa fixa. Isso exige uma comparação visual e de cadência antes de substituir a transmissão existente.

O plano atrás de Glass usa material de cor fixa na intensidade de fundo aprovada, independente da luz ajustável. A faixa continua opaca, na posição original, e incluída no passe de transmissão. [MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) · [DirectionalLight](https://threejs.org/docs/pages/DirectionalLight.html)

## Coreografia editorial · Etapa 06

choreography.ts descreve cinco planos, a janela temporal do corte e a interpolação pura. lab.ts mantém o destino editorial e o último plano efetivamente desenhado. scene.ts recebe posição e exposição opcionais sem criar recursos. O material muda imediatamente, e a abertura preserva o alvo da câmera. O mesmo RAF usado para os ajustes continua somente durante o corte. Em repouso, fora da área visível ou sem WebGL, o conteúdo e o índice permanecem disponíveis.

O epílogo reutiliza Flux, com pose de encerramento independente do ajuste armazenado. Em acesso direto, mostra a forma original. A rota por fragmento mantém links, histórico e fallback HTML.

