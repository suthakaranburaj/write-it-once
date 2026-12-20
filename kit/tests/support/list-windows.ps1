# Prints the number of every visible console window, one in each line.
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class ConsoleWindows {
  delegate bool Visit(IntPtr window, IntPtr value);
  [DllImport("user32.dll")] static extern bool EnumWindows(Visit visit, IntPtr value);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr window, StringBuilder name, int size);
  public static void Print() {
    EnumWindows((window, value) => {
      var name = new StringBuilder(200);
      GetClassName(window, name, 200);
      // The old console, and the new Windows Terminal.
      var isConsole = name.ToString().Contains("Console") || name.ToString().Contains("CASCADIA");
      if (isConsole && IsWindowVisible(window)) Console.WriteLine(window);
      return true;
    }, IntPtr.Zero);
  }
}
"@
[ConsoleWindows]::Print()
