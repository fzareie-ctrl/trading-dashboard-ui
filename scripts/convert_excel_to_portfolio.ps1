# Converts the Excel file (Data 2025-11-22.xlsx) into public/data/portfolio-from-zip.json
param(
  [string]$ExcelPath = "$(Split-Path -Parent $PSScriptRoot)/data/Data 2025-11-22.xlsx",
  [string]$OutputPath = "$(Split-Path -Parent $PSScriptRoot)/public/data/portfolio-from-zip.json"
)

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

# Convert an Excel cell reference (e.g., "N2") to a zero-based column index
function Get-ColumnIndex {
  param([string]$cellRef)
  if (-not $cellRef) { return $null }
  $letters = ([regex]::Match($cellRef,'^[A-Z]+')).Value
  if (-not $letters) { return $null }
  $idx = 0
  foreach ($ch in $letters.ToCharArray()) { $idx = $idx * 26 + ([int][char]$ch - 64) }
  return $idx - 1
}

# Read a given sheet (by index) into rows of cell values (using sharedStrings)
function Get-SheetRows {
  param(
    [string]$path,
    [int]$sheetIndex = 1
  )
  $rows = @()
  $fs = [System.IO.File]::Open($path, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
  $zip = [System.IO.Compression.ZipArchive]::new($fs, [System.IO.Compression.ZipArchiveMode]::Read)

  # shared strings
  $shared = @{}
  $sharedEntry = $zip.GetEntry('xl/sharedStrings.xml')
  if ($sharedEntry) {
    $sr = [System.IO.StreamReader]::new($sharedEntry.Open())
    [xml]$ss = $sr.ReadToEnd()
    $sr.Close()
    $nsS = New-Object System.Xml.XmlNamespaceManager($ss.NameTable)
    $nsS.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')
    $i = 0
    foreach ($si in $ss.SelectNodes('//a:si',$nsS)) { $shared[$i] = $si.InnerText; $i++ }
  }

  $sheetEntry = $zip.GetEntry("xl/worksheets/sheet$sheetIndex.xml")
  if (-not $sheetEntry) { $zip.Dispose(); $fs.Dispose(); return @() }
  $sheetReader = [System.IO.StreamReader]::new($sheetEntry.Open())
  [xml]$sheetXml = $sheetReader.ReadToEnd()
  $sheetReader.Close()

  $ns = New-Object System.Xml.XmlNamespaceManager($sheetXml.NameTable)
  $ns.AddNamespace('a','http://schemas.openxmlformats.org/spreadsheetml/2006/main')

  foreach ($row in $sheetXml.SelectNodes('//a:sheetData/a:row',$ns)) {
    $cells = @()
    foreach ($c in $row.SelectNodes('a:c',$ns)) {
      $t = $c.GetAttribute('t')
      $vNode = $c.SelectSingleNode('a:v',$ns)
      $v = if ($vNode) { $vNode.InnerText } else { '' }
      if ($t -eq 's' -and $v -ne '') { $v = $shared[[int]$v] }
      $colIndex = Get-ColumnIndex $c.GetAttribute('r')
      if ($colIndex -eq $null) { continue }
      while ($cells.Count -le $colIndex) { $cells += '' }
      $cells[$colIndex] = $v
    }
    $rows += ,$cells
  }

  $zip.Dispose()
  $fs.Dispose()
  return $rows
}

function To-Number {
  param($value)
  if (-not $value) { return 0 }
  $clean = ($value -replace ',','')
  $n = 0
  [double]::TryParse($clean, [System.Globalization.NumberStyles]::Any, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$n) | Out-Null
  return [double]$n
}

function To-Progress {
  param($value)
  if (-not $value) { return $null }
  $n = To-Number $value
  if ($n -lt 0) { return $null }
  if ($n -le 1) { $n = $n * 100 }
  return [math]::Min(100, $n)
}

# Load sheets
$rows1 = Get-SheetRows -path $ExcelPath -sheetIndex 1
$rows2 = Get-SheetRows -path $ExcelPath -sheetIndex 2

# Primary sheet lookup to enforce column A/B/N for code, customer, sales
$primaryLookup = @{}
foreach ($r in ($rows1 | Select-Object -Skip 1)) {
  if (-not $r -or $r.Count -lt 1) { continue }
  $codeVal = if ($r[0]) { $r[0] } else { 'نداریم' }
  if ($codeVal -eq 'نداریم') { continue }
  $customerVal = if ($r.Count -gt 1 -and $r[1]) { $r[1] } else { 'نداریم' }
  $salesRaw = if ($r.Count -gt 13 -and $r[13]) { To-Number $r[13] } else { $null }
  $salesVal = if ($salesRaw -ne $null) { $salesRaw } else { 'نداریم' }
  $primaryLookup[$codeVal] = @{
    code = $codeVal
    customer = $customerVal
    sales = $salesVal
  }
}

$projects = @()

# Sheet1: delivered (models 1 & 2)
$data1 = $rows1 | Select-Object -Skip 1
foreach ($r in $data1) {
  if (-not $r -or $r.Count -lt 5) { continue }
  $code = if ($r[0]) { $r[0] } else { 'نداریم' }
  $customer = if ($r.Count -gt 1 -and $r[1]) { $r[1] } else { 'نداریم' }
  $term = $r[2]
  $product = $r[3]
  $statusText = $r[4]
  $startDate = $r[7]
  $plannedDelivery = $r[8]
  $actualDelivery = $r[9]
  $progress = To-Progress $r[11]

  $salesRaw = if ($r.Count -gt 13 -and $r[13]) { To-Number $r[13] } else { $null }
  $sales = if ($salesRaw -ne $null) { $salesRaw } else { 'نداریم' }
  $purchase = To-Number $r[14]
  $salesNum = if ($sales -is [double] -or $sales -is [int]) { $sales } else { 0 }
  $inflow = $salesNum
  $outflow = $purchase
  $otherCosts = To-Number $r[17]
  $receivables = To-Number $r[18]

  $proj = [pscustomobject]@{
    id   = "$code"
    code = "$code"
    name = "$code"
    customer = @{ name = $customer }
    productGroup = $product
    equipmentType= $product
    contract = @{
      currency = 'USD'
      salesAmount = $sales
      purchaseAmount = $purchase
      term = $term
      origin = $null
      startDate = $startDate
      endDate = $actualDelivery
    }
    dates = @{
      start = $startDate
      plannedDelivery = $plannedDelivery
      actualDelivery = $actualDelivery
    }
    status = "DELIVERED_SETTLED"
    progressPercent = $progress
    progress = $progress
    financials = @{
      totalInflow = $inflow
      totalOutflow = $outflow
      netCash = $inflow - $outflow
      npv = 0
      irr = 0
      otherCosts = $otherCosts
      receivables = $receivables
    }
    cashflows = @()
    risk = @{ level = "" }
    milestones = @()
    notes = $statusText
  }
  $projects += $proj
}

# Sheet2: in-progress
$data2 = $rows2 | Select-Object -Skip 1
foreach ($r in $data2) {
  if (-not $r -or $r.Count -lt 6) { continue }
  $rawCode = $r[0]
  $primary = if ($rawCode -and $primaryLookup.ContainsKey($rawCode)) { $primaryLookup[$rawCode] } else { $null }
  $code = if ($primary) { $primary.code } else { if ($rawCode) { $rawCode } else { 'نداریم' } }
  $customer = if ($primary) { $primary.customer } else { if ($r.Count -gt 1 -and $r[1]) { $r[1] } else { 'نداریم' } }
  $term = $r[2]
  $product = $r[3]
  $salesRaw = if ($primary) { $primary.sales } else { if ($r.Count -gt 6 -and $r[6]) { To-Number $r[6] } else { $null } }
  $sales = if ($salesRaw -ne $null) { $salesRaw } else { 'نداریم' }
  $purchase = To-Number $r[7]
  $plannedOut = To-Number $r[8]
  $actualOut = To-Number $r[9]
  $otherCosts = To-Number $r[10]
  $progress = To-Progress $r[12]
  $receivables = To-Number $r[14]
  $dueDate = $r[16]
  $statusText = $r[17]
  $note = $r[18]

  $proj = [pscustomobject]@{
    id   = "$code"
    code = "$code"
    name = "$code"
    customer = @{ name = $customer }
    productGroup = $product
    equipmentType= $product
    contract = @{
      currency = 'USD'
      salesAmount = $sales
      purchaseAmount = $purchase
      term = $term
      origin = $null
    }
    dates = @{
      start = $null
      plannedDelivery = $dueDate
      actualDelivery = $null
    }
    status = "IN_PROGRESS"
    progressPercent = $progress
    progress = $progress
    financials = @{
      totalInflow = if ($sales -is [double] -or $sales -is [int]) { $sales } else { 0 }
      totalOutflow = $purchase
      netCash = (if ($sales -is [double] -or $sales -is [int]) { $sales } else { 0 }) - $purchase
      otherCosts = $otherCosts
      receivables = $receivables
      plannedCost = $plannedOut
      actualCost = $actualOut
      npv = 0
      irr = 0
    }
    cashflows = @()
    risk = @{ level = "" }
    milestones = @()
    notes = $note
  }
  $projects += $proj
}

$portfolio = [pscustomobject]@{
  generatedAt = (Get-Date).ToString('o')
  currency    = 'USD'
  projects    = $projects
}

$json = $portfolio | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText($OutputPath, $json)
Write-Host "Wrote $($projects.Count) projects to $OutputPath"
