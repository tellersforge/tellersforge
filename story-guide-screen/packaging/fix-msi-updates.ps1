<#
  Lets the Windows installer replace an older copy of the app.

  Java's packaging tool (jpackage) adds its own step, JpFindRelatedProducts, that searches again for older copies after
  Windows has already found them. Its search uses text it has already thrown away (libwixhelper.cpp, findInstalledProducts:
  upgradeCodeStr points into a temporary), so it can find nothing and wipe the right answer. The app then ends up in
  Windows' list twice. Without that step, Windows' own answer stands.
#>
param([Parameter(Mandatory)][string]$Msi)
$ErrorActionPreference = "Stop"

function Call($object, $method, $arguments) {
  $object.GetType().InvokeMember($method, "InvokeMethod", $null, $object, $arguments)
}

function Count-Steps($database, $table) {
  $view = Call $database "OpenView" @("SELECT Action FROM $table WHERE Action = 'JpFindRelatedProducts'")
  Call $view "Execute" $null | Out-Null
  $count = 0
  while (Call $view "Fetch" $null) { $count++ }
  Call $view "Close" $null | Out-Null
  $count
}

$windows = New-Object -ComObject WindowsInstaller.Installer
$database = Call $windows "OpenDatabase" @((Resolve-Path -LiteralPath $Msi).ProviderPath, 1)     # 1: changes are kept on Commit
foreach ($table in "InstallExecuteSequence", "InstallUISequence") {
  $view = Call $database "OpenView" @("DELETE FROM $table WHERE Action = 'JpFindRelatedProducts'")
  Call $view "Execute" $null | Out-Null
  Call $view "Close" $null | Out-Null
  if (Count-Steps $database $table) { throw "JpFindRelatedProducts is still in $table" }
}
Call $database "Commit" $null | Out-Null
"Updates fixed in $Msi"
