CreateObject("WScript.Shell").Run "node C:\яяя\Elles_fitness_app\server-v2.js", 0, False
WScript.Sleep 3000
CreateObject("WScript.Shell").Run "cmd /c cd /d C:\яяя\Elles_fitness_app\client && npx vite --host", 0, False
WScript.Sleep 5000
