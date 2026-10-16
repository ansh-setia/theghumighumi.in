import os
import time
import logging
from typing import Any, Optional

logger = logging.getLogger("ghumighumi.cache")

REDIS_URL = os.environ.get("REDIS_URL", "")

_memory_cache = {}

def get_cache(key: str) -> Optional[Any]:
    """Retrieve value from cache if unexpired."""
    item = _memory_cache.get(key)
    if not item:
        return None
    if time.time() > item["expires"]:
        _memory_cache.pop(key, None)
        return None
    return item["value"]

def set_cache(key: str, val: Any, ttl_seconds: int = 300) -> None:
    """Store value in cache with TTL (default 5 minutes = 300s)."""
    _memory_cache[key] = {
        "value": val,
        "expires": time.time() + ttl_seconds
    }

def invalidate_cache(prefix_or_key: str = "") -> None:
    """Invalidate cache entries by key or prefix."""
    if not prefix_or_key:
        _memory_cache.clear()
        return
    keys_to_remove = [k for k in _memory_cache if k.startswith(prefix_or_key)]
    for k in keys_to_remove:
        _memory_cache.pop(k, None)
    if prefix_or_key in ("public_trips", "admin_enrollments_list", "admin_stats"):
        _memory_cache.pop("trip_enrollment_counts_map", None)
