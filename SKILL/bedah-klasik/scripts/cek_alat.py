"""Check that this computer has what the films need, and say how to get what is missing.

    python -I <skill>/scripts/cek_alat.py
"""
import importlib.util
import shutil
import subprocess
import sys

ok = True


def row(name, good, fix=""):
    global ok
    ok &= good
    print(f"  {'OK ' if good else 'BELUM'}  {name}{'' if good else '  ->  ' + fix}")


print("bedah-klasik: cek alat")
row(f"Python {sys.version.split()[0]} (>= 3.10)", sys.version_info >= (3, 10), "pasang Python 3.10+ dari python.org")
for exe, fix in (("ffmpeg", "winget install Gyan.FFmpeg  /  brew install ffmpeg"),
                 ("ffprobe", "ikut terpasang bersama ffmpeg"),
                 ("node", "pasang Node.js 20+ dari nodejs.org"),
                 ("npx", "ikut terpasang bersama Node.js")):
    row(exe, shutil.which(exe) is not None, fix)
for mod, pkg, why in (("numpy", "numpy", "timing kata"),
                      ("faster_whisper", "faster-whisper", "timing kata dan skor take"),
                      ("edge_tts", "edge-tts", "suara gratis (tts.py)")):
    row(f"{pkg} ({why})", importlib.util.find_spec(mod) is not None, f"pip install {pkg}")
from pathlib import Path
local_hf = Path(__file__).resolve().parents[3] / "Tools" / "runtimes" / "hyperframes" / "node_modules" / ".bin" / "hyperframes.cmd"
if local_hf.is_file():
    r = subprocess.run([str(local_hf), "--version"], capture_output=True, text=True)
    row(f"hyperframes local ({r.stdout.strip() or 'ok'})", r.returncode == 0, "cek Tools/runtimes/hyperframes")
elif shutil.which("npx"):
    r = subprocess.run("npx -y hyperframes@0.10.67 --version", shell=True, capture_output=True, text=True)
    row("hyperframes 0.10.67 (render)", r.returncode == 0, "cek koneksi internet; npx mengunduhnya sekali")
print("siap." if ok else "pasang yang BELUM dulu, lalu jalankan lagi.")
if sys.platform == "win32":
    print("Windows: set PYTHONIOENCODING=utf-8 sebelum menjalankan script.")
