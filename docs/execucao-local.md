# Execução local da sequência principal

O comando `run-local` executa Dodocx, Nodiagramn e a prévia do Draftus usando as CLIs instaladas. A entrada estruturada do Dodocx deve ter sido preparada e revisada antes. O diagrama usa contexto explícito para atores ou topologia quando a notação exigir. A ferramenta não deduz decisões arquiteturais a partir de prosa.

Configure os caminhos locais em `mytools.local.json` conforme o [guia do fluxo](fluxo.md). O arquivo de execução fica na pasta do projeto e usa caminhos relativos a ela. Um exemplo de configuração está em [execucao-local.json](../examples/fluxo/execucao-local.json).

~~~powershell
node .\fluxo-cli.cjs run-local C:\Projetos\Agenda\fluxo.json --config entradas/execucao-local.json
~~~

O comando retorna o plano, a revisão e o SHA-256 dos bytes do plano. Abra a revisão e confira o repositório de destino antes de autorizar. A primeira execução não escreve no GitHub.

~~~powershell
node .\fluxo-cli.cjs run-local C:\Projetos\Agenda\fluxo.json --config entradas/execucao-local.json --apply-github --account LOGIN --approve-plan-sha256 HASH
~~~

A autorização exige o hash exato da prévia. O Draftus verifica a conta e aplica o plano. O MyTools só conclui a etapa quando o resultado satisfaz o contrato e não contém pendências. Se a aplicação falhar ou retornar pendências, confira o journal e os recursos remotos antes de retomar. O comando preserva saídas existentes e não apaga arquivos para tentar novamente.

O estado local é gravado ao lado da configuração com o sufixo `.run-state.json`. Mudanças nas entradas exigem revisão desse estado e uma nova execução em caminhos livres. A trava local impede execuções simultâneas. Se o processo for interrompido, confirme que ele terminou antes de remover uma trava remanescente. O journal deve ser preservado para retomar operações do Draftus.

Para devolver os resultados à documentação, configure o manifesto de sincronização e os destinos conforme o [exemplo](../examples/fluxo/sincronizacao.json). Os documentos precisam conter as regiões gerenciadas pelo Dodocx. Confira os resultados e as aprovações no manifesto antes de executar

~~~powershell
node .\fluxo-cli.cjs run-local C:\Projetos\Agenda\fluxo.json --config entradas/execucao-local.json --sync-docs
~~~

A sincronização gera uma prévia, aplica as mudanças locais e registra o recibo no fluxo. Ela não publica no GitHub. Revisões, modelagem independente e rotas parciais continuam disponíveis pelas CLIs próprias e pelo registro do fluxo.
