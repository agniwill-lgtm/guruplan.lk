# GuruPlan – the hourly automatic run (Task Scheduler), set up so it really runs:
#  - starts and keeps running on battery (schtasks' default task does neither),
#  - runs as soon as possible after a missed start (computer was asleep / off),
#  - may wake the computer, never two at once.
# First writes what Windows knows about the old task to _thaanaaga_task.txt (last run, last result) – Claude reads it.
$ErrorActionPreference = 'Stop'
$dir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbs  = Join-Path $dir '_thaanaaga_launch.vbs'
$rep  = Join-Path $dir '_thaanaaga_task.txt'
$name = 'GuruPlan thaanaaga'
$out  = @('GuruPlan task report  ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))

try {
  $old = Get-ScheduledTask -TaskName $name
  $inf = Get-ScheduledTaskInfo -TaskName $name
  $out += 'BEFORE state=' + $old.State + ' lastRun=' + $inf.LastRunTime + ' lastResult=0x' + ('{0:X}' -f $inf.LastTaskResult) +
          ' nextRun=' + $inf.NextRunTime + ' missed=' + $inf.NumberOfMissedRuns +
          ' batteryBlocks=' + $old.Settings.DisallowStartIfOnBatteries + ' stopOnBattery=' + $old.Settings.StopIfGoingOnBatteries +
          ' startWhenAvailable=' + $old.Settings.StartWhenAvailable
} catch { $out += 'BEFORE: task not found (' + $_.Exception.Message + ')' }

try {
  $a = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument ('"' + $vbs + '" hourly') -WorkingDirectory $dir
  $t = New-ScheduledTaskTrigger -Daily -At '00:05'
  $t.Repetition = (New-ScheduledTaskTrigger -Once -At '00:05' -RepetitionInterval (New-TimeSpan -Hours 1) -RepetitionDuration (New-TimeSpan -Days 1)).Repetition
  $s = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -WakeToRun `
         -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 12)
  Register-ScheduledTask -TaskName $name -Action $a -Trigger $t -Settings $s -Force | Out-Null
  $new = Get-ScheduledTask -TaskName $name
  $ni  = Get-ScheduledTaskInfo -TaskName $name
  $out += 'AFTER  state=' + $new.State + ' nextRun=' + $ni.NextRunTime + ' batteryBlocks=' + $new.Settings.DisallowStartIfOnBatteries +
          ' stopOnBattery=' + $new.Settings.StopIfGoingOnBatteries + ' startWhenAvailable=' + $new.Settings.StartWhenAvailable + ' wake=' + $new.Settings.WakeToRun
  $out += 'OK'
} catch { $out += 'ERROR ' + $_.Exception.Message; $out | Set-Content -Encoding UTF8 $rep; $out; exit 1 }

try {   # power: is the computer on AC now? (for the report only)
  $b = Get-CimInstance -ClassName Win32_Battery -ErrorAction SilentlyContinue
  if ($b) { $out += 'battery: status=' + $b.BatteryStatus + ' charge=' + $b.EstimatedChargeRemaining + '%' } else { $out += 'battery: none (desktop)' }
} catch { }
$out | Set-Content -Encoding UTF8 $rep
$out
