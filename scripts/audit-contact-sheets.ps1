param([Parameter(Mandatory)][string]$Directory)
Add-Type -AssemblyName System.Drawing
foreach ($kind in @('desktop', 'tablet', 'mobile')) {
    $list = @(Get-ChildItem -LiteralPath $Directory -Filter "$kind-*.jpg" | Sort-Object Name)
    for ($offset = 0; $offset -lt $list.Count; $offset += 15) {
        $subset = @($list | Select-Object -Skip $offset -First 15)
        $sheet = [Drawing.Bitmap]::new(1280, 660)
        $canvas = [Drawing.Graphics]::FromImage($sheet)
        $canvas.Clear([Drawing.Color]::WhiteSmoke)
        $font = [Drawing.Font]::new('Arial', 10)
        try {
            for ($i = 0; $i -lt $subset.Count; $i++) {
                $image = [Drawing.Image]::FromFile($subset[$i].FullName)
                try {
                    $x = ($i % 5) * 256 + 5
                    $y = [Math]::Floor($i / 5) * 220 + 4
                    $height = [Math]::Min($image.Height, @{'desktop'=1000;'tablet'=1024;'mobile'=844}[$kind])
                    $scale = [Math]::Min(246 / $image.Width, 195 / $height)
                    $width = [int]($image.Width * $scale)
                    $dest = [Drawing.Rectangle]::new([int]$x,[int]$y,$width,[int]($height * $scale))
                    $canvas.DrawImage($image,$dest,0,0,$image.Width,$height,[Drawing.GraphicsUnit]::Pixel)
                    $canvas.DrawString(($subset[$i].BaseName -replace "^$kind-",""),$font,[Drawing.Brushes]::Black,[float]$x,[float]($y+197))
                } finally { $image.Dispose() }
            }
            $sheet.Save((Join-Path $Directory "$kind-sheet-$($offset / 15 + 1).png"))
        } finally { $font.Dispose(); $canvas.Dispose(); $sheet.Dispose() }
    }
}
