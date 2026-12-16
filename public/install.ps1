& {
    $ErrorActionPreference = 'Stop'
    $version = '0.2.0'
    $cpu = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
    switch ($cpu) {
        'AMD64' { $arch = 'amd64'; $digest = 'fa43fc5f49137daca39e69856fe9b96f965635e18d750b76293446152b0337ce' }
        'ARM64' { $arch = 'arm64'; $digest = '7d2f0996ec20a008e24c30c7f9b462dd3919809d83ff7d1509fad0fd6c111437' }
        default { throw 'Kozar requires an ARM64 or x86-64 processor.' }
    }
    $temp = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
    $archive = Join-Path $temp 'kozar.zip'
    $bin = Join-Path $env:LOCALAPPDATA 'Kozar\bin'
    New-Item -ItemType Directory -Path $temp | Out-Null
    try {
        $url = "https://github.com/razeevascx/kozar/releases/download/kozar-cli-v$version/kozar_${version}_windows_${arch}.zip"
        Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $archive
        if ((Get-FileHash -Algorithm SHA256 -LiteralPath $archive).Hash -ne $digest) {
            throw 'Kozar checksum verification failed.'
        }
        Expand-Archive -LiteralPath $archive -DestinationPath $temp
        New-Item -ItemType Directory -Force -Path $bin | Out-Null
        Copy-Item -LiteralPath (Join-Path $temp 'kozar.exe') -Destination $bin -Force
        $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
        if ($bin -notin ($userPath -split ';')) {
            [Environment]::SetEnvironmentVariable('Path', "$userPath;$bin", 'User')
        }
        $env:Path = "$bin;$env:Path"
        Write-Output "Installed Kozar $version in $bin"
    } finally {
        Remove-Item -LiteralPath $temp -Recurse -Force
    }
}
