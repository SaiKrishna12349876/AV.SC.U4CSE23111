import heapq
import requests
from datetime import datetime
import logging

# ✅ Configure Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler("notifications.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# ── Configuration ─────────────────────────────────────────────────────────────
API_URL  = "http://20.207.122.201/evaluation-service/notifications"
TOP_N    = 10

TYPE_WEIGHT: dict[str, int] = {
    "Placement": 3,
    "Result":    2,
    "Event":     1,
}

# ── Helpers ───────────────────────────────────────────────────────────────────
def parse_ts(ts: str) -> datetime:
    try:
        return datetime.strptime(ts, "%Y-%m-%d %H:%M:%S")
    except ValueError:
        return datetime.fromisoformat(ts)


def compute_scores(notifications: list[dict]) -> list[dict]:
    """Attach priority_score (weight + normalised recency) to every notification."""
    if not notifications:
        return []

    timestamps = [parse_ts(n["Timestamp"]) for n in notifications]
    min_ts = min(timestamps)
    max_ts = max(timestamps)
    span   = (max_ts - min_ts).total_seconds() or 1

    for n, ts in zip(notifications, timestamps):
        recency            = (ts - min_ts).total_seconds() / span
        n["_ts"]           = ts
        n["recency_score"] = round(recency, 4)
        n["weight_score"]  = TYPE_WEIGHT.get(n["Type"], 0)
        n["priority_score"]= round(n["weight_score"] + recency, 4)

    return notifications


# ── One-shot Top-N ─────────────────────────────────────────────────────────────
def get_top_n(notifications: list[dict], n: int = TOP_N) -> list[dict]:
    """
    Return the top-N notifications by priority_score using a min-heap.
    Complexity: O(M log N)
    """
    scored = compute_scores(notifications)
    heap: list[tuple] = []

    for idx, notif in enumerate(scored):
        score = notif["priority_score"]
        if len(heap) < n:
            heapq.heappush(heap, (score, idx, notif))
        elif score > heap[0][0]:
            heapq.heapreplace(heap, (score, idx, notif))

    return [item[2] for item in sorted(heap, key=lambda x: -x[0])]


# ── Incremental / Streaming Inbox ──────────────────────────────────────────────
class PriorityInbox:
    """
    Maintains a live top-N heap for streaming notifications.
    Each insert is O(log N) — no full re-sort needed.
    """

    def __init__(self, n: int = TOP_N):
        self.n    = n
        self.heap: list[tuple] = []
        self._ctr = 0

    def insert(self, notification: dict) -> None:
        scored = compute_scores([notification])[0]
        score  = scored["priority_score"]
        entry  = (score, self._ctr, scored)
        self._ctr += 1

        if len(self.heap) < self.n:
            heapq.heappush(self.heap, entry)
        elif score > self.heap[0][0]:
            heapq.heapreplace(self.heap, entry)

    def top(self) -> list[dict]:
        return [item[2] for item in sorted(self.heap, key=lambda x: -x[0])]


# ── Fetch ──────────────────────────────────────────────────────────────────────
def fetch_notifications() -> list[dict]:
    """✅ FIRST FUNCTION - WITH LOGGING MIDDLEWARE"""
    logger.info("=" * 50)
    logger.info("Starting fetch_notifications()")
    logger.info(f"API URL: {API_URL}")
    
    try:
        print(f"Fetching from {API_URL} …")
        resp = requests.get(API_URL, timeout=10)
        logger.info(f"API Response Status: {resp.status_code}")
        
        resp.raise_for_status()
        data          = resp.json()
        notifications = data.get("notifications", [])
        
        logger.info(f"Successfully received {len(notifications)} notifications")
        print(f"  → {len(notifications)} notifications received.\n")
        
        return notifications
    except Exception as e:
        logger.error(f"Error fetching notifications: {str(e)}", exc_info=True)
        raise


# ── Display ────────────────────────────────────────────────────────────────────
def display(top: list[dict]) -> None:
    logger.info(f"Displaying {len(top)} notifications")
    print(f"{'Rank':<5} {'Type':<12} {'Score':<8} {'Timestamp':<22} Message")
    print("─" * 75)
    for rank, n in enumerate(top, 1):
        print(
            f"{rank:<5} {n['Type']:<12} {n['priority_score']:<8} "
            f"{n['Timestamp']:<22} {n['Message']}"
        )


# ── Entry Point ────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    logger.info("Application started")
    
    try:
        notifications = fetch_notifications()
    except Exception as e:
        logger.critical(f"Failed to fetch notifications: {e}")
        raise SystemExit(1)

    # One-shot top-N
    top = get_top_n(notifications, TOP_N)
    logger.info(f"Top {TOP_N} notifications selected")
    print(f"★  Top {TOP_N} Priority Notifications (one-shot heap)  ★\n")
    display(top)

    # Incremental demo
    logger.info("Starting incremental priority inbox demo")
    print(f"\n── Incremental PriorityInbox (streaming demo) ──\n")
    inbox = PriorityInbox(n=TOP_N)
    for notif in notifications:
        inbox.insert(notif)
    logger.info("Incremental inbox completed")
    print(f"Top {TOP_N} via incremental inbox:\n")
    display(inbox.top())
    
    logger.info("Application completed successfully")