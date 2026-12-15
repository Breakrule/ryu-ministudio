"""Zero-LaTeX Pango STEM Scene Template for Mini Studio (works offline without pdflatex)."""
from manim import *


class PangoMathScene(Scene):
    def construct(self):
        self.camera.background_color = "#0F172A"

        title = Text("Euler's Identity", font="Sans", weight=BOLD, font_size=54, color="#F8FAFC")
        title.to_edge(UP, buff=0.6)

        formula = MarkupText(
            '<span fgcolor="#F59E0B">e</span><sup><span fgcolor="#38BDF8">iπ</span></sup> + 1 = 0',
            font="Sans",
            font_size=72,
            color="#F8FAFC",
        )
        subtitle = Text(
            "Zero-LaTeX Pango rendering — works on every Mini Studio machine",
            font="Sans",
            font_size=26,
            color="#94A3B8",
        ).next_to(formula, DOWN, buff=0.55)

        axes = Axes(
            x_range=[-1.4, 1.4, 0.5],
            y_range=[-1.4, 1.4, 0.5],
            x_length=4.0,
            y_length=4.0,
            tips=False,
            axis_config={"color": "#475569"},
        ).to_edge(DOWN, buff=0.5)
        unit_circle = Circle(radius=axes.x_length / 2.8, color="#22D3EE", stroke_width=4).move_to(axes.c2p(0, 0))

        self.play(FadeIn(title, shift=DOWN * 0.25), run_time=0.6)
        self.play(Write(formula), FadeIn(subtitle), run_time=0.9)
        self.play(Create(axes), Create(unit_circle), run_time=1.0)
        self.wait(0.8)
