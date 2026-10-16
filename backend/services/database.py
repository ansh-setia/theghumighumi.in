import os
import logging
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger("ghumighumi.database")

MONGO_URL = os.environ.get('MONGO_URL', '')
DB_NAME = os.environ.get('DB_NAME', 'ghumighumi')

# Render-optimized MongoDB Motor connection pool (single client instance)
# maxPoolSize=20, minPoolSize=1, maxIdleTimeMS=45000
client = AsyncIOMotorClient(
    MONGO_URL,
    maxPoolSize=50,
    minPoolSize=5,
    maxIdleTimeMS=45000,
    waitQueueTimeoutMS=5000,
    serverSelectionTimeoutMS=5000,
    connectTimeoutMS=5000
) if MONGO_URL else None

db = client[DB_NAME] if client else None

def get_db():
    return db

async def init_indexes():
    """Verify and create required database indexes on startup."""
    if db is None:
        logger.warning("MongoDB db instance not available for index initialization.")
        return
    try:
        await db.users.create_index("email", unique=True)
        await db.users.create_index("id", unique=True)
        await db.users.create_index("google_id", sparse=True)
        await db.users.create_index("role")
        await db.trips.create_index("id", unique=True)
        await db.trips.create_index("slug", sparse=True)
        await db.trips.create_index("trip_code", unique=True, sparse=True)
        await db.trips.create_index([("status", 1), ("start_date", 1)])
        await db.payments.create_index([("user_id", 1), ("trip_id", 1)])
        await db.payments.create_index([("trip_id", 1), ("status", 1)])
        await db.payments.create_index([("status", 1), ("created_at", -1)])
        await db.feedback.create_index([("trip_id", 1), ("status", 1), ("is_published", 1)])
        await db.trip_memories.create_index([("trip_id", 1), ("is_published", 1)])
        await db.students.create_index("user_id")
        await db.students.create_index("id")
        await db.students.create_index("trip_ids")
        await db.emergency_alerts.create_index([("status", 1), ("created_at", -1)])
        await db.emergency_alerts.create_index([("created_at", -1)])
        await db.itinerary.create_index([("trip_id", 1), ("day", 1)])
        await db.announcements.create_index([("trip_id", 1), ("created_at", -1)])
        await db.photos.create_index([("trip_id", 1), ("created_at", -1)])
        await db.student_profiles.create_index("user_id")
        await db.referral_codes.create_index("id", unique=True)
        await db.referral_codes.create_index("code", unique=True)
        await db.referral_codes.create_index([("category", 1), ("status", 1)])
        await db.distributed_locks.create_index("expires_at", expireAfterSeconds=0)
        await db.login_failures.create_index("updated_at", expireAfterSeconds=300)
        await db.promotions.create_index("id", unique=True)
        await db.feedback.create_index([("status", 1), ("is_published", 1), ("is_featured", 1), ("created_at", -1)])
        await db.payments.create_index([("created_at", -1)])
        await db.payments.create_index([("status", 1), ("created_at", -1)])
        await db.trips.create_index("name")
        await db.trips.create_index([("start_date", -1)])
        await db.trips.create_index([("status", 1), ("start_date", -1)])
        await db.trip_memories.create_index([("trip_id", 1), ("is_published", 1), ("sort_order", 1)])
        await db.feedback.create_index([("trip_id", 1), ("status", 1), ("is_published", 1), ("created_at", -1)])
        logger.info("MongoDB indexes verified successfully.")
    except Exception as e:
        logger.warning(f"Index initialization note: {e}")
