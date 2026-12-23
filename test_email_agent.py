import tempfile
import unittest
from pathlib import Path
from email_agent import generate, save_draft


class DraftTests(unittest.TestCase):
    def test_follow_up(self):
        draft = generate("Alex", "the proposal", "follow-up")
        self.assertEqual(draft["subject"], "Following up on the proposal")
        self.assertIn("Hello Alex,", draft["body"])

    def test_validation(self):
        with self.assertRaises(ValueError):
            generate(topic="")
        with self.assertRaises(ValueError):
            generate(topic="plan", intent="unknown")

    def test_draft_file(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "draft.eml"
            save_draft(generate(topic="review"), path)
            self.assertIn(b"X-Unsent: 1", path.read_bytes())


if __name__ == "__main__":
    unittest.main()
