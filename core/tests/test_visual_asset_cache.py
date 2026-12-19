import importlib.util
import unittest

spec = importlib.util.spec_from_file_location(
    "prepare_visual_assets", "core/scripts/prepare_visual_assets.py"
)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class CacheIdentityTests(unittest.TestCase):
    def setUp(self):
        self.item = {
            "key": "pilots/hidden-economics/scene.jpg",
            "prompt": "A detailed editorial supermarket illustration.",
            "width": 1008, "height": 1792, "seed": 23001,
        }

    def test_identity_is_deterministic(self):
        self.assertEqual(module.cache_identity(self.item)[0],
                         module.cache_identity(self.item)[0])

    def test_prompt_change_invalidates_cache(self):
        changed = {**self.item, "prompt": self.item["prompt"] + " More depth."}
        self.assertNotEqual(module.cache_identity(self.item)[0],
                            module.cache_identity(changed)[0])

    def test_dimensions_change_invalidates_cache(self):
        changed = {**self.item, "width": 1024}
        self.assertNotEqual(module.cache_identity(self.item)[0],
                            module.cache_identity(changed)[0])

    def test_seed_change_invalidates_cache(self):
        changed = {**self.item, "seed": 23002}
        self.assertNotEqual(module.cache_identity(self.item)[0],
                            module.cache_identity(changed)[0])


if __name__ == "__main__":
    unittest.main()
