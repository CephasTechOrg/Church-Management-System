from pydantic import BaseModel, EmailStr
from datetime import date, datetime
from typing import Optional

class MemberBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    address: Optional[str] = None
    date_of_birth: Optional[date] = None
    occupation: Optional[str] = None
    gender: Optional[str] = None
    marital_status: Optional[str] = None
    position: Optional[str] = None
    image_url: Optional[str] = None

class MemberCreate(MemberBase):
    pass

class MemberUpdate(MemberBase):
    pass

class Member(MemberBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
