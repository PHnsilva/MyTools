$ErrorActionPreference = 'Stop'

$tools = @(
    [pscustomobject]@{
        Name = 'Prototypa'
        Repository = 'https://github.com/PHnsilva/Prototypa.git'
    }
    [pscustomobject]@{
        Name = 'Dodocx'
        Repository = 'https://github.com/PHnsilva/Dodocx.git'
    }
    [pscustomobject]@{
        Name = 'Draftus'
        Repository = 'https://github.com/PHnsilva/Draftus.git'
    }
    [pscustomobject]@{
        Name = 'Nodiagramn'
        Repository = 'https://github.com/PHnsilva/Nodiagramn.git'
    }
)

$gitCommand = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitCommand) {
    throw 'Git não foi encontrado. Instale o Git for Windows e abra um novo terminal.'
}

$toolsRoot = Join-Path $PSScriptRoot 'tools'
New-Item -ItemType Directory -Path $toolsRoot -Force | Out-Null
$failures = [System.Collections.Generic.List[string]]::new()
$successfulTools = [System.Collections.Generic.List[string]]::new()

function Get-RepositoryIdentity([string]$RemoteUrl) {
    $identity = $RemoteUrl.Trim()
    $identity = $identity -replace '^https?://github\.com/', ''
    $identity = $identity -replace '^ssh://git@github\.com/', ''
    $identity = $identity -replace '^git@github\.com:', ''
    $identity = $identity.TrimEnd('/')
    if ($identity.EndsWith('.git', [System.StringComparison]::OrdinalIgnoreCase)) {
        $identity = $identity.Substring(0, $identity.Length - 4)
    }
    return $identity.ToLowerInvariant()
}

foreach ($tool in $tools) {
    $destination = Join-Path $toolsRoot $tool.Name

    try {
        if (Test-Path -LiteralPath $destination) {
            $gitMetadata = Join-Path $destination '.git'
            if (-not (Test-Path -LiteralPath $gitMetadata)) {
                throw "A pasta já existe e não é um clone Git: $destination"
            }

            $remote = git -C $destination remote get-url origin
            if ($LASTEXITCODE -ne 0) {
                throw 'Não foi possível consultar o remoto origin.'
            }
            if ((Get-RepositoryIdentity $remote) -ne (Get-RepositoryIdentity $tool.Repository)) {
                throw "O origin atual não corresponde ao repositório esperado: $remote"
            }

            $workingTree = git -C $destination status --porcelain --untracked-files=all
            if ($LASTEXITCODE -ne 0) {
                throw 'Não foi possível conferir as alterações locais antes da atualização.'
            }
            if (-not [string]::IsNullOrWhiteSpace(($workingTree | Out-String).Trim())) {
                throw 'Há alterações locais não salvas. Elas foram preservadas; salve ou mova as alterações antes de atualizar.'
            }

            git -C $destination remote set-head origin --auto | Out-Null
            if ($LASTEXITCODE -ne 0) {
                throw 'Não foi possível descobrir a branch padrão atual do repositório remoto.'
            }
            $defaultRemoteBranch = git -C $destination symbolic-ref --quiet --short refs/remotes/origin/HEAD
            if ($LASTEXITCODE -ne 0 -or -not $defaultRemoteBranch.StartsWith('origin/')) {
                throw 'Não foi possível identificar a branch padrão do remoto origin.'
            }
            $defaultBranch = $defaultRemoteBranch.Substring('origin/'.Length)

            $currentBranch = git -C $destination branch --show-current
            if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($currentBranch)) {
                throw 'O clone está em estado detached HEAD. A atualização foi interrompida para preservar o checkout.'
            }
            if ($currentBranch.Trim() -ne $defaultBranch) {
                throw "O clone está na branch '$($currentBranch.Trim())', mas a branch padrão remota é '$defaultBranch'. A branch local foi preservada."
            }

            Write-Host "Atualizando $($tool.Name)..."
            git -C $destination pull --ff-only origin $defaultBranch
            if ($LASTEXITCODE -ne 0) {
                throw "A atualização fast-forward da branch padrão '$defaultBranch' falhou. O checkout local foi preservado."
            }
        }
        else {
            Write-Host "Instalando $($tool.Name)..."
            git clone --depth 1 $tool.Repository $destination
            if ($LASTEXITCODE -ne 0) {
                throw 'git clone falhou. Confira o acesso ao repositório e tente novamente.'
            }
        }

        Write-Host "OK: $($tool.Name)"
        $successfulTools.Add($tool.Name)
    }
    catch {
        $message = "$($tool.Name): $($_.Exception.Message)"
        $failures.Add($message)
        Write-Warning $message
    }
}

$diagramTool = Join-Path $toolsRoot 'Nodiagramn'
$packageJson = Join-Path $diagramTool 'package.json'
if ((Test-Path -LiteralPath $packageJson -PathType Leaf) -and ($successfulTools -contains 'Nodiagramn')) {
    $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
    $nodeReady = $false
    if (-not $nodeCommand) {
        $failures.Add('Nodiagramn: node não foi encontrado. Instale Node.js 24 ou superior e rode o instalador novamente.')
    }
    else {
        $nodeVersionOutput = & $nodeCommand.Source --version
        if ($LASTEXITCODE -ne 0 -or $nodeVersionOutput -notmatch '^v?(\d+)\.') {
            $failures.Add('Nodiagramn: não foi possível identificar a versão do Node.js instalado.')
        }
        elseif ([int]$Matches[1] -lt 24) {
            $failures.Add("Nodiagramn: Node.js $nodeVersionOutput encontrado; a versão 24 ou superior é necessária.")
        }
        else {
            $nodeReady = $true
        }
    }

    $npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $npmCommand) {
        $failures.Add('Nodiagramn: npm.cmd não foi encontrado. Instale Node.js 24 ou superior e rode o instalador novamente.')
    }
    elseif (-not $nodeReady) {
        Write-Host 'Dependências de Nodiagramn não foram preparadas porque Node.js 24 ou superior não está disponível.'
    }
    else {
        Write-Host 'Preparando dependências de Nodiagramn...'
        npm.cmd --prefix $diagramTool ci --ignore-scripts
        if ($LASTEXITCODE -ne 0) {
            $failures.Add('Nodiagramn: npm ci falhou.')
        }
    }
}

if ($failures.Count -gt 0) {
    Write-Host ''
    Write-Host 'Instalação concluída com pendências:'
    $failures | ForEach-Object { Write-Host " - $_" }
    exit 1
}

Write-Host ''
Write-Host 'As quatro ferramentas foram instaladas/atualizadas em:'
Write-Host $toolsRoot


