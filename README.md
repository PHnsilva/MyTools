# SlothTools

Central local para escolher qual ferramenta da fam�lia Sloth usar com o Codex.

O SlothTools re�ne quatro reposit�rios independentes em uma interface �nica. O seletor deixa expl�cita a ferramenta escolhida e copia uma instru�ao curta para voc� colar no Codex. O c�digo e as instru�oes de cada ferramenta continuam no pr�prio reposit�rio.

## Ferramentas

| Ferramenta | Para que serve | Reposit�rio |
| --- | --- | --- |
| **SLOTHPrototypa** | Transformar requisitos e fluxos em wireframes. | [PHnsilva/SLOTHPrototypa](https://github.com/PHnsilva/SLOTHPrototypa) |
| **SLOTH-ScriptuForge** | Estruturar e manter documenta�ao de projetos. | [PHnsilva/SLOTH-ScriptuForge](https://github.com/PHnsilva/SLOTH-ScriptuForge) |
| **SLOTHDraftus** | Organizar GitHub Projects entre reposit�rios e organiza�oes. | [PHnsilva/SLOTHDraftus](https://github.com/PHnsilva/SLOTHDraftus) |
| **SLOTHNodiagramn** | Gerar diagramas C4 de implanta�ao a partir de JSON. | [PHnsilva/SLOTHNodiagramn](https://github.com/PHnsilva/SLOTHNodiagramn) |

## Instalar as quatro ferramentas

No Windows, instale o Git e tenha acesso aos reposit�rios privados da fam�lia. Depois, na pasta do SlothTools, execute:

```powershell
./install.ps1
```

O instalador clona ou atualiza os quatro reposit�rios em `tools/`. Ele prepara as depend�ncias do SLOTHNodiagramn com `npm ci --ignore-scripts`; essa ferramenta requer Node.js 24 LTS ou superior. Os demais reposit�rios nao recebem comandos de instala�ao presumidos.

Os reposit�rios SLOTHPrototypa, SLOTH-ScriptuForge e SLOTHDraftus sao privados. Se o Git pedir autentica�ao ou negar acesso, entre no GitHub com uma conta que tenha acesso a eles e rode o instalador novamente.

O instalador baixa o conte�do publicado na branch principal de cada reposit�rio. Arquivos que existam apenas em uma instala�ao local nao sao copiados automaticamente; publique-os no reposit�rio correspondente antes de instalar em outra m�quina.

## Abrir e escolher uma ferramenta

Abra `index.html` no navegador ou execute:

```powershell
./Open-SlothTools.ps1
```

Selecione uma ferramenta e use **Copiar instru�ao para o Codex**. Cole a instru�ao no chat do Codex para direcionar a tarefa ao reposit�rio local correspondente. A interface funciona sem servidor, depend�ncias web ou conexao com a internet.

> O seletor nao executa as ferramentas sozinho. O Codex usa os arquivos e as instru�oes de cada reposit�rio instalado em `tools/`.

## Atualizar

Execute `./install.ps1` novamente. O instalador faz `git pull --ff-only` nos clones existentes e recusa substituir uma pasta que nao seja um clone Git.


