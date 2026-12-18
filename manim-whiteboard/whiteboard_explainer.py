from manim import *


class WhiteboardScene(Scene):
    def setup(self):
        self.camera.background_color = "#F7F3E8"

    def title(self, text):
        return Text(text, font="DejaVu Sans", color="#20242A").scale(0.75).to_edge(UP)

    def label(self, text):
        return Text(text, font="DejaVu Sans", color="#20242A")

    def box(self, color="#2A9D8F"):
        return RoundedRectangle(
            corner_radius=0.2,
            width=2.1,
            height=1.2,
            color=color,
            stroke_width=4,
        )


class WhiteboardExplainer(WhiteboardScene):
    def construct(self):
        heading = self.title("Whiteboard explainer")
        underline = Line(
            heading.get_left(),
            heading.get_right(),
            color="#E76F51",
            stroke_width=5,
        ).next_to(heading, DOWN, buff=0.15)

        steps = VGroup(self.box(), self.box("#E9C46A"), self.box("#E76F51")).arrange(
            RIGHT,
            buff=0.6,
        ).move_to(DOWN)
        labels = VGroup(
            *[
                self.label(text).move_to(step)
                for text, step in zip(("Idea", "Script", "Video"), steps)
            ]
        )
        arrows = VGroup(
            *[
                Arrow(
                    steps[index].get_right(),
                    steps[index + 1].get_left(),
                    buff=0.1,
                    color="#20242A",
                    stroke_width=4,
                    max_tip_length_to_length_ratio=0.25,
                )
                for index in range(2)
            ]
        )

        self.play(Write(heading), run_time=1)
        self.play(Create(underline), run_time=0.5)
        self.play(Create(steps[0]), Write(labels[0]), run_time=0.75)
        self.play(Create(arrows[0]), Create(steps[1]), Write(labels[1]), run_time=0.75)
        self.play(Create(arrows[1]), Create(steps[2]), Write(labels[2]), run_time=0.75)
        self.wait(0.5)
