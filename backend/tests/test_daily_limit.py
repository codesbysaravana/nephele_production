import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from routes.voice_routes import DailyIpUsage, client_ip  # noqa: E402


class Clock:
    def __init__(self, now=1_000_000.0):
        self.now = now

    def __call__(self):
        return self.now


class FakeWs:
    def __init__(self, host, headers=None):
        self.client = type("C", (), {"host": host})()
        self.headers = headers or {}


class DailyIpUsageTests(unittest.TestCase):
    def test_finished_sessions_use_up_the_allowance(self):
        clock = Clock()
        usage = DailyIpUsage(600, clock)
        token = usage.start("1.1.1.1")
        clock.now += 400
        usage.finish(token)
        self.assertEqual(usage.remaining("1.1.1.1"), 200)
        self.assertEqual(usage.remaining("2.2.2.2"), 600)

    def test_open_sessions_count_while_running(self):
        clock = Clock()
        usage = DailyIpUsage(600, clock)
        usage.start("1.1.1.1")
        clock.now += 250
        self.assertEqual(usage.remaining("1.1.1.1"), 350)

    def test_allowance_resets_next_utc_day(self):
        clock = Clock(86400 * 10 + 100)
        usage = DailyIpUsage(600, clock)
        token = usage.start("1.1.1.1")
        clock.now += 500
        usage.finish(token)
        clock.now = 86400 * 11 + 5
        self.assertEqual(usage.remaining("1.1.1.1"), 600)

    def test_zero_disables_cap(self):
        self.assertEqual(DailyIpUsage(0).remaining("1.1.1.1"), float("inf"))

    def test_forwarded_ip_trusted_only_from_local_proxy(self):
        headers = {"x-forwarded-for": "9.9.9.9"}
        self.assertEqual(client_ip(FakeWs("127.0.0.1", headers)), "9.9.9.9")
        self.assertEqual(client_ip(FakeWs("8.8.8.8", headers)), "8.8.8.8")


if __name__ == "__main__":
    unittest.main()
