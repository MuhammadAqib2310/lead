"""
Notification Helper — creates in-app notifications for real events
"""
from sqlalchemy.orm import Session
from app.models.notification import Notification


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    type: str = "info",   # info | success | warning | error
    link: str = None,
):
    """Create a notification for a user"""
    n = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=type,
        action_url=link,
    )
    db.add(n)
    db.commit()
    return n
