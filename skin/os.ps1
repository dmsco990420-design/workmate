param([string]$cmd, [int]$x = 0, [int]$y = 0, [string]$text = "", [string]$out = "")
Add-Type @"
using System; using System.Runtime.InteropServices; using System.Text;
public class U {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, uint d, UIntPtr e);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
}
"@
[U]::SetProcessDPIAware() | Out-Null
switch ($cmd) {
  "click"  { [U]::SetCursorPos($x, $y) | Out-Null; Start-Sleep -Milliseconds 150; [U]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 80; [U]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero) }
  "rclick" { [U]::SetCursorPos($x, $y) | Out-Null; Start-Sleep -Milliseconds 150; [U]::mouse_event(8, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 80; [U]::mouse_event(16, 0, 0, 0, [UIntPtr]::Zero) }
  "move"   { [U]::SetCursorPos($x, $y) | Out-Null }
  "keys"   { Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait($text) }
  "shot"   {
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
    $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
    $g = [System.Drawing.Graphics]::FromImage($bmp); $g.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
    $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  }
  "fg"     { $h = [U]::GetForegroundWindow(); $sb = New-Object System.Text.StringBuilder 256; [U]::GetWindowText($h, $sb, 256) | Out-Null; Write-Output $sb.ToString() }
  "minimize" { $h = [U]::FindWindow($null, $text); if ($h -ne [IntPtr]::Zero) { [U]::ShowWindow($h, 6) | Out-Null; Write-Output "min $h" } else { Write-Output "none" } }
  "minfg"  { $h = [U]::GetForegroundWindow(); $sb = New-Object System.Text.StringBuilder 256; [U]::GetWindowText($h, $sb, 256) | Out-Null; [U]::ShowWindow($h, 6) | Out-Null; Write-Output ("min fg: " + $sb.ToString()) }
  "minclass" { $h = [U]::FindWindow($text, $null); $n = 0; while ($h -ne [IntPtr]::Zero -and $n -lt 10) { [U]::ShowWindow($h, 6) | Out-Null; $n++; Start-Sleep -Milliseconds 200; $h = [U]::FindWindow($text, $null); if (-not [U]::IsWindowVisible($h)) { break } }; Write-Output "min $text x$n" }
  "windesk" { [U]::keybd_event(0x5B, 0, 0, [UIntPtr]::Zero); [U]::keybd_event(0x44, 0, 0, [UIntPtr]::Zero); Start-Sleep -Milliseconds 60; [U]::keybd_event(0x44, 0, 2, [UIntPtr]::Zero); [U]::keybd_event(0x5B, 0, 2, [UIntPtr]::Zero) }
  "findclass" { $h = [U]::FindWindow($text, $null); Write-Output ("{0} {1}" -f $h, [U]::IsWindowVisible($h)) }
  "find"   { $h = [U]::FindWindow($null, $text); Write-Output ("{0} {1}" -f $h, [U]::IsWindowVisible($h)) }
}
