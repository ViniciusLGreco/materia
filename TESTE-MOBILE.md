# Glass e Flux · Verificação em celular físico

Use um telefone Android próprio, um cabo USB e o Chrome do computador. O roteiro pressupõe Android Platform Tools e depuração USB já disponíveis. Ele mantém a aplicação em loopback e encaminha somente a porta da bancada pelo cabo.

1. Na pasta MATERIA, execute `npm.cmd run dev -- --host 127.0.0.1 --port 4330` ou reutilize a bancada se já estiver aberta.
2. Conecte o telefone. Com apenas o telefone de teste conectado, confira `adb devices` e execute `adb reverse tcp:4330 tcp:4330`. Confirme a autorização de depuração somente em seu próprio telefone.
3. No Chrome do telefone, abra `http://127.0.0.1:4330/#glass`. Entre em **Explorar em 3D**. Registre modelo, versão do sistema e versão do navegador.
4. Em uma orientação fixa, selecione **Completa** e mova **Direção da luz** por cerca de 10 segundos. Repita em **Leve**, com direção e velocidade semelhantes. Observe a continuidade da faixa refratada e a resposta do ajuste. Registre travamentos, perda de contexto ou retorno ao pôster.
5. Para registrar dados, abra `chrome://inspect/#devices` no Chrome do computador, escolha **Inspect** na aba local do telefone e use **Performance** com *CPU throttling* e *network throttling* desligados. Grave um traço por modalidade durante o gesto e exporte os dois arquivos localmente. Na aba Console, leia apenas `({deviceDpr: devicePixelRatio, stage: JSON.parse(document.querySelector('#stage').dataset.stats)})` depois de cada gesto. Guarde DPR, largura e altura do buffer, triângulos e chamadas de desenho. Identifique a cadência na trilha **Frames** e o trabalho da thread principal na trilha **Main**. Só atribua tempos à GPU se o dispositivo expuser um contador de GPU válido.
6. Abra **Flux**. Em cada nível, mova **Torção da forma** por cerca de dez segundos. Registre resposta ao toque, legibilidade da abertura e contraste, além da cadência e da resolução do traço. Depois use **Ler o epílogo** e **Revisitar Glass**. Confirme que Glass volta a responder e retorne pelo histórico para conferir se a torção escolhida em Flux continua disponível.
7. Repita um ciclo após alguns minutos de uso normal. Se houver aquecimento, redução de cadência ou retorno ao pôster, registre só o comportamento observado e o modo ativo.
8. No fim, execute `adb reverse --remove tcp:4330` e desconecte o telefone.

| Capítulo / modalidade | DPR do dispositivo e DPR efetivo | Buffer W × H | Intervalo observado | Observações |
|---|---|---|---|---|
| Glass / Completa | | | | |
| Flux / Completa | | | | |
| Glass / Leve | | | | |
| Flux / Leve | | | | |

Sem acesso ao aparelho nesta etapa, o modo automático inicia em Leve para viewport de até 840 px ou DPR de pelo menos 1,5. A opção Completa permanece disponível para comparação.



