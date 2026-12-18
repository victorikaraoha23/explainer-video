# Manim whiteboard explainers

Optional [Manim Community](https://www.manim.community/) workflow for whiteboard-style explainer videos. This is separate from the repository's HTML/Canvas renderer and does not change core runtime code.

## Setup on Ubuntu or Debian

```bash
sudo apt-get update
sudo apt-get install -y build-essential python3-dev python3-venv libcairo2-dev libpango1.0-dev pkg-config ffmpeg libfreetype6-dev fonts-dejavu-core
python3 -m venv .venv
source .venv/bin/activate
pip install -r manim-whiteboard/requirements.txt
```

On macOS, install `cairo`, `pango`, `pkg-config`, and `ffmpeg` with Homebrew before creating the virtual environment and installing the requirements.

## Render the demo

From the repository root:

```bash
manim -qh --media_dir out/manim manim-whiteboard/whiteboard_explainer.py WhiteboardExplainer
```

The MP4 is written to `out/manim/videos/whiteboard_explainer/1080p60/WhiteboardExplainer.mp4`.

For a faster low-quality preview:

```bash
manim -ql --media_dir out/manim manim-whiteboard/whiteboard_explainer.py WhiteboardExplainer
```

The preview is written to `out/manim/videos/whiteboard_explainer/480p15/WhiteboardExplainer.mp4`.

## Customize scenes

Subclass `WhiteboardScene` and use `title`, `label`, and `box` helpers, or edit `WhiteboardExplainer.construct` directly. The demo uses `Text` rather than `MathTex`, so LaTeX is not required. Install a LaTeX distribution if you add equations with `MathTex`.
