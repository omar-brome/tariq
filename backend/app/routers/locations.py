"""Location autocomplete route."""
from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Location
from ..schemas import LocationOut

router = APIRouter(prefix="/locations", tags=["locations"])


@router.get("", response_model=list[LocationOut])
def search_locations(q: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Location)
    if q:
        like = f"%{q}%"
        query = query.filter(or_(Location.name_en.ilike(like), Location.name_ar.like(like)))
    return query.order_by(Location.popularity.desc()).limit(12).all()
