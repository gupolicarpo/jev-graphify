# Compatibilidade verificada — 0.7.0 (histórico desde a 0.1.1)

Data: 12/11/2026. Ambiente: Windows x64, Node.js 24.19.0, npm 11.17.0, CPython 3.13.15. Todos os dados usados foram fictícios. Nenhuma chamada real paga a Jev ou LLM foi feita.

| Parte | O que foi executado | Resultado e limite |
|---|---|---|
| Núcleo e CLI | 24 testes locais de busca, contexto, Jev simulado e MCP | Aprovados; não prova qualidade de seleção Jev real |
| Graphify 0.9.107 | Geração real de AST, atualização, remoção de nós, sem alteração e falha de subprocesso | Aprovado; código local, sem LLM e sem comunidades |
| Demonstração | Teste Python real falha, regra recuperada, executor programado corrige, mesmo teste passa | Aprovada; revisão, Jev e executor simulados |
| MCP SDK 2.4.0 | Cliente real via stdio lista/chama ferramentas, valida isolamento e erro de entrada | Aprovado; processo local de teste, não sessão de agente comercial |
| MCP legado | Handshake, listagem e chamada no protocolo 2025-11-25 | Aprovado; teste direto do protocolo |
| Pacote portátil | plugin.json e mcp.json contra schemas oficiais Agent Plugins 1.0.0 | Válidos; não houve instalação no host |
| Codex | CLI local 0.167.0-alpha.3.2 identificada; exemplo TOML analisado; manifestos conforme docs oficiais | Não houve sessão real usando a skill/MCP nem instalação do plugin |
| Claude Code | Sessão real não interativa em 19/11/2026 (Claude Code 2.1.325, Windows), MCP carregado pelo `.mcp.json` do projeto: `memory_recall` e `note_capture` usados pelo agente (ver 0.6.0) | `claude plugin validate` e instalação como plugin não executados |
| Linux (0.1.1) | ZIP extraído, npm ci, venv Python 3.13.18, Node 22.23.4: 27 testes, Graphify real e demonstração | Aprovado; macOS não verificado |
| Validador do Claude Code (0.1.1) | `claude plugin validate` 2.1.322 | Aprovado; aviso apenas de ícone ausente (só importa para catálogo) |
| Jev HTTP | Contrato público comparado e respostas/erros/cancelamento simulados | Sem validação com conta real; qualidade, custo e latência não medidos |
| Instalação limpa | ZIP extraído em pasta nova, npm ci, novo ambiente Python, testes e demonstração | Evidência resumida em validation-summary.json |

A suíte inclui busca no corpo dos textos, percurso de grafo, fontes/versionamento, índice desatualizado, adulteração de snapshot, índice copiado entre projetos, travessia de diretórios, junction, limite de arquivo, nenhuma chamada sem habilitação, confiança insuficiente, escolha inválida, JSON inválido, limite de resposta, timeout, cancelamento e evidência inventada.

O fluxo de recuperação foi ensaiado com dados fictícios e executor programado. Uma sessão real ainda precisa confirmar: descoberta/uso das skills; carregamento dos manifestos; herança e expansão de variáveis; permissões efetivas do host; ida/volta ao mesmo executor e aplicação dos testes originais. O modelo principal permanece definido pelo host.

A atualização é explícita. Não há watcher, instalação automática de Graphify, promoção automática de aprendizados, retomada automática de chats, execução de comandos vindos de memórias, leitura universal de formatos nem promessa de economia. A lista de fontes é a autorização de indexação, não uma autorização de enviar conteúdo a Jev.

`npm audit` no ambiente verificado informou zero vulnerabilidades conhecidas nas 14 dependências npm, na data do teste. Não foi feita auditoria de vulnerabilidades das bibliotecas Python; isso não é garantia de ausência de falhas. As versões estão fixadas para permitir reprodução.

Os logs de trabalho com caminhos locais ficam fora do ZIP. O resumo distribuído guarda somente versões, comandos genéricos, resultados e contagens.

## Mudanças na 0.1.1

- Busca tolera variações da mesma palavra (prefixo comum de pelo menos 5 letras): "arredondar" encontra "arredondamento"; "fatura" encontra "faturas".
- Iniciador de plugin usa a pasta atual quando o host não repassa `JEV_GRAPHIFY_PROJECT`/`CLAUDE_PROJECT_DIR`.
- Falha do Graphify informa o motivo real (Python ausente, pacote ausente, tempo esgotado ou final do erro).
- Sem `JEV_GRAPHIFY_PYTHON`, usa `python3` fora do Windows.
- Três testes novos cobrem essas mudanças (27 no total). Uma sessão real de agente no Codex/Claude Code continua pendente.

## Mudanças na 0.1.2

- Busca: o bônus de grafo conta uma vez por arquivo, não por símbolo; um arquivo de código com muitos nós não passa mais na frente de um documento só pelo tamanho.
- `memory_recover` com várias consultas guarda o melhor score de cada referência e reordena a lista antes do corte.
- Sem `JEV_GRAPHIFY_PYTHON`, usa o ambiente `.venv-graphify` da pasta do plugin, se existir, antes do Python do sistema.
- A trava de atualização guarda o PID e é assumida quando o processo dono já terminou ou depois de 3 minutos; não é mais preciso apagá-la à mão.
- Erros de fonte dizem qual caminho falhou; arquivo que não está em UTF-8 tem mensagem própria.
- A versão do servidor MCP e o nome do ZIP vêm de `package.json`; um teste confere os manifestos.
- Testes: o servidor fecha antes da limpeza da pasta temporária (na 0.1.1 um teste falhava com EBUSY no Windows e o `npm test` não terminava) e `npm test` usa `--test-force-exit`. Seis testes novos (33 no total).
- A 0.1.2 não foi empacotada em ZIP; as mudanças acima seguem na 0.2.0. Verificado na 0.1.2 apenas em Windows x64 (Node 24.19.0, CPython 3.13.15): suíte, Graphify real e demonstração. As verificações de Linux, do validador do Claude Code e da instalação limpa a partir do ZIP são da 0.1.1 e não foram repetidas.

## Mudanças na 0.2.0

- **Jev ligado quando há chave.** Com `JEV_API_KEY` no ambiente o Jev é usado; `--no-jev` desliga. `--allow-paid-jev` continua aceito e não faz nada. Atenção: quem já tinha a chave no ambiente e não usava `--allow-paid-jev` passa a fazer chamadas pagas.
- **Skills sob demanda.** Nova ferramenta `skill_find` (7 ferramentas no total) e comando `skill` no CLI: acha a skill certa num catálogo de skills desligadas (`--skills-dir` ou `JEV_GRAPHIFY_SKILLS_DIR`, mais as skills listadas no projeto) e devolve o texto dela. Segue a receita "skill suggestion" publicada pela TypeSafe, em duas requisições; os limiares são os da receita e não foram calibrados aqui.
- **Cliente Jev.** Perguntas `choice` e `noul`, até duas novas tentativas em 429/529, resposta limitada a 256 KiB. O núcleo não lê mais a chave do ambiente; só os pontos de entrada.
- **Privacidade.** Limpeza de trechos com cara de segredo antes do envio e registro de cada requisição, sem conteúdo, em `.jev-graphify/sent.jsonl`. `skill_find`, `jev_route` e `memory_recover` deixaram de ser anunciadas como somente leitura porque gravam esse registro.
- Verificado na 0.2.0 apenas em Windows x64 (Node 24.19.0, CPython 3.13.15): 53 testes, Graphify real e demonstração. Os testes automáticos usam um Jev simulado. A busca de skill foi conferida uma vez com o serviço real (`jev-latest`, 12/11/2026), com dados fictícios: catálogo de 24 skills e 18 pedidos (15 com uma skill certa, 3 sem nenhuma). Resultado: 18 de 18, contra 11 de 18 da busca local; 33 requisições, 33.051 tokens de entrada (cerca de US$ 0,0014) e 0,4 s em média por busca. É uma execução só, com casos escritos por quem fez o teste e mais fáceis que o uso real; não é uma medida de acerto em produção. `jev_route` e `memory_recover` não foram exercitados com o serviço real.

## Mudanças na 0.3.0

- **Lembrar com teto de tokens.** Nova ferramenta `memory_recall` (8 ferramentas no total) e comando `recall` no CLI: devolve só os trechos de memória e do projeto que servem à tarefa, dentro de um teto de tokens. Lê as memórias em Markdown do Claude Code para o projeto (encontradas sozinhas; `--no-auto-memory` desliga), outras pastas indicadas por `--memory-dir`/`JEV_GRAPHIFY_MEMORY_DIRS` e as fontes do projeto. Não depende do índice nem do Graphify.
- **Privacidade.** No padrão (`completo`) o texto dos trechos, inclusive das memórias, vai para a TypeSafe a cada consulta; `--privacy ficha` envia só título e descrição curta.
- **Não incluído:** memórias do Codex (banco SQLite), transcrições de sessões e marcação de fontes como "nunca enviar".
- Verificado na 0.3.0 apenas em Windows x64 (Node 24.19.0, CPython 3.13.15): 76 testes, Graphify real e demonstração.
- Teste com o serviço real (`jev-latest`, 12/11/2026), dados fictícios: 30 memórias (cerca de 1.900 tokens no total) e 24 pedidos, teto de 600 tokens. A memória certa veio em primeiro lugar em 21 de 22 pedidos e estava na resposta em 22 de 22; os 2 pedidos sem memória correspondente devolveram nada. A resposta teve em média 83 tokens estimados. Com a ordenação local, sem Jev: 17 de 22 em primeiro lugar, 549 tokens em média e nenhum dos 2 pedidos sem memória reconhecido. Custo do Jev: 96.092 tokens de entrada nas 24 consultas (cerca de US$ 0,004); 0,25 s em média. **Limites desse número:** os cortes de relevância foram ajustados nesse mesmo conjunto, que é pequeno e escrito por quem fez o teste; o acervo cabe inteiro em 1.900 tokens.
- Teste com o serviço real num acervo de verdade (memórias do Claude Code de um projeto do autor do teste, 12/11/2026): 166 arquivos, 839 trechos, cerca de 327 mil tokens estimados; 15 pedidos parafraseados a partir das descrições de 13 memórias, mais 2 sem memória correspondente; teto de 1.500 tokens. A memória certa veio em primeiro lugar em 12 de 13 e estava na resposta em 13 de 13; os 2 pedidos sem memória devolveram nada. Com a ordenação local: 3 de 13 em primeiro, 5 de 13 na resposta, 0 de 2. Resposta média de 1.061 tokens estimados. **Custo:** cada consulta lê o acervo inteiro, em 10 requisições paralelas: cerca de 441 mil tokens de entrada do Jev (perto de US$ 0,0185) e 1,1 s por consulta. Uma mesma pergunta repetida trocou a ordem dos dois primeiros trechos entre duas execuções.
- **Consulta em duas etapas** (fichas dos arquivos primeiro, texto só dos 12 melhores), acrescentada depois da medição acima. No mesmo acervo e nos mesmos 15 pedidos: 12 de 13 em primeiro lugar, 13 de 13 na resposta, 2 de 2 sem memória; cerca de 57 mil tokens de entrada do Jev (perto de US$ 0,0024) e 0,9 s por consulta, ou 7,7 vezes menos que a leitura completa. A memória esperada ficou em 1º lugar na etapa de fichas em 12 pedidos e em 2º em um. **Limite medido:** esses 13 pedidos foram escritos a partir das descrições das memórias, o que favorece as fichas. Em 5 pedidos sobre detalhes que só aparecem no meio do texto, a consulta por fichas trouxe a memória esperada em 2; a leitura completa (`deep`), em 5, pelo custo da leitura completa. Enriquecer a ficha com termos raros do texto ou usar fichas por seção foi medido e não ajudou (14 e 13 de 18 entre os 12 primeiros, contra 15 de 18 da ficha simples, com custo maior).
- **Experimento ainda não incorporado ao plugin** (12/11/2026, mesmo acervo, 18 pedidos: os 13 acima mais os 5 de detalhe). Um modelo barato (Claude Haiku) leu cada memória uma vez e escreveu uma ficha enriquecida (resumo, até 14 fatos e termos-chave; cerca de 1,25 milhão de tokens do Haiku para os 167 arquivos) e depois agrupou as memórias em 20 núcleos com rótulo e resumo. Posição da memória esperada na etapa de fichas, entre os 12 primeiros: ficha simples, 15 de 18, com 19,6 mil tokens do Jev por pedido; ficha enriquecida em todos os arquivos, 18 de 18, com 103 mil; **núcleos primeiro (os 3 melhores) e ficha enriquecida só dentro deles, 17 de 18, com 19,2 mil**. Ou seja, os núcleos tornaram a ficha enriquecida tão barata quanto a simples, com mais acerto. Limites: conjunto pequeno, perguntas escritas por quem fez o teste, uma execução; nesse experimento a extração foi feita por um modelo Claude, não pelo Graphify.
- **O mesmo teste com o Graphify 0.9.107 de verdade** (12/11/2026), no modo em que o agente hospedeiro faz a extração semântica: 17 subagentes Claude Haiku seguiram o texto de extração do próprio Graphify (cerca de 1,6 milhão de tokens do Haiku) e o código do Graphify juntou, deduplicou, montou o grafo e agrupou. Resultado: 1.149 nós, 888 ligações e 328 comunidades, 93 delas com um nó só e nenhuma cobrindo mais de 3 arquivos; ou seja, para notas de memória o grafo ficou em ilhas por arquivo e não formou núcleos temáticos. Na busca: comunidades do Graphify como roteamento, 14 de 18 entre os 12 primeiros, com 31 mil tokens do Jev por pedido; ficha do arquivo com os conceitos que o Graphify extraiu dele, 16 de 18, com 32,5 mil. Os dois pedidos que essa ficha perdeu pedem uma regra ou um procedimento, não um nome: o grafo guarda entidades (classes, arquivos, itens), e as fichas de fatos guardam frases. Esse teste foi em notas de memória; o teste em código, onde o Graphify é forte, está no item seguinte. O caminho direto (`graphify extract` com um provedor) não foi testado: a chave da OpenAI disponível era inválida e a linha de comando do Claude não estava autenticada.
- **Graphify em código, com o Jev escolhendo** (12/11/2026; experimento, ainda não incorporado ao plugin). Projeto real de um mod em C#, cerca de 2.000 arquivos e 18,7 MB de código. O Graphify 0.9.107 rodou só com análise local (`--code-only`, sem LLM, 160 s): 28.376 nós, 83.642 ligações, 667 comunidades. Depois de tirar cópias e artefatos, ficaram 1.999 arquivos em 586 núcleos (cada arquivo no núcleo que concentra seus nós). Teste: 24 perguntas em português, uma por arquivo de 24 módulos diferentes, escritas por um modelo a partir do arquivo e sem citar nomes de classe ou método. Com núcleos (o Jev escolhe 8 núcleos pelas fichas dos núcleos e depois ordena só os arquivos deles, pela ficha de símbolos de cada um): arquivo certo em 1º lugar em 19 de 24, entre os 3 primeiros em 22, entre os 5 em 23; cerca de 146 mil tokens de entrada do Jev (perto de US$ 0,006) e 0,6 s por pergunta. Sem núcleos (o Jev ordena as fichas dos 1.999 arquivos), medido em 12 das 24: 1º lugar em 9 de 12 e entre os 3 em 11, com 340 mil tokens por pergunta; nessas mesmas 12, com núcleos: 11 e 11. O núcleo certo ficou entre os 3 primeiros em 21 de 24 e entre os 8 em 23. A busca local por palavras achou o arquivo entre os 3 primeiros em 1 de 24. Limites: perguntas geradas a partir dos próprios arquivos, uma execução, e a medida vai até achar o arquivo, não o trecho dentro dele. A etapa de núcleos responde por quase todo o custo; escolher primeiro o módulo e depois o núcleo deve baixá-lo, mas não foi medido.

## Mudanças na 0.4.0

- **Busca no código do projeto pelos núcleos do Graphify.** Nova chave `code` no `.jev-graphify.json` (pastas de código e exclusões), novo índice `.jev-graphify/project.json` gerado por `update`, nova ferramenta `project_find` e comando `find` no CLI. O Graphify roda sobre uma cópia dos arquivos, só com análise local e com agrupamento ligado; para o Jev vão a pergunta, caminhos e nomes de símbolos, nunca o texto do código. Índice desatualizado não bloqueia a busca.
- `update` não chama mais o Graphify quando nenhuma fonte listada é código (o grafo clássico fica vazio, como antes).
- Verificado na 0.4.0 apenas em Windows x64 (Node 24.19.0, CPython 3.13.15): 98 testes, 2 testes com o Graphify real e demonstração.
- **Verificação com o plugin de ponta a ponta** (12/11/2026), numa cópia do mesmo projeto em C# do experimento acima: `update` indexou 1.945 arquivos em 554 núcleos em 158 s (índice de 1,7 MB). As mesmas 24 perguntas pela função do `project_find`, com o Jev real: arquivo certo em 1º lugar em 16, entre os 3 primeiros em 21 e entre os 5 em 23; cerca de 142 mil tokens de entrada do Jev (perto de US$ 0,006), 4 requisições e 0,9 s por pergunta; a resposta ao agente teve cerca de 820 tokens estimados (5 arquivos com símbolos). O experimento anterior, com outro índice, tinha dado 19, 22 e 23: a diferença vem do índice (lá entraram também arquivos de projeto e scripts) e da variação do próprio Jev entre execuções. Essa verificação revelou e corrigiu um erro: o plugin recusava arquivos em pastas chamadas `config`. Continuam valendo os limites do experimento: perguntas geradas a partir dos arquivos, uma execução, e a busca vai até o arquivo, não até o trecho.
- **Etapa de módulo** (acrescentada depois da verificação acima). O Jev escolhe primeiro 5 módulos (pastas de topo), depois os núcleos que têm arquivo neles e por fim os arquivos. Medida antes de entrar no plugin, no mesmo índice e nas mesmas 24 perguntas: o módulo certo ficou entre os 5 primeiros em 24 de 24; com 3 módulos, 15/22/22 (1º, entre 3, entre 5) por cerca de 48 mil tokens; com 5, 17/22/22 por 61 mil; com 8, 18/23/23 por 93 mil. Já pelo plugin, com 5 módulos: 17, 22 e 23, com cerca de 64,5 mil tokens de entrada do Jev (perto de US$ 0,0027), 3 requisições e 1,0 s por pergunta, contra 142 mil tokens sem a etapa de módulo.
- **Menos ferramentas por padrão.** Cinco ferramentas registradas (cerca de 540 tokens de definição por sessão, por contagem de caracteres) em vez de nove (cerca de 1.190); as quatro do fluxo antigo exigem `--all-tools`.
- **Teto diário de tokens do Jev** por projeto (padrão 250 milhões, perto de US$ 10,50 por dia no preço publicado; `--jev-daily-tokens`), conferido uma vez por chamada. Verificado pelo CLI: com o teto abaixo do já gasto no dia, `find` respondeu `local` com `reason: "daily_limit"` e nenhuma requisição.
- Total de testes na 0.4.0 depois dessas mudanças: 111, mais 2 com o Graphify real. Linux, o validador do Claude Code, a instalação limpa a partir do ZIP e uma sessão real de agente não foram repetidos.

## Mudanças na 0.4.1

- **Módulo grande dividido.** No primeiro uso no projeto real (não na cópia), um único módulo tinha 719 dos 1.945 arquivos; a ficha dele não representava o conteúdo e ele era descartado na etapa de módulos, de modo que perguntas sobre esse código falhavam. Agora um módulo com mais de 100 arquivos é dividido pelas subpastas, até três níveis (37 módulos viraram 122 nesse projeto), e a ficha de cada módulo lista os nomes dos arquivos antes dos símbolos.
- Medido no projeto real, com o Jev real (13/11/2026): uma pergunta real sobre código desse módulo, que antes não trazia o arquivo certo entre os 5, passou a trazê-lo em 1º lugar. As 24 perguntas de referência ficaram em 17 em 1º lugar, 21 entre os 3 e 23 entre os 5, com cerca de 63 mil tokens do Jev por pergunta (antes: 17, 22 e 23, com 64,5 mil); a diferença de uma pergunta está dentro da variação entre execuções.
- Continua errada outra pergunta real sobre o mesmo módulo. O módulo certo agora é o primeiro escolhido, mas o arquivo certo não aparece entre os 5; a falha está na etapa de núcleos ou de arquivos.
- 112 testes automáticos.

## Mudanças na 0.4.2

- **Atualização parcial do índice de código.** No projeto real o índice ficava atrasado em minutos, porque o código é editado o tempo todo e refazer tudo leva de 2 a 3,5 minutos. Agora o índice guarda um carimbo por arquivo e `update` reanalisa só os arquivos alterados, novos ou removidos; os núcleos são mantidos e um arquivo novo herda o núcleo dos vizinhos de pasta. A reconstrução completa acontece na primeira vez (índices das versões anteriores não têm carimbos), quando as mudanças acumuladas passam de 15% dos arquivos e com `update --full`.
- A busca passou a dizer quais arquivos mudaram desde o índice (`stale_files`), e `status` informa quantos (`changed`).
- Medido no projeto real (13/11/2026, 1.945 arquivos): reconstrução completa em 130 s; com 2 arquivos marcados como alterados, `update` terminou em 2,9 s em modo `incremental`, restaurou os símbolos dos dois e `status` voltou a `current`. A alteração foi simulada trocando o carimbo desses arquivos no índice do plugin, sem tocar no código. Depois disso, as 24 perguntas de referência deram 17 em 1º lugar, 22 entre os 3 e 24 entre os 5, com cerca de 63 mil tokens do Jev por pergunta.
- Limite conhecido: como os núcleos não são recalculados na atualização parcial, uma reorganização grande do código só se reflete neles na reconstrução completa.
- 113 testes automáticos; os 2 testes com o Graphify real cobrem a atualização parcial (arquivo alterado, novo e removido).

## Mudanças na 0.5.0

- **Privacidade: o padrão passou a ser `ficha`.** Sem configuração, o texto das memórias e o trecho do texto das skills não são enviados ao Jev; vão só fichas (nome, descrição curta, títulos). O texto completo é ligado por projeto com `"privacy": "completo"` no `.jev-graphify.json`, ou pelos argumentos de inicialização. Quem usava a 0.4.x e quer o comportamento antigo precisa acrescentar essa chave. A busca no código não muda: ela nunca enviou o texto.
- **Outros sistemas.** O ambiente reduzido em que o Graphify roda agora também isola a pasta pessoal fora do Windows (`HOME` e pastas XDG apontam para a área temporária) e repassa `TMPDIR` e o idioma do sistema. Verificado em Linux (Ubuntu 24.04 sob WSL2, Node 22.22, Python 3.12.3): 117 testes, 2 testes com o Graphify real e a demonstração, sem nada gravado na pasta pessoal. **macOS não foi verificado numa máquina de verdade**; o repositório traz um teste automático para Windows, macOS e Linux, que roda no GitHub a cada envio.
- A documentação deixou de citar nomes de arquivos e perguntas do projeto privado usado nas medições.
- 117 testes automáticos.

## Mudanças na 0.5.1

- **Comando `setup`.** Um comando prepara tudo: dependências do Node, ambiente do Graphify, `.jev-graphify.json` e `.mcp.json` no projeto e o índice do código. Não sobrescreve arquivos existentes; num `.mcp.json` que já tem outros servidores, só acrescenta o dele.
- README principal em inglês; o texto em português fica em `README.pt-BR.md`.
- O primeiro envio ao GitHub rodou o teste automático com sucesso em Windows, macOS e Linux (Node 22, Python 3.13), incluindo o Graphify real e a demonstração: o macOS passa a contar como verificado.
- 119 testes automáticos.

## Mudanças na 0.5.2

- **Textos em inglês.** As descrições das ferramentas, as mensagens (erros, `setup`, notas dos resultados), a skill do plugin e os rótulos das fichas enviadas ao Jev passaram para o inglês. Nomes de campos, opções e valores do formato de dados não mudaram (`nucleos`, `modulos`, `completo`, `ficha` etc.).
- Como os rótulos das fichas mudaram, as 24 perguntas de referência foram repetidas no projeto real com o Jev real (13/11/2026): 18 em 1º lugar, 22 entre os 3 e 24 entre os 5, com cerca de 63 mil tokens por pergunta, sem piora.
- Instalação do zero pelo `setup` verificada em Windows (88 s) e Linux; e, no Windows, o caminho completo até a busca pelo servidor MCP com o Jev real num projeto de 27 arquivos: arquivo certo em 1º lugar em 5 de 6 perguntas e entre os 3 em 6 de 6.

## Mudanças na 0.6.0

- **Second Brain.** `memory_recall` e `project_find` passam a ler um cofre de notas em Markdown (estilo Obsidian, Foam, SilverBullet, Logseq) e devolvem as notas junto dos arquivos de código a que elas se ligam. O Graphify agrupa as notas e o código ligado em comunidades; o Jev escolhe. A ferramenta opcional `note_capture` só existe com `brain.inbox`. Nada muda para projetos sem a chave `brain`. Privacidade: notas privadas nunca saem da máquina; por padrão só fichas vão ao Jev, e o texto das notas só vai com `"privacy": "completo"`.
- 138 testes automáticos, 0 falhas, sem chave.

### Medição

Conjunto em [bench/second-brain](../../bench/second-brain), fictício e sintético: um cofre de 218 notas (3 privadas e 3 modelos excluídos, ficando 212 indexadas) e um projeto Python de faturamento com 36 arquivos de código (47 com `__init__`). 40 perguntas em português: 14 paráfrases, 6 diretas, 6 sobre decisão substituída, 6 em que o código está a dois links de distância, 6 sem resposta no cofre e 2 pessoais. 60 notas ligam a código; o Graphify agrupou o cofre e o código ligado em 13 comunidades. O teto foi de 1.500 tokens e o preço do Jev, US$ 0,042 por milhão de tokens de entrada. Execuções únicas em 19/11/2026 com o Jev real. "Linha de base" é o plugin 0.5.2 com as mesmas notas copiadas para uma pasta de memória plana.

| Modo | 1º lugar (34 com resposta) | Na resposta (34) | Sem resposta certos (6) | Código certo (32 casos com código) | Arquivo no top 5 do `project_find` (32) | Tokens devolvidos (média) | Tokens Jev por consulta | Custo por consulta | Latência |
|---|---|---|---|---|---|---|---|---|---|
| Linha de base, sem chave | 13 | 32 | 0 | — (o 0.5.2 não devolve código a partir de notas) | — | 1.473 | 0 | 0 | 0,53 s |
| Linha de base, Jev (fichas) | 22 | 31 | 6 | — | — | 399 | cerca de 28.200 | cerca de US$ 0,0012 | 3,5 s |
| 0.6.0, sem chave | 20 | 30 | 0 | 31 | 17 | 1.470 | 0 | 0 | 0,60 s |
| 0.6.0, Jev, privacidade `ficha` (padrão) | 26 | 31 | 5 | 30 | 31 | 555 | cerca de 24.300 | cerca de US$ 0,0010 | 1,35 s |
| 0.6.0, Jev, privacidade `completo` | 29 | 33 | 6 | 31 | 32 | 570 | cerca de 27.500 | cerca de US$ 0,0012 | 1,6 s |

Primeiro lugar por tipo com a 0.6.0 e Jev, `completo`: paráfrase 12/14, direta 5/6, substituída 5/6, código a dois links 5/6, pessoal 2/2. Com `ficha`: 12/14, 5/6, 3/6, 4/6, 2/2. Vazamentos do marcador de nota privada: 0 em todos os modos (o marcador foi procurado no JSON completo de cada resultado).

A regra de ordenação de decisões substituídas (a decisão atual vai logo antes da antiga e é trazida se faltar) foi acrescentada depois de uma primeira rodada neste mesmo conjunto. Nessa primeira rodada, o `completo` teve primeiro lugar em 3/6 nas substituídas, e o `ficha` em 3/6 nelas e 13/14 em paráfrase. A diferença de paráfrase no `ficha` (13 para 12) é variação entre execuções: a regra não mexe nisso. As duas rodadas estão guardadas na pasta (`resultado-jev-*-antes-da-correcao.json` é a primeira). Os erros que restam no `ficha` vêm de notas de reunião e de incidente colocadas acima da decisão, não da ordenação.

Para reproduzir, use os comandos de `bench/second-brain/README.md`; as execuções sem chave foram repetidas em 19/11/2026 e deram a mesma ordenação dos resultados guardados (só a latência muda).

### Limites desta medição

- As notas e as perguntas são sintéticas e foram escritas pelo mesmo autor de IA, então o vocabulário de uma combina com o da outra mais do que num cofre real: os números são otimistas.
- Conjunto pequeno (40 perguntas, 6 por tipo): diferença de um ou dois casos está dentro da variação entre execuções. Cada modo foi executado uma vez.
- O modo local sempre enche o teto com o que tem, então nunca responde "nada encontrado" (0 de 6) e "na resposta" fica inflado; o número que importa nele é o primeiro lugar.
- Os modos com Jev enviam o cofre fictício à TypeSafe. O marcador de nota privada não apareceu em nenhum resultado devolvido.
- As ligações com código dependem de nomes de arquivo, caminhos e símbolos escritos nas notas e do índice de código.
- O macOS não foi reverificado para esta versão; o teste automático no GitHub o cobre.
- **Sessão real de agente com `note_capture`** (19/11/2026, depois da release): Claude Code 2.1.325 em modo não interativo (`-p`, modelo `claude-opus-5-5`), numa cópia do projeto e do cofre do bench com `brain.inbox` definido e o servidor MCP vindo do `.mcp.json` do projeto. O pedido foi descobrir por que o total da fatura é arredondado do jeito atual e registrar a conclusão. O agente chamou `memory_recall` (Jev, `ficha`), leu `billing/rounding.py` e `billing/invoice.py` e chamou `note_capture` uma vez: 5 turnos, 28 s. A nota foi gravada em `00 Inbox/agent/2026-11-19 por-que-o-total-da-fatura-e-arredondado-por-item.md`, com frontmatter (`type: agent-note`, etiquetas, `code:` com 3 arquivos) e 6 `[[links]]`; a comparação de hashes do cofre antes e depois mostrou que essa foi a única mudança. Depois do `update` a nota entrou no índice (213 notas, agrupamento do Graphify), os 6 links e os 3 arquivos de código foram resolvidos, a D-19 ganhou o link de volta, o `memory_recall` local a devolveu em primeiro numa pergunta sobre a conclusão do agente e o `project_find` a listou entre as notas de `billing/rounding.py`. Uma sessão e uma nota; o Codex não foi testado.

## Mudanças na 0.7.0

- **O hook de contexto é opcional e o modo cheio é o padrão.** O hook `UserPromptSubmit` só age quando o `.jev-graphify.json` tem `"hook": "full"` (ou `true`) ou `"compact"`, ou quando `JEV_GRAPHIFY_HOOK=1`; `JEV_GRAPHIFY_HOOK=0` força desligado e `JEV_GRAPHIFY_CONTEXT` sobrepõe o modo. `contextPack` agora usa `full` por padrão (era `compact`). Valor inválido em `hook` conta como desligado.
- **Medição 1: um projeto real de mod em C# do testador** (cerca de 1.945 arquivos de código e cerca de 187 notas de memória já carregadas pela memória nativa do Claude Code). 30 sessões pareadas por modelo, nota cega de 0 a 10, custos incluem o Jev:

| Hook | Opus 5.5 custo / qualidade | Sonnet 5.5 custo / qualidade |
|---|---|---|
| full | +0,6% / -0,90 | +6,9% / -0,37 |
| compact | -5,7% / -0,70 | +3,6% / -0,20 |

  Causa: a memória nativa já cobre as notas, e a pré-seleção ancora o agente (por exemplo, ela pôs em primeiro lugar um sistema aposentado e não registrado, e todas as respostas com hook descreveram código morto). Sem ganho, qualidade menor.
- **Medição 2: cofre sintético grande** (código do bench "faturamento" mais 3.005 notas: 218 notas reais do bench e 2.787 distratores semeados, cerca de 1,28 milhão de tokens; sem memória nativa; 16 perguntas respondidas por uma nota, 2 repetições cada). Critério fixado antes de rodar: pelo menos 10% mais barato, mais de 2 erros-padrão, perda de qualidade de no máximo 0,3.

| Hook | Opus 5.5 custo / qualidade | Sonnet 5.5 custo / qualidade |
|---|---|---|
| full | -33,8% +/-4,6 / -0,06 (9,84 vs 9,91), 29 de 32 pares mais baratos | -30,0% +/-3,4 / +0,13 (9,84 vs 9,72), 30 de 32 |
| compact | -25,5% +/-4,2 / -0,22 | -24,7% +/-2,8 / -0,16 |

  Busca do Jev com 3.000 notas: a nota esperada em primeiro lugar em 13 de 16 perguntas (12 de 16 no cofre de 218 notas). Limites: os distratores são sintéticos e fora do assunto, as respostas estão em uma única nota, e ainda não foi testado um cofre grande real. O gerador de distratores fica fora deste repositório e o bench não vai incluído nesta versão.
- 172 testes automáticos (`npm test`), incluindo `test/hook.test.mjs` para as regras de opt-in.

## Mudanças na 0.8.0

- **Memória de sessão (opcional).** Com `"capture": true` (ou `{ "folder": "..." }`) no `.jev-graphify.json`, os hooks `PreCompact`, `SessionStart` (compact), `Stop` e `SessionEnd` mantêm uma nota por sessão no cofre: o pedido, as decisões e correções de cada resumo de compactação, o último estado (pendências, trabalho atual, próximo passo), os pedidos recentes, o último relatório do agente e os arquivos editados (ligados em `code:`). É só extração: nenhum modelo escreve a nota e não há etapa de revisão. Veja "Memória de sessão" no README. `JEV_GRAPHIFY_CAPTURE=0` força desligado.
- Verificado em sessões reais do Claude Code 2.1.336: o `SessionStart` (compact) dispara antes de o resumo entrar no transcript, então a captura fica pendente e é feita no `Stop` seguinte.
- **Supersedes nos dois sentidos.** Uma nota que declara `supersedes: [antiga]` agora marca a antiga como substituída na busca, sem editá-la.
- **A consolidação é experimental e vem desligada** (`"capture": { "consolidate": true }`): o Jev julga se a sessão faz uma escolha diferente da de uma nota antiga. No teste abaixo ela não marcou nenhuma das 3 notas contraditas (melhor nota 0,72 contra corte de 0,85).
- **Medição: sessões longas com compactação** (projeto e cofre fictícios de 218 notas, Claude Code 2.1.336 `-p`, Opus 5.5, 2 repetições). Uma sessão roteirizada de 11 turnos e 2 compactações toma 6 decisões, 3 delas revertendo notas do cofre; depois, 8 sessões novas perguntam sobre elas (6 decisões e 2 controles respondidos pelo cofre). Braço A: só a memória nativa. Braço C: memória nativa mais captura e o hook de contexto cheio. Critério fixado antes de rodar: ganho maior que 2 erros-padrão, controles não piores, custo por pergunta não maior.

| | A | C |
|---|---|---|
| Nota nas 6 decisões, rep 1 / rep 2 | 0,19 / 0,19 | 0,78 / 0,92 |
| Diferença C - A (12 pares) | | +0,65 +/-0,10 |
| Controles | 1,0 | 1,0 |
| Custo por pergunta (com Jev) | US$ 0,783 | US$ 0,658 (-15,9%) |
| Custo da sessão roteirizada, média | US$ 3,80 | US$ 3,78 |
| Mesma sessão, depois de 2 compactações | 1,0 | 1,0 |

  Limites: a memória nativa não gravou nenhum arquivo no modo `-p`, então o braço A ficou sem memória; o ganho é captura contra nada, não contra a memória nativa em uso interativo. Dentro de uma sessão, o resumo de compactação já guardou as decisões. Um projeto fictício, 6 decisões, 2 repetições, um modelo; respostas pontuadas por regex sobre os fatos esperados, sem nota cega. Na repetição 1 (consolidação ligada), C errou uma decisão revertida porque o hook pôs a nota antiga do cofre na frente. O roteiro do teste fica fora deste repositório.
- 184 testes automáticos (`npm test`), incluindo `test/capture.test.mjs`.

## Mudanças na 0.8.1

- **A decisão mais nova da sessão vence, sem o usuário marcar nada.** Na medição da 0.8.0, uma decisão revertida foi perdida porque a nota da sessão nunca chegou ao agente: o recall primeiro pontua uma ficha curta de cada nota, e a ficha da nota de sessão é genérica (o primeiro pedido), então ela caía antes de o texto ser lido. Agora, com `"privacy": "completo"`, as 8 notas de sessão mais recentes (tag `session-capture`) sempre vão à etapa de texto, um trecho relevante delas vem antes das notas do cofre, e o hook de contexto avisa que ela é mais nova que as notas do cofre. O resultado do recall traz `session: <data>`. No modo `ficha` nada muda.
- **Medição:** as 8 perguntas do braço C refeitas sobre os mesmos cofres da 0.8.0 (mesmas sessões roteirizadas, Opus 5.5, 2 repetições):

| | A (rodada da 0.8.0) | C 0.8.0 | C 0.8.1 |
|---|---|---|---|
| Nota nas 6 decisões, rep 1 / rep 2 | 0,19 / 0,19 | 0,78 / 0,92 | 0,94 / 0,92 |
| Diferença C - A (12 pares) | | +0,65 +/-0,10 | +0,74 +/-0,08 |
| Controles | 1,0 | 1,0 | 1,0 |
| Custo por pergunta (com Jev) | US$ 0,783 | US$ 0,658 | US$ 0,665 |

  A decisão revertida do retry (perdida na rep 1 da 0.8.0) foi respondida certo nas duas repetições. Limites iguais aos da 0.8.0; os erros que sobraram foram respostas parciais (um fato de três), não decisão antiga vencendo.
- **Correções de uma revisão independente do código da 0.8.x:** a consolidação nunca roda com privacidade `ficha` (mandaria texto de notas); segredos saem do nome do arquivo da nota de sessão; nota de sessão que você editou ou apagou fica como está (sem sobrescrever nem duplicar); uma trava impede que `Stop` e `SessionEnd` simultâneos criem duas notas; escrita que falha não deixa arquivo temporário no cofre, e cofres sem hard link (FAT, exFAT, alguns compartilhamentos de rede) funcionam; troca de fim de linha por editor ou git não conta como edição; nota do cofre datada depois da nota de sessão continua na frente dela, e o hook marca o texto da nota de sessão como dado, não instrução.
- 191 testes automáticos (`npm test`), incluindo `test/capture-review.test.mjs`.

## Mudanças na 0.8.2

- **O título da nota de sessão diz a tarefa.** Briefs longos abrem com o mesmo contexto do projeto em toda sessão, então os títulos tirados do primeiro pedido ficavam parecidos e o recall ranqueava mal essas notas. O título agora vem do texto depois de um marcador `Task:` / `Tarefa:` / `Objetivo:` / `Goal:` / `Pedido:` (no começo da linha, ou depois de fim de frase com dois-pontos), e o cabeçalho "Task (from the session that started this one):" de sessões abertas por outra sessão sai. A nota de sessão também ganha `description:` com a tarefa, que o recall usa na ficha da nota. Pedidos sem marcador mantêm o título antigo. Num cofre real com 98 sessões importadas, 41 títulos ficaram específicos.
- A busca do marcador ficou limitada (primeiros 8000 caracteres, repetições limitadas) depois que uma revisão independente achou retrocesso quadrático em longas sequências de espaços.
- Um teste da captura não depende mais da data em que roda.
- 196 testes automáticos (`npm test`), incluindo `test/session-title.test.mjs`.
