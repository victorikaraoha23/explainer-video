import base64
import importlib.util
import unittest

spec = importlib.util.spec_from_file_location(
    "prepare_visual_assets", "core/scripts/prepare_visual_assets.py"
)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class WorkersAIImageDecodeTests(unittest.TestCase):
    def test_decodes_jpeg_response(self):
        # Use actual JPEG signature bytes, not escaped backslash characters.
        jpeg = bytes.fromhex("ffd8ff") + (b"x" * 50000)
        payload = {"result": {"image": base64.b64encode(jpeg).decode("ascii")}}
        image, extension, content_type = module.decode_image(payload)
        self.assertEqual(image, jpeg)
        self.assertEqual(extension, "jpg")
        self.assertEqual(content_type, "image/jpeg")

    def test_decodes_png_response(self):
        png = bytes.fromhex("89504e470d0a1a0a") + (b"x" * 50000)
        payload = {"result": {"image": base64.b64encode(png).decode("ascii")}}
        image, extension, content_type = module.decode_image(payload)
        self.assertEqual(image, png)
        self.assertEqual(extension, "png")
        self.assertEqual(content_type, "image/png")

    def test_decodes_data_uri_response(self):
        jpeg = bytes.fromhex("ffd8ff") + (b"x" * 50000)
        encoded = base64.b64encode(jpeg).decode("ascii")
        payload = {"result": {"image": "data:image/jpeg;base64," + encoded}}
        image, extension, content_type = module.decode_image(payload)
        self.assertEqual(image, jpeg)
        self.assertEqual(extension, "jpg")
        self.assertEqual(content_type, "image/jpeg")

    def test_rejects_missing_image(self):
        with self.assertRaises(RuntimeError):
            module.decode_image({"result": {}})

    def test_rejects_unsupported_image(self):
        payload = {
            "result": {
                "image": base64.b64encode(b"GIF89a" + b"x" * 50000).decode("ascii")
            }
        }
        with self.assertRaises(RuntimeError):
            module.decode_image(payload)


if __name__ == "__main__":
    unittest.main()
