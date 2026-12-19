import importlib.util
import unittest

spec = importlib.util.spec_from_file_location(
    "prepare_visual_assets", "core/scripts/prepare_visual_assets.py"
)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class WorkerImageValidationTests(unittest.TestCase):
    def test_accepts_jpeg(self):
        image = bytes.fromhex("ffd8ff") + (b"x" * 50000)
        self.assertEqual(module.validate_image(image, "test.jpg"), ("jpg", "image/jpeg"))

    def test_accepts_png(self):
        image = bytes.fromhex("89504e470d0a1a0a") + (b"x" * 50000)
        self.assertEqual(module.validate_image(image, "test.png"), ("png", "image/png"))

    def test_rejects_small_image(self):
        with self.assertRaises(RuntimeError):
            module.validate_image(bytes.fromhex("ffd8ff"), "small.jpg")

    def test_rejects_unsupported_image(self):
        with self.assertRaises(RuntimeError):
            module.validate_image(b"GIF89a" + b"x" * 50000, "unsupported.gif")


if __name__ == "__main__":
    unittest.main()
