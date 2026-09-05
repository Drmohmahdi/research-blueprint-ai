from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import List, Optional

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=64, pattern=r"^[A-Za-z0-9._-]+$")
    password: str = Field(..., min_length=1, max_length=256)
    email: str = Field(..., min_length=5, max_length=254)
    role: str = Field(..., min_length=1, max_length=64)  # Researcher, Student, Supervisor, Statistician

    @field_validator("email")
    @classmethod
    def validate_register_email(cls, value: str) -> str:
        cleaned = value.strip()
        if "@" not in cleaned:
            raise ValueError("Invalid email address")
        local, _, domain = cleaned.partition("@")
        if not local or "." not in domain or domain.startswith(".") or domain.endswith("."):
            raise ValueError("Invalid email address")
        return cleaned.lower()


class UserLogin(BaseModel):
    username: str
    password: str


class PasswordForgotRequest(BaseModel):
    email: str


class PasswordResetRequest(BaseModel):
    token: str
    new_password: str


class EmailVerifyRequest(BaseModel):
    token: str


class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    role: str
    account_status: str = "ACTIVE"
    email_verified: bool = False
    is_global_admin: bool = False
    org_id: Optional[str] = None
    org_role: Optional[str] = None
    permissions: List[str] = Field(default_factory=list)
    verification_token: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class SessionResponse(BaseModel):
    token: str
    username: str
    role: str


class SessionListItem(BaseModel):
    id: str
    expires_at: str
    is_current: bool


class SessionRevokeResponse(BaseModel):
    ok: bool
    revoked: int = 0
