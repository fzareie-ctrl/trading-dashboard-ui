# Converts the master Excel + optional per-project ZIP into public/data/portfolio-from-zip.json
# Source of truth is sheet named "1" in the master Excel. "Total" row is ignored.
# Sales from column N. Costs from columns:
#   P base purchase, R shipping, S size cost, T guarantee, U commission, V reported total cost.
# Purchase per project = sum(P/R/S/T/U); reported V kept in breakdown. Status from column E (بله/خیر).

param(
  [string]$ZipPath = "$(Split-Path -Parent $PSScriptRoot)/data/Files.zip",
  [string]$OutputPath = "$(Split-Path -Parent $PSScriptRoot)/public/data/portfolio-from-zip.json",
  [string]$MasterExcelPath = "$(Split-Path -Parent $PSScriptRoot)/data/Data 2025-11-22.xlsx"
)

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Get-ColumnIndex {
  param([string]$cellRef)
  if (-not $cellRef) { return $null }
  $letters = ([regex]::Match($cellRef,'^[A-Z]+')).Value
  if (-not $letters) { return $null }
  $idx = 0
  foreach ($ch in $letters.ToCharArray()) { $idx = $idx * 26 + ([int][char]$ch - 64) }
  return $idx - 1
}

function To-Number {
  param($value)
  if (-not $value) { return 0 }
  $s = [string]$value
  # Convert Arabic-Indic and Eastern-Arabic digits to ASCII
  $s = $s -replace '[\u0660-\u0669]', { param($m) ([int][char]$m.Value[0] - 1632) }
  $s = $s -replace '[\u06F0-\u06F9]', { param($m) ([int][char]$m.Value[0] - 1776) }
  # Normalize decimal separator and remove thousand separators
  $s = $s.Replace('٫','.')
  $s = $s.Replace(',','')
  $n = 0
  if ([double]::TryParse($s, [System.Globalization.NumberStyles]::Any, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$n)) {
    return [double]$n
  }
  return 0
}

function ExcelSerial-ToDate {
  param($serial)
  if (-not $serial) { return $null }
  try { return ([datetime]'1899-12-30').AddDays([double]$serial).ToString('yyyy-MM-dd') } catch { return $null }
}

function Get-DaysOverdue {
  param([string]$deliveryDateStr)
  if (-not $deliveryDateStr) { return 0 }
  try {
    $d = [datetime]::Parse($deliveryDateStr)
    $delta = (Get-Date).Date - $d.Date
    return [math]::Max([int][math]::Floor($delta.TotalDays), 0)
  } catch {
    return 0
  }
}

# Load sheet "1": A code, B customer, C term, D product, E settled (بله/خیر),
# N sales, Q base purchase, R shipping, S size cost, T guarantee, U commission, V reported total cost, S origin (legacy col 18)
function Load-Sheet1 {
  param([string]$excelPath)
  $result = @{}
  if (-not (Test-Path $excelPath)) { return $result }

  try {
    $fs = [System.IO.File]::Open($excelPath, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
    $zip = [System.IO.Compression.ZipArchive]::new($fs, [System.IO.Compression.ZipArchiveMode]::Read)

    $shared = @{}
    $sharedEntry = $zip.GetEntry('xl/sharedStrings.xml')
    if ($sharedEntry) {
      $rr = [System.IO.StreamReader]::new($sharedEntry.Open())
      [xml]$ss = $rr.ReadToEnd()
      $rr.Close()
      $nsS = New-Object System.Xml.XmlNamespaceManager($ss.NameTable)
      $nsS.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')
      $i = 0
      foreach ($si in $ss.SelectNodes('//a:si',$nsS)) { $shared[$i] = $si.InnerText; $i++ }
    }

    function Get-CellVal($c, $ns, $sharedMap) {
      $t = $c.GetAttribute('t')
      $vNode = $c.SelectSingleNode('a:v',$ns)
      $v = if ($vNode) { $vNode.InnerText } else { '' }
      if ($t -eq 's' -and $v -ne '') { return $sharedMap[[int]$v] }
      return $v
    }

    $sheetEntry = $zip.GetEntry('xl/worksheets/sheet1.xml')
    if ($sheetEntry) {
      $sr = [System.IO.StreamReader]::new($sheetEntry.Open())
      [xml]$sheet = $sr.ReadToEnd()
      $sr.Close()
      $ns = New-Object System.Xml.XmlNamespaceManager($sheet.NameTable)
      $ns.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')
      $rows = $sheet.SelectNodes('//a:sheetData/a:row',$ns) | Select-Object -Skip 1
      $errors = @()
      foreach ($row in $rows) {
        $cells = @()
        foreach ($c in $row.SelectNodes('a:c',$ns)) {
          $colIndex = Get-ColumnIndex $c.GetAttribute('r')
          if ($colIndex -eq $null) { continue }
          $val = Get-CellVal $c $ns $shared
          while ($cells.Count -le $colIndex) { $cells += '' }
          $cells[$colIndex] = $val
        }
        if ($cells.Count -lt 2) { continue }
        $code = ($cells[0]).ToString().Trim()
        if (-not $code) { continue }
        if ($code -match '^(?i)total$') { continue }

        $settledRaw = if ($cells.Count -gt 4) { [string]$cells[4] } else { '' }
        $settledClean = ($settledRaw -replace '[\s\u00A0\u200f\u200e]','').Trim()
        $yesValue = [string]::Join('', ([char]0x0628),([char]0x0644),([char]0x0647))
        $isSettled = $settledClean -eq $yesValue

        $startDateVal = if ($cells.Count -gt 7) { To-Number $cells[7] } else { 0 }
        $startDate = if ($startDateVal -gt 0) { ExcelSerial-ToDate $startDateVal } else { $null }
        $deliveryVal = if ($cells.Count -gt 8) { To-Number $cells[8] } else { 0 }
        $deliveryDate = if ($deliveryVal -gt 0) { ExcelSerial-ToDate $deliveryVal } else { $null }
        $settlementVal = if ($cells.Count -gt 9) { To-Number $cells[9] } else { 0 }
        $settlementDate = if ($settlementVal -gt 0) { ExcelSerial-ToDate $settlementVal } else { $null }

        $basePurchase = if ($cells.Count -gt 16) { To-Number $cells[16] } else { 0 }
        $shipping     = if ($cells.Count -gt 17) { To-Number $cells[17] } else { 0 }
        $sizeCost     = if ($cells.Count -gt 18) { To-Number $cells[18] } else { 0 }
        $guarantee    = if ($cells.Count -gt 19) { To-Number $cells[19] } else { 0 }
        $commission   = if ($cells.Count -gt 20) { To-Number $cells[20] } else { 0 }
        $totalCost    = if ($cells.Count -gt 21) { To-Number $cells[21] } else { 0 }

        $sumParts = $basePurchase + $shipping + $sizeCost + $guarantee + $commission
        if ([math]::Abs($sumParts - $totalCost) -gt 0.01) {
          $errors += ("Cost mismatch for code {0}: sum(P/R/S/T/U)={1} vs V={2}" -f $code,$sumParts,$totalCost)
        }

        $result[$code] = @{
          customer = if ($cells.Count -gt 1) { $cells[1] } else { '' }
          term     = if ($cells.Count -gt 2) { $cells[2] } else { '' }
          product  = if ($cells.Count -gt 3) { $cells[3] } else { '' }
          settledRaw = $settledRaw
          settled  = $isSettled
          sales    = if ($cells.Count -gt 13) { To-Number $cells[13] } else { 0 }
          purchase = $sumParts
          purchaseBreakdown = @{
            base       = $basePurchase
            shipping   = $shipping
            sizeCost   = $sizeCost
            guarantee  = $guarantee
            commission = $commission
            reported   = $totalCost
            sumParts   = $sumParts
          }
          origin   = if ($cells.Count -gt 18) { $cells[18] } else { '' }
          startDate = $startDate
          deliveryDate = $deliveryDate
          settlementDate = $settlementDate
        }
      }
      if ($errors.Count -gt 0) {
        Write-Warning ("Purchase breakdown mismatches (using sum of P/R/S/T/U as purchase): " + ($errors -join '; '))
      }
    }

    $zip.Dispose(); $fs.Dispose()
  } catch { throw }

  return $result
}

# Load sheet "2" (in-progress projects): A code, B customer, C term, D product, G sales,
# J base purchase, K shipping, L other costs, M guarantee, Q planned delivery, R origin country, S goods location.
function Load-Sheet2 {
  param([string]$excelPath)
  $result = @{}
  if (-not (Test-Path $excelPath)) { return $result }

  try {
    $fs = [System.IO.File]::Open($excelPath, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
    $zip = [System.IO.Compression.ZipArchive]::new($fs, [System.IO.Compression.ZipArchiveMode]::Read)

    $shared = @{}
    $sharedEntry = $zip.GetEntry('xl/sharedStrings.xml')
    if ($sharedEntry) {
      $rr = [System.IO.StreamReader]::new($sharedEntry.Open())
      [xml]$ss = $rr.ReadToEnd()
      $rr.Close()
      $nsS = New-Object System.Xml.XmlNamespaceManager($ss.NameTable)
      $nsS.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')
      $i = 0
      foreach ($si in $ss.SelectNodes('//a:si',$nsS)) { $shared[$i] = $si.InnerText; $i++ }
    }

    function Get-CellVal2($c, $ns, $sharedMap) {
      $t = $c.GetAttribute('t')
      $vNode = $c.SelectSingleNode('a:v',$ns)
      $v = if ($vNode) { $vNode.InnerText } else { '' }
      if ($t -eq 's' -and $v -ne '') { return $sharedMap[[int]$v] }
      return $v
    }

    $sheetEntry = $zip.GetEntry('xl/worksheets/sheet2.xml')
    if ($sheetEntry) {
      $sr = [System.IO.StreamReader]::new($sheetEntry.Open())
      [xml]$sheet = $sr.ReadToEnd()
      $sr.Close()
      $ns = New-Object System.Xml.XmlNamespaceManager($sheet.NameTable)
      $ns.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')
      $rows = $sheet.SelectNodes('//a:sheetData/a:row',$ns) | Select-Object -Skip 1
      foreach ($row in $rows) {
        $cells = @()
        foreach ($c in $row.SelectNodes('a:c',$ns)) {
          $colIndex = Get-ColumnIndex $c.GetAttribute('r')
          if ($colIndex -eq $null) { continue }
          $val = Get-CellVal2 $c $ns $shared
          while ($cells.Count -le $colIndex) { $cells += '' }
          $cells[$colIndex] = $val
        }
        if ($cells.Count -lt 1) { continue }
        $code = ($cells[0]).ToString().Trim()
        if (-not $code) { continue }
        if ($code -match '^(?i)total$') { continue }

        $customer = if ($cells.Count -gt 1) { $cells[1] } else { '' }
        $term = if ($cells.Count -gt 2) { $cells[2] } else { '' }
        $product = if ($cells.Count -gt 3) { $cells[3] } else { '' }
        $sales = if ($cells.Count -gt 6) { To-Number $cells[6] } else { 0 }
        $basePurchase = if ($cells.Count -gt 9) { To-Number $cells[9] } else { 0 }
        $shipping     = if ($cells.Count -gt 10) { To-Number $cells[10] } else { 0 }
        $sizeCost     = if ($cells.Count -gt 11) { To-Number $cells[11] } else { 0 }
        $guarantee    = if ($cells.Count -gt 12) { To-Number $cells[12] } else { 0 }
        $commission   = 0
        $plannedDeliveryVal = if ($cells.Count -gt 16) { To-Number $cells[16] } else { 0 }
        $plannedDelivery = if ($plannedDeliveryVal -gt 0) { ExcelSerial-ToDate $plannedDeliveryVal } else { $null }
        $origin       = if ($cells.Count -gt 17) { $cells[17] } else { '' }
        $location     = if ($cells.Count -gt 18) { $cells[18] } else { '' }

        $sumParts = $basePurchase + $shipping + $sizeCost + $guarantee + $commission

        $result[$code] = @{
          customer = $customer
          term = $term
          product = $product
          sales = $sales
          purchase = $sumParts
          purchaseBreakdown = @{
            base       = $basePurchase
            shipping   = $shipping
            sizeCost   = $sizeCost
            guarantee  = $guarantee
            commission = $commission
            reported   = $sumParts
            sumParts   = $sumParts
          }
          origin = $origin
          location = $location
          plannedDelivery = $plannedDelivery
        }
      }
    }

    $zip.Dispose(); $fs.Dispose()
  } catch { throw }

  return $result
}

# Load sheet "3": B code, F delivery date, G receivable amount
function Load-Sheet3 {
  param([string]$excelPath)
  $result = @{}
  if (-not (Test-Path $excelPath)) { return $result }

  try {
    $fs = [System.IO.File]::Open($excelPath, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
    $zip = [System.IO.Compression.ZipArchive]::new($fs, [System.IO.Compression.ZipArchiveMode]::Read)

    $shared = @{}
    $sharedEntry = $zip.GetEntry('xl/sharedStrings.xml')
    if ($sharedEntry) {
      $rr = [System.IO.StreamReader]::new($sharedEntry.Open())
      [xml]$ss = $rr.ReadToEnd()
      $rr.Close()
      $nsS = New-Object System.Xml.XmlNamespaceManager($ss.NameTable)
      $nsS.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')
      $i = 0
      foreach ($si in $ss.SelectNodes('//a:si',$nsS)) { $shared[$i] = $si.InnerText; $i++ }
    }

    function Get-CellVal3($c, $ns, $sharedMap) {
      $t = $c.GetAttribute('t')
      $vNode = $c.SelectSingleNode('a:v',$ns)
      $v = if ($vNode) { $vNode.InnerText } else { '' }
      if ($t -eq 's' -and $v -ne '') { return $sharedMap[[int]$v] }
      return $v
    }

    $sheetEntry = $zip.GetEntry('xl/worksheets/sheet3.xml')
    if ($sheetEntry) {
      $sr = [System.IO.StreamReader]::new($sheetEntry.Open())
      [xml]$sheet = $sr.ReadToEnd()
      $sr.Close()
      $ns = New-Object System.Xml.XmlNamespaceManager($sheet.NameTable)
      $ns.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')
      $rows = $sheet.SelectNodes('//a:sheetData/a:row',$ns) | Select-Object -Skip 1
      foreach ($row in $rows) {
        $cells = @()
        foreach ($c in $row.SelectNodes('a:c',$ns)) {
          $colIndex = Get-ColumnIndex $c.GetAttribute('r')
          if ($colIndex -eq $null) { continue }
          $val = Get-CellVal3 $c $ns $shared
          while ($cells.Count -le $colIndex) { $cells += '' }
          $cells[$colIndex] = $val
        }
        if ($cells.Count -lt 2) { continue }
        $code = ($cells[1]).ToString().Trim()
        if (-not $code) { continue }
        if ($code -match '^(?i)total$') { continue }

        $deliveryVal = if ($cells.Count -gt 5) { To-Number $cells[5] } else { 0 }
        $deliveryDate = if ($deliveryVal -gt 0) { ExcelSerial-ToDate $deliveryVal } else { $null }
        $receivable = if ($cells.Count -gt 6) { To-Number $cells[6] } else { 0 }

        $result[$code] = @{
          receivable = $receivable
          deliveryDate = $deliveryDate
        }
      }
    }

    $zip.Dispose(); $fs.Dispose()
  } catch { throw }

  return $result
}

# Read rows from inner XLSX (sheet1 only)
function Get-XlsxRows {
  param([System.IO.Compression.ZipArchiveEntry]$Entry)

  $ms = New-Object System.IO.MemoryStream
  $entryStream = $Entry.Open()
  $entryStream.CopyTo($ms)
  $entryStream.Dispose()
  $ms.Position = 0

  $innerZip = New-Object System.IO.Compression.ZipArchive($ms)

  $sheetEntry = $innerZip.GetEntry('xl/worksheets/sheet1.xml')
  if (-not $sheetEntry) { $innerZip.Dispose(); return @() }
  $sheetReader = New-Object System.IO.StreamReader($sheetEntry.Open())
  [xml]$sheetXml = $sheetReader.ReadToEnd()
  $sheetReader.Dispose()

  $sharedStrings = @{}
  $sharedEntry = $innerZip.GetEntry('xl/sharedStrings.xml')
  if ($sharedEntry) {
    $sharedReader = New-Object System.IO.StreamReader($sharedEntry.Open())
    [xml]$sharedXml = $sharedReader.ReadToEnd()
    $sharedReader.Dispose()
    $nsShared = New-Object System.Xml.XmlNamespaceManager($sharedXml.NameTable)
    $nsShared.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')
    $i = 0
    foreach ($si in $sharedXml.SelectNodes('//a:si',$nsShared)) { $sharedStrings[$i] = $si.InnerText; $i++ }
  }

  $ns = New-Object System.Xml.XmlNamespaceManager($sheetXml.NameTable)
  $ns.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')
  $rows = @()
  foreach ($row in $sheetXml.SelectNodes('//a:sheetData/a:row',$ns)) {
    $cells = @()
    foreach ($c in $row.SelectNodes('a:c',$ns)) {
      $t = $c.GetAttribute('t')
      $vNode = $c.SelectSingleNode('a:v',$ns)
      $v = if ($vNode) { $vNode.InnerText } else { '' }
      if ($t -eq 's' -and $v -ne '') { $v = $sharedStrings[[int]$v] }
      $colIndex = Get-ColumnIndex $c.GetAttribute('r')
      if ($colIndex -eq $null) { continue }
      while ($cells.Count -le $colIndex) { $cells += '' }
      $cells[$colIndex] = $v
    }
    $rows += ,$cells
  }

  $innerZip.Dispose()
  return $rows
}

if (-not (Test-Path $MasterExcelPath)) { Write-Error "Master Excel not found: $MasterExcelPath"; exit 1 }

# Load sheet1 raw, then merge any "code - PartN" rows into a single base code (e.g., 230700 - Part1/Part2 -> 230700)
$sheet1Raw = Load-Sheet1 -excelPath $MasterExcelPath
$mergedSheet1 = @{}
$partGroups = @{}
foreach ($code in $sheet1Raw.Keys) {
  if ($code -like '*Part*') {
    $base = ($code -split 'Part')[0].Trim().Trim('-').Trim()
    if (-not $base) { $base = $code }
    if (-not $partGroups.ContainsKey($base)) { $partGroups[$base] = @() }
    $partGroups[$base] += $sheet1Raw[$code]
  } else {
    $mergedSheet1[$code] = $sheet1Raw[$code]
  }
}

foreach ($base in $partGroups.Keys) {
  $items = $partGroups[$base]
  if (-not $items -or $items.Count -eq 0) { continue }
  $first = $items[0]
  $allSettled = ($items | Where-Object { -not $_.settled }).Count -eq 0
  $salesSum = 0
  foreach ($it in $items) { if ($it.sales) { $salesSum += $it.sales } }

  $agg = @{
    base = 0; shipping = 0; sizeCost = 0; guarantee = 0; commission = 0; reported = 0; sumParts = 0
  }
  foreach ($it in $items) {
    if ($it.purchaseBreakdown.base)       { $agg.base       += $it.purchaseBreakdown.base }
    if ($it.purchaseBreakdown.shipping)   { $agg.shipping   += $it.purchaseBreakdown.shipping }
    if ($it.purchaseBreakdown.sizeCost)   { $agg.sizeCost   += $it.purchaseBreakdown.sizeCost }
    if ($it.purchaseBreakdown.guarantee)  { $agg.guarantee  += $it.purchaseBreakdown.guarantee }
    if ($it.purchaseBreakdown.commission) { $agg.commission += $it.purchaseBreakdown.commission }
    if ($it.purchaseBreakdown.reported)   { $agg.reported   += $it.purchaseBreakdown.reported }
    if ($it.purchaseBreakdown.sumParts)   { $agg.sumParts   += $it.purchaseBreakdown.sumParts }
  }

  $mergedSheet1[$base] = @{
    customer = $first.customer
    term     = $first.term
    product  = $first.product
    settled  = $allSettled
    sales    = $salesSum
    purchase = $agg.sumParts
    purchaseBreakdown = $agg
    origin   = $first.origin
    startDate = $first.startDate
    deliveryDate = $first.deliveryDate
    settlementDate = $first.settlementDate
  }
}

$sheet1Map = $mergedSheet1
$sheet2Map = Load-Sheet2 -excelPath $MasterExcelPath
$sheet3Map = Load-Sheet3 -excelPath $MasterExcelPath
$validCodes = [System.Collections.Generic.HashSet[string]]::new([string[]]($sheet1Map.Keys + $sheet2Map.Keys))

# Optional ZIP data for cashflows/NPV, but only for valid codes
$npvData = @{}
if (Test-Path $ZipPath) {
  $zip = [System.IO.Compression.ZipFile]::OpenRead($ZipPath)
  $entries = $zip.Entries | Where-Object { $_.FullName -like '*NPV-IRR-*.xlsx' }
  foreach ($entry in $entries) {
    $rows = Get-XlsxRows -Entry $entry
    if ($rows.Count -lt 2) { continue }
    $summary = $rows[1]
    $codeRaw = if ($summary.Count -gt 0) { $summary[0] } else { '' }
    $code = if ($codeRaw) { $codeRaw.ToString().Trim() } else { '' }
    if (-not $code -or -not $validCodes.Contains($code)) { continue }

    $npv = if ($summary.Count -gt 6) { To-Number $summary[6] } else { 0 }
    $irr = if ($summary.Count -gt 7) { To-Number $summary[7] } else { 0 }
    $npvAll = if ($summary.Count -gt 8) { To-Number $summary[8] } else { 0 }

    $cashRows = $rows | Select-Object -Skip 3
    $cashflows = @()
    $totalIn = 0
    $totalOut = 0
    foreach ($r in $cashRows) {
      if (-not $r -or $r.Count -lt 3) { continue }
      $tmp = 0
      if (-not ([double]::TryParse($r[0], [ref]$tmp))) { continue }
      $date = ExcelSerial-ToDate $r[0]
      $amount = To-Number $r[2]
      if ($amount -eq 0) { continue }
      $type = if ($amount -gt 0) { 'IN' } else { 'OUT' }
      $signedAmount = if ($type -eq 'IN') { $amount } else { -1 * [math]::Abs($amount) }
      if ($type -eq 'IN') { $totalIn += $amount } else { $totalOut += [math]::Abs($amount) }
      $cashflows += [pscustomobject]@{
        date     = $date
        type     = $type
        amount   = $signedAmount
        currency = 'USD'
        note     = $r[3]
      }
    }

    $npvData[$code] = @{
      npv = $npv; irr = $irr; npvAll = $npvAll;
      cashflows = $cashflows; totalIn = $totalIn; totalOut = $totalOut;
    }
  }
  $zip.Dispose()
}

$projects = @()
foreach ($code in $sheet1Map.Keys) {
  $cl = $sheet1Map[$code]
  $npvObj = if ($npvData.ContainsKey($code)) { $npvData[$code] } else { $null }
  $npv = if ($npvObj) { $npvObj.npv } else { 0 }
  $irr = if ($npvObj) { $npvObj.irr } else { 0 }
  $npvAll = if ($npvObj) { $npvObj.npvAll } else { 0 }
  $cashflows = if ($npvObj) { $npvObj.cashflows } else { @() }
  $totalIn = if ($npvObj) { $npvObj.totalIn } else { 0 }
  $totalOut = if ($npvObj) { $npvObj.totalOut } else { 0 }

  $product = $cl.product
  $customer = if ($cl.customer) { $cl.customer } else { 'UNKNOWN' }
  $name = if ($product) { $product } else { $customer }
  $status = if ($cl.settled) { 'DELIVERED_SETTLED' } else { 'DELIVERED_UNSETTLED' }
  $startDate = $cl.startDate
  $deliveryDate = $cl.deliveryDate
  $settlementDate = $cl.settlementDate
  $actualDelivery = $deliveryDate
  $recvInfo = if ($sheet3Map.ContainsKey($code)) { $sheet3Map[$code] } else { $null }
  $receivable = if ($recvInfo) { $recvInfo.receivable } else { 0 }
  $recvDate = if ($recvInfo) { $recvInfo.deliveryDate } else { $null }
  $effectiveDelivery = if ($recvDate) { $recvDate } elseif ($actualDelivery) { $actualDelivery } else { $startDate }
  $daysOverdue = if ($receivable -gt 0) { Get-DaysOverdue $effectiveDelivery } else { 0 }

  $project = [pscustomobject]@{
    id           = "$code"
    code         = "$code"
    name         = if ($name) { "$code - $name" } else { "$code" }
    customer     = @{ name = $customer; country = $null }
    productGroup = $product
    equipmentType= $product
    contract     = @{
      currency       = 'USD'
      salesAmount    = $cl.sales
      purchaseAmount = $cl.purchase
      term           = $cl.term
      origin         = $cl.origin
      purchaseBreakdown = $cl.purchaseBreakdown
    }
    dates        = @{ start = $startDate; plannedDelivery = $null; actualDelivery = $actualDelivery; settlement = $settlementDate }
    status       = $status
    progress     = $null
    progressPercent = $null
    financials   = @{
      npv            = $npv
      irr            = $irr
      npvAllPayments = $npvAll
      grossMargin    = $cl.sales - $cl.purchase
      totalInflow    = $totalIn
      totalOutflow   = $totalOut
      netCash        = $totalIn - $totalOut
      receivables    = $receivable
      payables       = 0
      otherCosts     = 0
      plannedCost    = $null
      actualCost     = $null
      daysOverdue    = $daysOverdue
    }
    risk        = @{ level = 'LOW'; tags = @(); notes = '' }
    milestones  = @()
    cashflows   = $cashflows
  }
  $projects += $project
}

# Add in-progress projects from sheet "2"
foreach ($code in $sheet2Map.Keys) {
  if ($sheet1Map.ContainsKey($code)) { continue } # avoid duplicates
  $cl = $sheet2Map[$code]
  $npvObj = if ($npvData.ContainsKey($code)) { $npvData[$code] } else { $null }
  $npv = if ($npvObj) { $npvObj.npv } else { 0 }
  $irr = if ($npvObj) { $npvObj.irr } else { 0 }
  $npvAll = if ($npvObj) { $npvObj.npvAll } else { 0 }
  $cashflows = if ($npvObj) { $npvObj.cashflows } else { @() }
  $totalIn = if ($npvObj) { $npvObj.totalIn } else { 0 }
  $totalOut = if ($npvObj) { $npvObj.totalOut } else { 0 }

  $product = $cl.product
  $customer = if ($cl.customer) { $cl.customer } else { 'UNKNOWN' }
  $name = if ($product) { $product } else { $customer }
  $recvInfo = if ($sheet3Map.ContainsKey($code)) { $sheet3Map[$code] } else { $null }
  $receivable = if ($recvInfo) { $recvInfo.receivable } else { 0 }
  $recvDate = if ($recvInfo) { $recvInfo.deliveryDate } else { $null }
  $effectiveDelivery = if ($recvDate) { $recvDate } elseif ($cl.plannedDelivery) { $cl.plannedDelivery } else { $startDate }
  $daysOverdue = if ($receivable -gt 0) { Get-DaysOverdue $effectiveDelivery } else { 0 }

  $project = [pscustomobject]@{
    id           = "$code"
    code         = "$code"
    name         = if ($name) { "$code - $name" } else { "$code" }
    customer     = @{ name = $customer; country = $null }
    productGroup = $product
    equipmentType= $product
    contract     = @{
      currency       = 'USD'
      salesAmount    = $cl.sales
      purchaseAmount = $cl.purchase
      term           = $cl.term
      origin         = $cl.origin
      location       = if ($cl.locationText) { $cl.locationText } else { $cl.location }
      purchaseBreakdown = $cl.purchaseBreakdown
    }
    dates        = @{ start = $null; plannedDelivery = $cl.plannedDelivery; actualDelivery = $cl.plannedDelivery; settlement = $null }
    status       = 'IN_PROGRESS'
    progress     = $null
    progressPercent = $null
    financials   = @{
      npv            = $npv
      irr            = $irr
      npvAllPayments = $npvAll
      grossMargin    = $cl.sales - $cl.purchase
      totalInflow    = $totalIn
      totalOutflow   = $totalOut
      netCash        = $totalIn - $totalOut
      receivables    = $receivable
      payables       = 0
      otherCosts     = 0
      plannedCost    = $null
      actualCost     = $null
      daysOverdue    = $daysOverdue
    }
    risk        = @{ level = 'LOW'; tags = @(); notes = '' }
    milestones  = @()
    cashflows   = $cashflows
  }
  $projects += $project
}

$portfolio = [pscustomobject]@{
  generatedAt = (Get-Date).ToString('o')
  currency    = 'USD'
  projects    = $projects
}

$json = $portfolio | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText($OutputPath, $json)
Write-Host "Wrote $($projects.Count) projects to $OutputPath"
