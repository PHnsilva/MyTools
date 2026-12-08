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
            $remoteNormalized = $remote.Trim().TrimEnd('/')
            $expectedNormalized = $tool.Repository.TrimEnd('/')
            if ($remoteNormalized.EndsWith('.git')) {
                $remoteNormalized = $remoteNormalized.Substring(0, $remoteNormalized.Length - 4)
            }
            if ($expectedNormalized.EndsWith('.git')) {
                $expectedNormalized = $expectedNormalized.Substring(0, $expectedNormalized.Length - 4)
            }
            if ($remoteNormalized.TrimEnd('/') -ne $expectedNormalized.TrimEnd('/')) {
                throw "O origin atual não corresponde ao repositório esperado: $remote"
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
    $npmCommand = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if (-not $npmCommand) {
        $failures.Add('Nodiagramn: npm.cmd não foi encontrado. Instale Node.js 24 LTS ou superior e rode o instalador novamente.')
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


