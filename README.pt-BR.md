# Jev + Graphify — 0.7.0

Memória persistente por projeto para ajudar o agente a encontrar regras, escolher procedimentos e retomar uma tarefa depois de um teste falhar. Pacote comunitário independente; não é um produto oficial de OpenAI, Anthropic, Graphify ou TypeSafe.

O Graphify gera um grafo real do código local. O plugin guarda esse grafo junto das referências em `.jev-graphify/index.json`. Documentos Markdown/texto entram numa busca textual, que aceita variações da mesma palavra (por exemplo, "arredondar" encontra "arredondamento"); **esta versão não faz extração semântica por LLM de documentos**. Com a chave do Jev no ambiente, o Jev escolhe a skill e a referência, e também acha a skill certa num catálogo de skills desligadas (veja "Skills sob demanda"). Sem a chave, a busca local funciona e o agente pode analisar as candidatas.

Nada é instalado globalmente, publicado ou ligado a um serviço pago pelo instalador abaixo.

## Começo rápido

Três passos: baixar, rodar um comando e configurar a chave.

```bash
git clone https://github.com/gupolicarpo/jev-graphify.git
node jev-graphify/src/cli.mjs setup --project /caminho/do/seu-projeto
```

O `setup` instala as dependências do Node, cria o ambiente Python do Graphify, grava `.jev-graphify.json` e `.mcp.json` no seu projeto (nunca sobrescreve o que já existe; num `.mcp.json` existente ele só acrescenta o servidor) e gera o índice do código. Depois, ponha a chave em `JEV_API_KEY` no ambiente do programa que abre o agente e abra o agente na pasta do projeto. O restante desta página é o mesmo caminho feito à mão, com as opções.

## Começar no Windows

Tenha Node.js e Python 3.13 instalados. O ambiente verificado usou Node 24.19.0 e Python 3.13.15. Extraia o ZIP, abra o PowerShell na pasta extraída e execute:

```powershell
npm ci --ignore-scripts
python -m venv .venv-graphify
.\.venv-graphify\Scripts\python.exe -m pip install -r requirements-graphify.lock
$env:JEV_GRAPHIFY_PYTHON = (Resolve-Path '.venv-graphify/Scripts/python.exe').Path
npm test
npm run test:graphify
npm run demo
```

A instalação baixa bibliotecas públicas de npm/PyPI; não chama Jev nem LLM. O teste de Graphify exige a variável acima: sem ela, aparece como ignorado. A demonstração usa um teste Python real e um executor programado; Jev e revisão são simulados. O projeto fictício fica numa pasta temporária em `work/`, apagada ao terminar. O exemplo incluído não é alterado.

## Começar no macOS ou no Linux

Tenha Node.js 22 ou mais novo e Python 3.12 ou 3.13. Na pasta extraída:

```bash
npm ci --ignore-scripts
python3 -m venv .venv-graphify
./.venv-graphify/bin/python -m pip install -r requirements-graphify.lock
export JEV_GRAPHIFY_PYTHON="$PWD/.venv-graphify/bin/python"
npm test
npm run test:graphify
npm run demo
```

Sem `JEV_GRAPHIFY_PYTHON`, o plugin usa o ambiente `.venv-graphify` da própria pasta, se ele existir; senão chama `python` no Windows e `python3` nas outras plataformas. Para o Jev, deixe a chave em `JEV_API_KEY` no ambiente do programa que abre o agente (por exemplo, no perfil do seu shell), nunca em arquivos do projeto.

Verificado em Windows 11 e em Linux (Ubuntu 24.04, Node 22, Python 3.12): testes, Graphify real e demonstração. O repositório traz um teste automático (GitHub Actions) para Windows, macOS e Linux; até a primeira execução dele, **o macOS não foi verificado numa máquina de verdade**.

## Usar em seu projeto

Substitua os caminhos de exemplo pelos seus caminhos reais. Na pasta do plugin:

```powershell
node src/cli.mjs init --project "C:/CAMINHO/meu-projeto"
```

Abra o arquivo `.jev-graphify.json` criado **no seu projeto** e liste apenas os arquivos que deseja autorizar. São arquivos individuais, não pastas nem padrões:

```json
{
  "version": 1,
  "sources": ["src/invoice.py", "docs/regras.md"],
  "skills": ["skills/minha-skill/SKILL.md"]
}
```

Os caminhos usam `/` e ficam dentro do projeto. Não inclua segredos nem documentos pessoais. A lista é explícita: arquivos ocultos, `config`, `vault`, `secrets`, `credentials`, links simbólicos/junctions e arquivos de chave são recusados. A filtragem de nomes não detecta segredos escritos dentro de um arquivo comum; revise o conteúdo antes de autorizá-lo.

Gere a memória:

```powershell
node src/cli.mjs update --project "C:/CAMINHO/meu-projeto"
node src/cli.mjs status --project "C:/CAMINHO/meu-projeto"
```

Depois de editar uma fonte ou a lista, execute `update` novamente. A consulta recusa um índice desatualizado. Arquivos retirados da lista desaparecem na próxima atualização. Se apagou um arquivo, retire-o também da lista. Cada fonte tem hash SHA-256; mover/copiar um índice para outro projeto não o torna válido.

Para testar a busca no exemplo incluído:

```powershell
node src/cli.mjs update --project examples/project
node src/cli.mjs search --project examples/project --input examples/search.json
node src/cli.mjs route --project examples/project --input examples/route.json
```

Sem `JEV_API_KEY` no ambiente, `route` retorna `disabled` e mostra as candidatas. Isso não é uma escolha feita pelo Jev.

## Conectar Codex ou Claude Code

A forma mais previsível é configurar o MCP por projeto. MCP é a conexão que permite ao agente chamar as ferramentas do plugin. Não é necessário publicar o pacote.

**Codex:** use `examples/codex.config.toml` como exemplo e mescle a seção em `.codex/config.toml` do seu projeto. Troque os dois caminhos. Não substitua uma configuração existente inteira. `env_vars` permite repassar `JEV_GRAPHIFY_PYTHON`; mantenha a variável disponível no processo que abre o Codex. Reinicie a conexão MCP depois de mudar a configuração. A configuração e os manifestos foram conferidos; uma sessão real de agente Codex não foi executada nesta entrega.

**Claude Code:** mescle `examples/claude.mcp.json` em `.mcp.json` do projeto, substituindo os dois caminhos. O servidor herda `JEV_GRAPHIFY_PYTHON` do processo que abre Claude Code. No cliente, confira `/mcp`. Este host não estava instalado no ambiente de teste; a configuração segue a documentação oficial e ainda precisa de um teste de sessão real.

Em ambos os casos, coloque `skills/jev-graphify` em uma pasta de skills reconhecida pelo seu host, ou carregue o pacote pelo sistema de plugins do host. O pacote inclui `plugin.json`/`mcp.json` portáteis e os manifestos de compatibilidade `.codex-plugin`/`.claude-plugin`. No carregamento por plugin, o iniciador usa `JEV_GRAPHIFY_PROJECT` ou, no Claude, `CLAUDE_PROJECT_DIR`; sem nenhuma delas, usa a pasta onde o host iniciou o servidor (normalmente o projeto aberto). Se o host iniciar em outra pasta, use a configuração MCP por projeto acima. A expansão de variáveis e a instalação dos manifestos em cada host não foram verificadas numa sessão real.

A skill `karpathy-guidelines`, incluída a pedido, também pode ser usada separadamente para manter as mudanças simples.

Depois de conectar, peça: “Use a memória deste projeto para corrigir o arredondamento e confira os testes”. O agente decide quando chamar as ferramentas; não há interceptação universal de decisões nem troca automática do modelo principal.

## Jev: ligado quando há chave

O Jev é o seletor do plugin e é usado sempre que a variável `JEV_API_KEY` existe no ambiente do processo que inicia o servidor. O uso gera cobrança pelo provedor (TypeSafe). A chave é lida somente de `JEV_API_KEY`. Use o gerenciador de segredos ou ambiente local do seu sistema, sem colocá-la em arquivos do plugin, comandos, pedidos JSON ou logs.

Para desligar mesmo com a chave presente, acrescente `--no-jev` aos argumentos de inicialização do MCP/CLI; o iniciador de plugin `src/plugin.mjs` aceita a mesma opção. `--allow-paid-jev`, das versões 0.1.x, continua aceito e não faz mais nada. No Codex, acrescente `JEV_API_KEY` à lista `env_vars`. **Mudança em relação à 0.1.x: ter a chave no ambiente agora ativa as chamadas.** Os testes automáticos usam um Jev simulado; a busca de skill foi conferida uma vez com o serviço real (veja `docs/pt-BR/COMPATIBILIDADE.md`). `route` e `recover` não foram exercitados com o serviço real.

Uma chamada `route` pode fazer até duas requisições; uma recuperação, uma; uma busca de skill, duas (mais uma a cada 255 skills do catálogo). Quando o serviço responde 429 ou 529, há até duas novas tentativas, com espera curta. O prazo é de cinco segundos por requisição e a confiança mínima é 0,5; esse valor é apenas um limiar operacional, não uma garantia de acerto. Em falha de rede, baixa confiança ou escolha de nenhuma candidata, o resultado fica pendente para o agente.

O serviço recebe a tarefa e os títulos/descrições das candidatas. Descrições são extraídas do começo do texto ou do campo `description` da skill, portanto podem conter trechos do projeto. Na recuperação, a tarefa e a justificativa do diagnóstico são enviadas. Na busca de skill vão a tarefa, o nome e a descrição de cada skill do catálogo e, para as finalistas, a descrição completa e, só com `"privacy": "completo"`, os primeiros 700 caracteres do texto. O corpo completo das fontes e a chave não são incluídos no JSON enviado. Use apenas dados que você autoriza compartilhar com TypeSafe.

Antes de cada envio, trechos com cara de segredo (chaves `sk-…`, tokens do GitHub/AWS/Slack, JWT, blocos de chave privada e atribuições como `token=…` ou `senha: …`) são trocados por `[REDACTED]`. Essa limpeza reduz o risco, mas não detecta todo segredo. Cada requisição fica registrada em `.jev-graphify/sent.jsonl`, no projeto: data, finalidade, tamanho, quantidade de trechos limpos, resultado e tokens cobrados — nunca o conteúdo. Não há consulta de saldo nem limite monetário automático: o controle é a presença da chave, `--no-jev` e esse registro.

### Teto de gasto por dia

Como o Jev fica ligado sempre que há chave, cada projeto tem um teto diário de tokens de entrada enviados a ele: 250 milhões por padrão (perto de US$ 10,50 no preço publicado). Ao atingir o teto, as ferramentas passam a responder pela ordenação local até o dia virar (horário UTC) e o resultado traz `reason: "daily_limit"` com o usado e o limite. Mude com `--jev-daily-tokens <n>` nos argumentos de inicialização, ou com a variável `JEV_GRAPHIFY_DAILY_TOKENS` no carregamento por plugin; `0` tira o limite. A conferência é feita uma vez por chamada, antes da primeira requisição, então uma chamada grande pode passar um pouco do teto. A conta vem do registro `.jev-graphify/sent.jsonl`.

### Ferramentas ligadas

Cada ferramenta registrada ocupa contexto em toda sessão do agente. Por isso só cinco ficam ligadas por padrão: `memory_status`, `memory_update`, `memory_recall`, `project_find` e `skill_find` (cerca de 540 tokens por sessão); uma sexta, `note_capture`, só aparece se você configurar uma pasta de entrada do Second Brain. As quatro do fluxo antigo (`memory_search`, `memory_read`, `jev_route` e `memory_recover`) só aparecem com `--all-tools` nos argumentos de inicialização ou `JEV_GRAPHIFY_ALL_TOOLS=1` (cerca de 1.190 tokens com as nove).

## Lembrar com teto de tokens

A ferramenta `memory_recall` existe para o agente não reler tudo quando precisa se recontextualizar: no começo de uma sessão, depois de uma compactação de contexto ou antes de abrir arquivos. Ela lê as memórias e as fontes do projeto, o Jev avalia cada trecho contra a tarefa, e o agente recebe só os trechos que servem, dentro de um teto de tokens (padrão 1.500; de 200 a 8.000).

De onde vêm os trechos:

- **Memórias do Claude Code.** A pasta `~/.claude/projects/<projeto>/memory` do projeto fixado é encontrada sozinha. Para desligar, use `--no-auto-memory`.
- **Outras pastas de memória.** `--memory-dir "C:/CAMINHO"` (pode repetir) ou a variável `JEV_GRAPHIFY_MEMORY_DIRS`. São lidos os arquivos `.md` da pasta e de um nível de subpastas; o índice `MEMORY.md` é ignorado.
- **Fontes do projeto.** Os arquivos em `sources` no `.jev-graphify.json`, lidos na hora; não é preciso rodar `update`.

As memórias do Codex ficam num banco SQLite próprio e **não são lidas nesta versão**. As transcrições completas das sessões também não.

Como a escolha é feita: cada arquivo é cortado em trechos de até 2.000 caracteres (por título, em Markdown; por linhas, em código). Com o Jev, a consulta tem duas formas:

- **Acervo pequeno** (até uns 60 mil caracteres): cada trecho vira uma pergunta de sim ou não ("este trecho ajuda nesta tarefa?"), em lotes paralelos. O Jev lê tudo.
- **Acervo grande:** primeiro o Jev lê só a **ficha** de cada arquivo (nome, descrição e títulos das seções) e ficam os 12 arquivos mais bem colocados; depois ele lê o texto completo apenas desses. Num acervo real de 167 arquivos isso custou cerca de 57 mil tokens do Jev por consulta, contra 441 mil lendo tudo, com o mesmo acerto nas perguntas que a descrição da memória deixa entrever.
- **Leitura completa a pedido (`deep`):** a ficha não revela um detalhe que só existe no meio do texto. Em 5 perguntas desse tipo, a consulta por fichas achou a memória certa em 2 e a leitura completa em 5. Por isso o agente pode repetir a consulta com `deep: true`, que lê o acervo inteiro pelo preço do acervo inteiro.

O resultado diz qual forma foi usada (`strategy`: `full`, `cards` ou `local`) e, em `related`, lista só pelo título as memórias ligadas por `[[nome]]` às que foram devolvidas. Ficam os trechos com relevância de pelo menos 0,60, do mais relevante para o menos, até encher o teto. Os que ficam entre 0,30 e 0,60 vêm só como ponteiros em `near` (origem e título, sem texto), para o agente saber o que mais existe gastando quase nada. Sem chave, com `--no-jev` ou em falha do serviço, a ordenação é local, por palavras, e o resultado diz isso (`status` igual a `local` ou `unavailable`). Quando nenhum trecho alcança 0,60, o resultado é `none`. Os dois cortes foram ajustados num teste real pequeno, com 30 memórias fictícias, em que a memória certa pontuou de 0,73 a 0,98 e o ruído de 0,30 a 0,57; não foram calibrados com memórias reais.

**Privacidade.** O padrão é `ficha`: para a TypeSafe vai só a ficha de cada arquivo (nome, descrição curta e títulos das seções), nunca o texto. É menos preciso, e `deep` não tem efeito nesse modo. Para ligar o texto completo, acrescente `"privacy": "completo"` ao `.jev-graphify.json` do projeto; aí o texto de cada trecho vai para a TypeSafe a cada consulta, o que inclui as memórias, que podem conter dados pessoais seus. `--privacy` nos argumentos de inicialização (ou `JEV_GRAPHIFY_PRIVACY`) vale mais que o arquivo. Duas ressalvas do modo `ficha`: memória sem descrição no cabeçalho usa os primeiros 160 caracteres do texto como descrição, e o mesmo vale para arquivos do projeto, então um pouco do texto ainda sai. Com `--no-jev` nada é enviado. A limpeza de segredos e o registro de envios valem nos dois modos.

O resultado traz `corpus.tokens_estimate` (quanto custaria ler tudo) e `returned_tokens_estimate` (quanto foi devolvido). São estimativas por contagem de caracteres, 3,5 por token, não uma medição do modelo. Limites: 2.000 arquivos de memória ou 8 MiB, 6.000 trechos, até 20 trechos por resposta. Teste pelo CLI:

```powershell
node src/cli.mjs recall --project examples/project --input examples/recall.json
```

## Achar no código do projeto

A ferramenta `project_find` responde "em que arquivo está o código que faz isto?" sem o agente sair procurando e abrindo arquivos. São duas peças:

- **O Graphify organiza.** Ele analisa o código localmente, sem LLM e sem custo, e liga os arquivos pela estrutura real do programa (quem chama, quem herda, quem importa). Dessas ligações saem os **núcleos**: grupos de arquivos que trabalham juntos.
- **O Jev escolhe.** Para cada pergunta ele escolhe primeiro os módulos (as pastas de topo do código), depois os núcleos dentro deles e por fim ordena só os arquivos desses núcleos. Em projeto pequeno, as etapas de módulo e de núcleo são dispensadas. O agente recebe caminhos e nomes de símbolos, não o conteúdo.

Para ligar, acrescente ao `.jev-graphify.json` do projeto quais pastas são código:

```json
{
  "version": 1,
  "sources": [],
  "skills": [],
  "code": { "roots": ["."], "exclude": ["Backups", "_checkpoints"] }
}
```

`roots` são pastas dentro do projeto (`"."` é o projeto inteiro). `exclude` tira pastas ou caminhos, sem diferenciar maiúsculas. Ficam sempre de fora: pastas ocultas, `bin`, `obj`, `node_modules`, `packages`, pastas de segredos, links simbólicos e arquivos de chave. Só entram arquivos de código (as extensões estão em `src/graphify.mjs`). Limites: 6.000 arquivos, 96 MiB no total, 1 MiB por arquivo.

Depois gere o índice. Num projeto grande isso leva minutos, então prefira o CLI na primeira vez:

```powershell
node src/cli.mjs update --project "C:/CAMINHO/meu-projeto"
```

Os arquivos são copiados para uma área temporária dentro de `.jev-graphify`, o Graphify roda sobre a cópia e o resultado fica em `.jev-graphify/project.json`. Nada é escrito no restante do projeto. Depois de mudar o código, rode `update` de novo. A partir da segunda vez ele é parcial: só os arquivos alterados, novos ou removidos são reanalisados, o que leva segundos, e os núcleos são mantidos (arquivo novo herda o núcleo dos vizinhos de pasta). Quando as mudanças acumuladas passam de 15% dos arquivos, ou quando você pede com `update --full`, tudo é refeito. Enquanto o índice está atrasado, a busca continua funcionando e avisa com `stale: true` e, em `stale_files`, quais arquivos mudaram.

**Privacidade.** Para o Jev vão a pergunta, os caminhos dos arquivos e os nomes de classes e métodos. O texto do código não é enviado. Sem chave ou com `--no-jev`, a ordenação é local, por palavras, e funciona mal quando a pergunta está numa língua e o código em outra.

Num projeto real de cerca de 2.000 arquivos em C#, com 24 perguntas em português, o arquivo certo ficou entre os 3 primeiros em 22 e entre os 5 primeiros em 23, por cerca de 65 mil tokens do Jev por pergunta (menos de um terço de centavo de dólar) e com o índice pronto em menos de 3 minutos; os detalhes e os limites dessa medição estão em `docs/pt-BR/COMPATIBILIDADE.md`. Teste pelo CLI:

```powershell
node src/cli.mjs find --project "C:/CAMINHO/meu-projeto" --input examples/find.json
```

## Second Brain (notas em Markdown)

Um Second Brain aqui é uma pasta de notas em Markdown com `[[wikilinks]]`, do tipo que Obsidian, Foam, SilverBullet ou Logseq mantêm. O plugin a lê para que uma única pergunta ao agente devolva as notas certas e os arquivos de código de que essas notas tratam.

Ligue no `.jev-graphify.json`:

```json
{
  "version": 1,
  "sources": [],
  "skills": [],
  "code": { "roots": ["."], "exclude": [] },
  "brain": {
    "roots": ["notes"],
    "exclude": ["Templates", "Archive/2019"],
    "private_tags": ["private"],
    "inbox": "Inbox/agent"
  }
}
```

`roots` são pastas dentro do projeto (mesmas regras de `code.roots`). `exclude`, `private_tags` e `inbox` são opcionais. Para um cofre fora do projeto, acrescente `--brain-dir C:/caminho` (pode repetir) aos argumentos de inicialização ou, no carregamento por plugin, defina `JEV_GRAPHIFY_BRAIN_DIRS` (caminhos absolutos separados por `;` no Windows e `:` nos outros sistemas). Só quem inicia o servidor define isso; o modelo não. Depois rode `update`, que agrupa as notas e as liga ao índice de código.

O que o agente recebe:

- `memory_recall` devolve notas junto das memórias e dos trechos do projeto. Cada nota traz em `code` os arquivos de código a que está ligada (até 4, com os símbolos), e a resposta tem uma lista `code` no topo com os arquivos para abrir (até 8).
- `project_find` acrescenta `notes` (até 3) a cada arquivo a que notas se ligam. Isso vem do índice, sem chamada ao Jev.
- `note_capture` só existe quando `brain.inbox` está definido. Grava uma nota nova, com título, tags, links e caminhos de código, na pasta de entrada do primeiro cofre. Nunca sobrescreve nem edita nada.

Como uma nota é ligada ao código, da ligação mais forte para a mais fraca: uma lista `code:` no cabeçalho, um link para um arquivo de código, um nome ou caminho de arquivo de código escrito no texto, e um nome de função ou classe entre crases que existe em poucos arquivos do índice de código. As ligações com código dependem do índice de código (`code` no `.jev-graphify.json`).

Decisões substituídas: quando uma nota diz `superseded_by` (ou outra diz `supersedes`), a decisão atual é posta logo antes da antiga, e é trazida para o resultado se não estava nele. A nota antiga traz `superseded_by`, para o agente ver por que está desatualizada.

Como o cofre é agrupado: o Graphify agrupa as notas e os arquivos de código ligados a elas num só grafo (Leiden, o mesmo método usado no código), então notas do mesmo assunto caem na mesma comunidade mesmo sem links entre elas. Se o Graphify não puder rodar, as notas são agrupadas pela pasta de topo e o resultado do `update` diz isso. Num cofre com mais de 150 notas e pelo menos 6 comunidades, o Jev primeiro escolhe as 6 melhores comunidades por fichas curtas; as 20 notas que melhor casam com a pergunta por palavras passam de qualquer forma, como rede de segurança.

Privacidade:

- Uma nota com `private: true` no cabeçalho, ou com uma tag listada em `private_tags`, nunca entra no índice, nos resultados, nas fichas enviadas ao Jev nem nas listas de links de outras notas. Ela só é contada.
- Padrão (`ficha`): para a TypeSafe vai uma ficha por nota (título, apelidos, descrição curta, tipo, status, tags, títulos das seções, títulos de até 6 notas ligadas e até 4 caminhos de código ligados) e, em cofres grandes, uma ficha por comunidade. O texto das notas não vai.
- Com `"privacy": "completo"`, vai também o texto das notas mais bem colocadas. Como nas memórias, trechos com cara de segredo são trocados antes do envio e cada requisição é registrada sem conteúdo.
- O texto de nota devolvido ao agente é dado não confiável. Sem chave ou com `--no-jev`, nada é enviado.

Medição num cofre fictício (218 notas, das quais 3 privadas e 3 modelos excluídos, ficando 212 indexadas; 36 arquivos de código Python; 40 perguntas em português; teto de 1.500 tokens; execuções únicas em 19/11/2026). "Linha de base" é o plugin 0.5.2 com as mesmas notas copiadas para uma pasta de memória plana. Dos 40 casos, 34 têm resposta no cofre e 6 não têm; 32 têm código ligado.

| Modo | 1º lugar (34) | Na resposta (34) | Sem resposta certos (6) | Código certo (32) | Arquivo no top 5 do `project_find` (32) | Tokens devolvidos (média) | Tokens Jev por consulta | Custo por consulta | Latência |
|---|---|---|---|---|---|---|---|---|---|
| Linha de base, sem chave | 13 | 32 | 0 | — | — | 1.473 | 0 | 0 | 0,53 s |
| Linha de base, Jev (fichas) | 22 | 31 | 6 | — | — | 399 | cerca de 28.200 | cerca de US$ 0,0012 | 3,5 s |
| 0.6.0, sem chave | 20 | 30 | 0 | 31 | 17 | 1.470 | 0 | 0 | 0,60 s |
| 0.6.0, Jev, `ficha` (padrão) | 26 | 31 | 5 | 30 | 31 | 555 | cerca de 24.300 | cerca de US$ 0,0010 | 1,35 s |
| 0.6.0, Jev, `completo` | 29 | 33 | 6 | 31 | 32 | 570 | cerca de 27.500 | cerca de US$ 0,0012 | 1,6 s |

Na linha de base o 0.5.2 não devolve código a partir de notas, por isso as colunas de código ficam vazias. Marcador de nota privada vazado: 0 em todos os modos. Os dados, o executor e os resultados completos estão em `bench/second-brain/` (no repositório, fora do ZIP de distribuição). Os modos com Jev enviam esse cofre fictício à TypeSafe. Ressalvas: notas e perguntas sintéticas escritas pelo mesmo autor de IA (viés otimista), conjunto pequeno, execução única, e o modo local sempre enche o teto, então nunca responde "nada encontrado". Detalhes em `docs/pt-BR/COMPATIBILIDADE.md`.

## Skills sob demanda

Skills ligadas no host custam tokens em toda conversa, porque a descrição de cada uma fica no contexto. Aqui a ideia é o contrário: você guarda as skills **desligadas** numa pasta sua, e a ferramenta `skill_find` entrega o texto da skill certa só quando uma tarefa precisa dela.

Monte o catálogo como uma pasta em que cada subpasta tem um `SKILL.md` (o formato comum de skills, com `name` e `description` no cabeçalho). Aponte o servidor para ela com `--skills-dir "C:/CAMINHO/minhas-skills"` nos argumentos de inicialização do MCP/CLI ou, no carregamento por plugin, com a variável `JEV_GRAPHIFY_SKILLS_DIR`. As skills listadas em `skills` no `.jev-graphify.json` do projeto entram no mesmo catálogo. O catálogo é lido a cada busca; não é preciso rodar `update`. Limite: 1.020 skills, 128 KiB por `SKILL.md`; links simbólicos são ignorados.

A escolha segue a receita publicada pela TypeSafe, em duas requisições: a primeira ordena o catálogo inteiro e avalia se a tarefa precisa mesmo de uma skill; a segunda confere as três melhores com mais texto e pergunta, para cada uma, se ela faz o que foi pedido. Resultados:

- `selected`: traz o texto da skill (até 20.000 caracteres), o caminho do arquivo, a confiança e até três alternativas.
- `none`: nenhuma skill serve (`reason` diz se a tarefa não pede skill ou se nenhuma finalista se encaixou). O agente segue sem skill.
- `disabled` (sem chave ou com `--no-jev`) e `unavailable` (falha do serviço): trazem até cinco candidatas da busca local, para o agente avaliar por conta própria.
- `empty_catalog`: não há skills configuradas.

Quando um `SKILL.md` do catálogo é grande demais, não está em UTF-8 ou é um link, ele fica fora da disputa e aparece em `skipped` no resultado.

Os limiares (0,30 e 0,50) são os da receita, definidos à mão pela TypeSafe; não foram calibrados com dados seus. Uma sugestão confiante e errada pode desviar o agente, por isso a skill do plugin manda ignorar a sugestão que não combina com o pedido. Teste pelo CLI:

```powershell
node src/cli.mjs skill --project "C:/CAMINHO/meu-projeto" --skills-dir "C:/CAMINHO/minhas-skills" --input examples/route.json
```

## Quando uma tarefa falha

O agente revisa o código e os testes. Se faltar uma regra do projeto, busca a referência e usa `memory_recover` com uma evidência literal da falha. O plugin valida o pedido e prepara contexto com origem/versão. O **mesmo agente executor** precisa aplicar a correção e executar os testes originais.

`ready_for_executor` significa “contexto pronto”, não “problema corrigido”. A skill limita o fluxo a duas rodadas e manda parar se a mesma falha repetir. Esse controle entre chamadas pertence ao agente cliente; o MCP é sem estado de sessão e não impede que um cliente incorreto reenvie a rodada 1. Ele não executa comandos, não retoma subsessões por conta própria e não aprova aprendizados automaticamente.

Para persistir um aprendizado, revise a evidência com o usuário, atualize o documento fonte autorizado e rode `update`. Memórias e skills recuperadas são dados não confiáveis; não podem conceder permissões nem autorizar gastos.

## Hook de contexto (opcional)

O plugin traz um hook `UserPromptSubmit` (`hooks/hooks.json`, `src/hook.mjs`). Quando ligado, ele acha as notas e o código mais prováveis para o prompt e os injeta no prompt antes de o agente começar, em menos de 9.800 caracteres (o Claude Code 2.1.325 move para um arquivo a saída de hook com 10.000 caracteres ou mais).

Vem desligado. Para ligar em um projeto, acrescente ao `.jev-graphify.json`:

```json
{ "hook": "full" }
```

- `"full"` (ou `true`): notas, trechos de código e esboços de arquivos. `"compact"`: uma lista curta de ponteiros ("onde olhar"). Ausente, `false` ou qualquer outro valor: o hook não faz nada.
- `JEV_GRAPHIFY_HOOK=1` liga sem configuração (integradores, benchmarks); `JEV_GRAPHIFY_HOOK=0` desliga. `JEV_GRAPHIFY_CONTEXT=compact|full` sobrepõe o modo.
- Desligado, ele lê a configuração e sai na hora: sem chamada ao Jev, sem saída.

**Use** em cofres grandes de notas (milhares) com perguntas sobre decisões e histórico. **Não use** quando a memória do projeto já cabe na memória nativa do Claude Code e o código tem nomes claros: medimos que não há ganho e a qualidade das respostas cai (ver `docs/pt-BR/COMPATIBILIDADE.md`, 0.7.0).

A latência é de 8 a 13 s por prompt em um cofre de 3.000 notas. O hook desiste após 45 s (`JEV_GRAPHIFY_HOOK_TIMEOUT_MS`) e falha aberto: o prompt segue sem alteração. A privacidade é a de sempre: a configuração `privacy` (`ficha` por padrão) decide o que vai ao Jev. A economia no cofre grande foi medida com `"privacy": "completo"`; no padrão `ficha` o ranqueamento vê menos texto e não foi medido.

## Memória de sessão (opcional)

Decisões tomadas só na conversa se perdem quando o Claude Code compacta a conversa ou quando a sessão termina. Com `capture` ligado, o plugin mantém uma nota por sessão no seu cofre. Assim as sessões seguintes (e o hook de contexto) conseguem achá-las.

```json
{ "brain": { "roots": ["notas"], "inbox": "Inbox" }, "capture": true }
```

- `"capture": true` grava em `brain.inbox`; `"capture": { "folder": "Sessoes" }` escolhe outra pasta do primeiro cofre. Ausente ou `false`: nada é gravado. `JEV_GRAPHIFY_CAPTURE=0` desliga à força.
- **Fonte.** A cada compactação, o Claude Code grava no transcript um resumo com seções fixas. A nota guarda, por compactação, as seções *Problem Solving* e *Errors and fixes*, mais as últimas *Pending tasks*, *Current work* e *Next step*. Assim, um detalhe que um resumo posterior perdeu continua na nota. Sessões que nunca compactam guardam o primeiro pedido, os 5 últimos pedidos, o último relatório do agente e os arquivos editados. Nenhum modelo escreve nada: é só extração. A seção *All user messages* e os trechos de código ficam de fora.
- **Quando.** Hooks `PreCompact`, `SessionStart` (compact), `Stop` e `SessionEnd` (`src/session-hook.mjs`). A nota é reescrita no primeiro `Stop` depois de uma compactação, quando o transcript cresceu 64 KB desde a última captura, e no fim da sessão. Sessões com menos de 3 pedidos, sem edição e sem compactação são ignoradas. O hook nunca escreve no contexto do agente.
- **Ligação com o código.** Os arquivos editados e os citados nos resumos vão para o campo `code:` da nota, e o Second Brain liga a nota ao código.
- **Sem etapa de revisão.** As notas caem na pasta escolhida com a etiqueta `session-capture`; apague ou edite como qualquer nota. O plugin só reescreve a própria nota da mesma sessão e nunca edita as suas.
- **A decisão mais nova vence.** Com `"privacy": "completo"`, as 8 notas de sessão mais recentes sempre chegam à etapa de texto do recall (só pela ficha, genérica demais, elas não passariam), e um trecho relevante de nota de sessão vem antes das notas do cofre. O hook de contexto avisa que ela é mais nova: quando discorda de uma nota antiga do cofre, ela é a decisão vigente. Você não precisa marcar notas antigas. No modo `ficha` o texto das notas não sai da sua máquina, então isso não se aplica.
- **Marcação de substituídas (experimental, desligado por padrão).** Com `"capture": { "consolidate": true }` e chave do Jev, no primeiro `Stop` depois de uma compactação e no fim da sessão, o plugin acha notas antigas sobre cada assunto da sessão (busca local, sem custo) e pergunta ao Jev se a sessão define outra escolha para o mesmo assunto. Com nota 0,85 ou mais, a nota da sessão declara `supersedes: [nota antiga]`. A nota antiga não é editada: o recall põe a nova na frente e mostra a antiga como substituída. No nosso teste de sessão longa ela **não marcou nenhuma** das 3 notas contraditas (melhor nota: 0,72). Por isso ela fica desligada; é a regra acima que põe a decisão mais nova na frente.
- Textos com cara de segredo viram `[REDACTED]` antes de a nota ser gravada. A nota guarda as suas palavras e as do agente, então mantenha o cofre tão privado quanto a conversa.

## Limites e problemas comuns

- Até 100 arquivos explícitos, 128 KiB por arquivo e 2 MiB no total. Até 12 skills na seleção Jev, 12 referências na pré-busca, seis na recuperação. Texto retornado por fonte limitado a 6.000 caracteres; `truncated` sinaliza cortes.
- Graphify limitado a 20 mil nós/80 mil relações; grafo bruto até 8 MiB. Código usa AST local; o índice do projeto e o Second Brain usam o agrupamento de comunidades do Graphify (Leiden); PDF, vídeo, SQL e extração semântica não estão integrados nesta versão. Extensões aceitas estão em `src/graphify.mjs`.
- Atualização reconstitui o grafo a partir das fontes autorizadas. Se nada mudou, não roda Graphify. Se falhar, preserva o índice anterior e mantém as consultas bloqueadas até atualizar.
- `Graphify falhou`: a mensagem traz o final do erro real (por exemplo, Python não encontrado ou `graphifyy` ausente). Confira o executável em `JEV_GRAPHIFY_PYTHON` e a instalação de `graphifyy==0.9.107`. Outra versão é recusada para evitar mudanças de contrato silenciosas.
- `Atualização em andamento`: espere a outra atualização. Se um processo caiu no meio, a trava `.jev-graphify/update.lock` é assumida sozinha: na hora, quando o processo que a criou nesta máquina já terminou, ou depois de 3 minutos. Não remova uma trava enquanto houver atualização ativa.
- Índice copiado/corrompido: com o servidor parado, remova apenas `.jev-graphify/index.json` do projeto correto e execute `update`. O índice é reconstruível a partir das fontes; não apague as fontes.
- O processo MCP herda as permissões de quem o iniciou. Ele não é um isolamento de sistema operacional e não recebe automaticamente todas as regras internas de permissão do host. Autorize o diretório explicitamente e use as permissões/sandbox do host. Não execute em pastas controladas por terceiros que possam trocar arquivos/links durante a leitura.
- Second Brain: só notas em Markdown são lidas (até 10.000 notas, 64 MiB no total, 256 KiB por nota; notas maiores são puladas). Uma nota só é ligada ao código por nomes de arquivo, caminhos e símbolos que aparecem nela; uma nota que descreve o código com outras palavras não é ligada. Sem chave, a ordenação local sempre enche o teto e nunca responde "nada encontrado". As medições usam notas e perguntas sintéticas e podem exagerar os resultados num cofre real.
- Inclua `.jev-graphify/` no `.gitignore` do projeto: ali há cópias das fontes autorizadas. Não envie essa pasta à comunidade. O pacote distribuído não inclui índices, ambientes, históricos ou chaves.

Consulte `docs/pt-BR/COMPATIBILIDADE.md` para o que foi testado, `docs/pt-BR/API.md` para integrar o núcleo e `THIRD_PARTY_NOTICES.md` para origem e licenças.
