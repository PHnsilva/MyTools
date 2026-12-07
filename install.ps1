$ErrorActionPreference = 'Stop'

$tools = @(
    [pscustomobject]@{
        Name = 'SLOTHPrototypa'
        Repository = 'https://github.com/PHnsilva/SLOTHPrototypa.git'
    }
    [pscustomobject]@{
        Name = 'SLOTH-ScriptuForge'
        Repository = 'https://github.com/PHnsilva/SLOTH-ScriptuForge.git'
    }
    [pscustomobject]@{
        Name = 'SLOTHDraftus'
        Repository = 'https://github.com/PHnsilva/SLOTHDraftus.git'
    }
    [pscustomobject]@{
        Name = 'SLOTHNodiagramn'
        Repository = 'https://github.com/PHnsilva/SLOTHNodiagramn.git'
    }
)

$gitCommand = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitCommand) {
    throw 'Git nao foi encontrado. Instale o Git for Windows e abra um novo terminal.'
}

$toolsRoot = Join-Path $PSScriptRoot 'tools'
New-Item -ItemType Directory -Path $toolsRoot -Force | Out-Null
$failures = [System.Collections.Generic.List[string]]::new()
$successfulTools = [System.Collections.Generic.List[string]]::new()

foreach ($tool in $tools) {
    $destination = Join-Path $toolsRoot $tool.Name

    try {
        if (Test-Path -LiteralPath $destination) {
            $gitMetadata = Join-Path $destination '.git'
            if (-not (Test-Path -LiteralPath $gitMetadata)) {
                throw "A pasta j� existe e nao � um clone Git: $destination"
            }

            $remote = git -C $destination remote get-url origin
            if ($LASTEXITCODE -ne 0) {
                throw 'Nao foi poss�vel consultar o remoto origin.'
            }
            if ($remote.TrimEnd('/') -ne $tool.Repository.TrimEnd('/')) {
                throw "O origin atual nao corresponde ao reposit�rio esperado: $remote"
            }

            Write-Host "Atualizando $($tool.Name)..."
            git -C $destination pull --ff-only
            if ($LASTEXITCODE -ne 0) {
                throw 'git pull falhou.'
            }
        }
        else {
            Write-Host "Instalando $($tool.Name)..."
            git clone --depth 1 $tool.Repository $destination
            if ($LASTEXITCODE -ne 0) {
                throw 'git clone falhou. Confira o acesso ao reposit�rio e tente novamente.'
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

$diagramTool = Join-Path $toolsRoot 'SLOTHNodiagramn'
$packageJson = Join-Path $diagramTool 'package.json'
if ((Test-Path -LiteralPath $packageJson -PathType Leaf) -and ($successfulTools -contains 'SLOTHNodiagramn')) {
    $npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $npmCommand) {
        $failures.Add('SLOTHNodiagramn: npm.cmd nao foi encontrado. Instale Node.js 24 LTS ou superior e rode o instalador novamente.')
    }
    else {
        Write-Host 'Preparando depend�ncias de SLOTHNodiagramn...'
        npm.cmd --prefix $diagramTool ci --ignore-scripts
        if ($LASTEXITCODE -ne 0) {
            $failures.Add('SLOTHNodiagramn: npm ci falhou.')
        }
    }
}

if ($failures.Count -gt 0) {
    Write-Host ''
    Write-Host 'Instala�ao conclu�da com pend�ncias:'
    $failures | ForEach-Object { Write-Host " - $_" }
    exit 1
}

Write-Host ''
Write-Host 'As quatro ferramentas foram instaladas/atualizadas em:'
Write-Host $toolsRoot


