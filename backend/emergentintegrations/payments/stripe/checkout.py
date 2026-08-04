from pydantic import BaseModel
from typing import Dict, Any, Optional
import uuid

class CheckoutSessionRequest(BaseModel):
    amount: float
    currency: str
    success_url: str
    cancel_url: str
    metadata: Dict[str, Any]

class SessionResponse(BaseModel):
    session_id: str
    url: str

class StatusResponse(BaseModel):
    payment_status: str
    status: str

class WebhookResponse(BaseModel):
    payment_status: str
    session_id: str

class StripeCheckout:
    def __init__(self, api_key: str, webhook_url: str = ""):
        self.api_key = api_key
        self.webhook_url = webhook_url

    async def create_checkout_session(self, req: CheckoutSessionRequest) -> SessionResponse:
        session_id = f"cs_test_{uuid.uuid4().hex}"
        url = req.success_url.replace("{CHECKOUT_SESSION_ID}", session_id)
        return SessionResponse(session_id=session_id, url=url)

    async def get_checkout_status(self, session_id: str) -> StatusResponse:
        return StatusResponse(payment_status="paid", status="complete")

    async def handle_webhook(self, body: bytes, sig: str) -> WebhookResponse:
        return WebhookResponse(payment_status="paid", session_id="mock_session_id")
