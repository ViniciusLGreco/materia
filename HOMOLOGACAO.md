# MATERIA · Homologação da candidata 1.0.0

## Resultado

O build de GitHub Pages foi servido localmente exclusivamente sob `/materia/`. Os três motores abriram a cena, ajustaram os quatro controles, restauraram os valores, navegaram por âncoras e chegaram ao epílogo. O retorno a Glass foi exercitado, assim como a recuperação do ajuste anterior de Flux dentro da sessão. A ativação de movimento reduzido e a galeria sem JavaScript passaram nos percursos testados.

| Motor | Versão observada | Conteúdo estático | Percurso 3D |
|---|---|---|---|
| Chromium via Edge | 159.0.4402.72 | Passou | Passou |
| Firefox via Playwright | 162.0.1 | Passou | Passou |
| WebKit via Playwright | 27.2 | Passou | Passou |

WebKit automatizado representa o motor, sem homologar Safari ou iOS em dispositivo físico. A recuperação de contexto WebGL simulada já foi verificada na etapa anterior. O build não requisitou recursos externos nos percursos automatizados.

`npm test` passou com 15 testes, `npm run check` passou e `npm run build:pages` gerou a saída estática. O Vite mantém seu aviso sobre o tamanho do módulo 3D minificado, que carrega após a ação de abrir a cena.

## Carregamento inicial em laboratório

A meta de descoberta foi LCP de até 2,5 s em perfil móvel documentado. A reprodução utilizou Chromium no computador, viewport emulado de 390 × 844, DPR 2, CPU com limitação de 4×, rede simulada de 1,6 Mbps de download, 750 kbps de upload e 150 ms de latência. Cache desativado, cinco navegações, origem local.

| Aferição | Resultado |
|---|---|
| Cinco amostras | 660, 792, 684, 636 e 672 ms |
| Mediana | 672 ms |
| p75 amostral | 684 ms |
| Elemento de LCP | Pôster inicial |

O teste laboratorial atingiu a meta. A amostra local não estima p75 de campo. O perfil de qualidade conservador permanece.

## Revisão proporcional de segurança e licenças

- Inventário do pacote selecionado e pesquisa por padrões de credenciais, chaves privadas e caminhos absolutos de usuário sem correspondências. Nenhuma credencial é exigida pelo app. A aplicação usa HTML estático e estado em memória, sem contas, uploads ou chamadas externas obrigatórias.
- Three.js é a dependência direta de execução. A consulta npm limitada ao runtime não retornou avisos. A consulta da cadeia de compilação identificou cinco pacotes sinalizados, dois com nível alto e três moderado, relacionados a SVGO e ao processamento de seletores ou DOM via Astro. O fluxo de compilação processa fontes do projeto, sem conteúdo enviado por visitantes. O reparo automático sugeriu regressão de versão principal de Astro. Foi mantido o build conhecido e a pendência de manutenção da ferramenta. Nenhum resultado constitui certificação de segurança.
- As fontes são pilhas de sistema e não há binários tipográficos distribuídos. Símbolo, escultura, pôsteres e capturas são derivados do próprio projeto. Consulte [avisos de terceiros](docs/THIRD-PARTY.md) e [configuração prevista](docs/PUBLISHING.md).

## Estrutura

`src/` contém a exposição, coreografia e motor. `public/` contém pôsteres, símbolo, imagem social e avisos de terceiros. `tests/` contém verificações de geometria, UX e build. `docs/` apresenta o estudo de caso, acessibilidade, configuração de publicação e mídia otimizada. `entrega/` e `evidence/` são locais e ignorados, assim como dependências instaladas, artefatos e caches.

## Confirmação manual e liberação

O responsável pelo projeto confirmou a conclusão da avaliação artística e a realização dos testes manuais e aprovou a publicação da versão 1.0.0. Não foram informados dispositivos, métricas ou resultados individuais dessas verificações. A licença MIT foi aprovada, preservando os avisos de terceiros.

Os avisos da cadeia de build se aplicam à transformação de SVG, seletores CSS e árvores de documentos durante a compilação, e não ao processamento de dados de visitantes no site estático. O workflow deve compilar apenas fontes revisadas do projeto. A cadeia continua sujeita a manutenção, sem atualização forçada para esta versão.
