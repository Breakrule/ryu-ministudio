"""Start a new episode: a HyperFrames project with the kit, SFX and starter episode files.

    python -I <skill>/scripts/new_episode.py <name> [--dir <parent>]   (default parent: ./episodes)
    python -I <skill>/scripts/new_episode.py <name> --contoh kloset   # start from a worked example

The kit is copied into the episode (assets/kit/), so an episode re-renders the same way later even
after the kit changes. To pick up kit changes: python -I <skill>/scripts/new_episode.py <name> --update-kit
"""
import argparse
import shutil
import subprocess
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent
HF = "hyperframes@0.10.67"


def copy_kit(ep):
    dst = ep / "assets/kit"
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(KIT / "kit", dst)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("name")
    ap.add_argument("--dir", default=str(Path.cwd() / "episodes"))
    ap.add_argument("--contoh", help="copy a worked example from <skill>/examples/ (kloset, pentil-ban)")
    ap.add_argument("--update-kit", action="store_true")
    a = ap.parse_args()
    ep = Path(a.dir).resolve() / a.name
    if a.update_kit:
        copy_kit(ep)
        print(f"kit updated in {ep}")
        return
    if ep.exists():
        raise SystemExit(f"{ep} already exists")
    ep.parent.mkdir(parents=True, exist_ok=True)
    local_hf = KIT.parent.parent / "Tools" / "runtimes" / "hyperframes" / "node_modules" / ".bin" / "hyperframes.cmd"
    if local_hf.is_file():
        cmd = [str(local_hf), "init", a.name, "--example", "blank", "--resolution", "portrait", "--non-interactive", "--skip-transcribe", "--skill", "hyperframes"]
    else:
        npx = shutil.which("npx") or "npx"
        cmd = [npx, "-y", HF, "init", a.name, "--example", "blank", "--resolution", "portrait", "--non-interactive", "--skip-transcribe", "--skill", "hyperframes"]
    subprocess.run(cmd, cwd=ep.parent, check=True)
    (ep / "compositions").mkdir(exist_ok=True)
    shutil.copytree(KIT / "template/assets/sfx", ep / "assets/sfx", dirs_exist_ok=True)
    copy_kit(ep)
    shutil.copytree(KIT / "template/episode", ep / "episode", dirs_exist_ok=True)
    (ep / "assets/episode").mkdir(parents=True, exist_ok=True)
    for f in ("model.js", "state.js"):
        shutil.move(str(ep / "episode" / f), str(ep / "assets/episode" / f))
    if a.contoh:
        # the example's script, facts, beats, model, voice and its own sounds, ready to build
        shutil.copytree(KIT / "examples" / a.contoh, ep, dirs_exist_ok=True, ignore=shutil.ignore_patterns("sheet*.jpg"))
        print(f"copied example {a.contoh}: python -I {KIT.as_posix()}/scripts/build.py {ep.as_posix()}")
    print(f"new episode at {ep}\n  write: episode/naskah.txt, episode/beats.json, assets/episode/model.js, assets/episode/state.js")


if __name__ == "__main__":
    main()
