from pydantic import BaseModel, ConfigDict, field_validator
from typing import List, Optional, Dict, Any

class IdentifierSchema(BaseModel):
    id: Optional[str] = None
    identifier_type: str
    identifier_value: str
    profile_url: Optional[str] = None
    status: Optional[str] = "UNVERIFIED"
    verification_method: Optional[str] = None
    verified_at: Optional[str] = None
    last_checked_at: Optional[str] = None
    metadata_json: Optional[Dict[str, Any]] = None
    model_config = ConfigDict(from_attributes=True)

    @field_validator("profile_url")
    @classmethod
    def reject_unsafe_url_scheme(cls, v: Optional[str]) -> Optional[str]:
        if v and not v.strip().lower().startswith(("http://", "https://")):
            raise ValueError("profile_url must be an http(s) URL")
        return v


class AffiliationSchema(BaseModel):
    id: Optional[str] = None
    organization_name: str
    university_id: Optional[str] = None
    college: Optional[str] = None
    department: Optional[str] = None
    position_title: Optional[str] = None
    academic_rank: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    is_current: Optional[bool] = False
    country: Optional[str] = None
    evidence_file_id: Optional[str] = None
    verification_status: Optional[str] = "UNVERIFIED"
    model_config = ConfigDict(from_attributes=True)


class UnifiedAcademicProfileResponse(BaseModel):
    id: str
    user_id: str
    organization_id: Optional[str] = None
    preferred_name_ar: Optional[str] = None
    preferred_name_en: Optional[str] = None
    name_variants_json: Optional[List[str]] = None
    academic_title: Optional[str] = None
    current_rank: Optional[str] = None
    target_rank: Optional[str] = None
    country: Optional[str] = None
    university: Optional[str] = None
    college: Optional[str] = None
    department: Optional[str] = None
    general_specialization: Optional[str] = None
    specific_specialization: Optional[str] = None
    discipline: Optional[str] = None
    research_interests_json: Optional[List[str]] = None
    keywords_ar_json: Optional[List[str]] = None
    keywords_en_json: Optional[List[str]] = None
    institutional_email: Optional[str] = None
    public_email: Optional[str] = None
    phone: Optional[str] = None
    short_bio_ar: Optional[str] = None
    short_bio_en: Optional[str] = None
    full_bio_ar: Optional[str] = None
    full_bio_en: Optional[str] = None
    profile_photo_file_id: Optional[str] = None
    visibility_status: str
    completeness_score: int
    created_at: str
    updated_at: Optional[str] = None
    identifiers: List[IdentifierSchema] = []
    affiliations: List[AffiliationSchema] = []
    model_config = ConfigDict(from_attributes=True)


class UnifiedAcademicProfileUpsert(BaseModel):
    preferred_name_ar: Optional[str] = None
    preferred_name_en: Optional[str] = None
    name_variants_json: Optional[List[str]] = None
    academic_title: Optional[str] = None
    current_rank: Optional[str] = None
    target_rank: Optional[str] = None
    country: Optional[str] = None
    university: Optional[str] = None
    college: Optional[str] = None
    department: Optional[str] = None
    general_specialization: Optional[str] = None
    specific_specialization: Optional[str] = None
    discipline: Optional[str] = None
    research_interests_json: Optional[List[str]] = None

    keywords_ar_json: Optional[List[str]] = None
    keywords_en_json: Optional[List[str]] = None
    institutional_email: Optional[str] = None
    public_email: Optional[str] = None
    phone: Optional[str] = None
    short_bio_ar: Optional[str] = None
    short_bio_en: Optional[str] = None
    full_bio_ar: Optional[str] = None
    full_bio_en: Optional[str] = None
    profile_photo_file_id: Optional[str] = None
    visibility_status: Optional[str] = "PUBLIC"
    identifiers: List[IdentifierSchema] = []
    affiliations: List[AffiliationSchema] = []


class ScholarlyAssetContributorSchema(BaseModel):
    id: Optional[str] = None
    user_id: Optional[str] = None
    external_name: Optional[str] = None
    orcid: Optional[str] = None
    author_order: int = 1
    is_corresponding_author: bool = False
    contribution_roles_json: Optional[List[str]] = None
    affiliation_text: Optional[str] = None
    contribution_percentage: Optional[float] = None
    verified_status: Optional[str] = "UNVERIFIED"
    model_config = ConfigDict(from_attributes=True)


class ScholarlyAssetFileSchema(BaseModel):
    id: Optional[str] = None
    file_id: str
    file_role: str
    version: int = 1
    is_primary: bool = False
    uploaded_by: Optional[str] = None
    created_at: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class ScholarlyAssetResponse(BaseModel):
    id: str
    organization_id: Optional[str] = None
    owner_user_id: str
    created_by: Optional[str] = None
    title_ar: Optional[str] = None
    title_en: Optional[str] = None
    abstract_ar: Optional[str] = None
    abstract_en: Optional[str] = None
    asset_type: str
    lifecycle_status: str
    primary_discipline: Optional[str] = None
    secondary_disciplines_json: Optional[List[str]] = None
    keywords_json: Optional[List[str]] = None
    doi: Optional[str] = None
    issn: Optional[str] = None
    isbn: Optional[str] = None
    journal_name: Optional[str] = None
    publisher: Optional[str] = None
    publication_date: Optional[str] = None
    acceptance_date: Optional[str] = None
    conference_name: Optional[str] = None
    language: str
    visibility: str
    source_module: Optional[str] = None
    source_record_id: Optional[str] = None
    parent_asset_id: Optional[str] = None
    version_number: int
    metadata_json: Optional[Dict[str, Any]] = None
    created_at: str
    updated_at: Optional[str] = None
    contributors: List[ScholarlyAssetContributorSchema] = []
    files: List[ScholarlyAssetFileSchema] = []
    # Output-only: never accepted on ScholarlyAssetCreate, so a client
    # cannot set or spoof it — always computed server-side from whether a
    # real PublicationSubmission exists for this asset (see
    # compute_publication_provenance in routers/academic_foundation.py).
    # None until lifecycle_status == PUBLISHED (no publication claim to
    # attribute provenance to before then).
    publication_verification_status: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class PublicScholarlyAssetResponse(BaseModel):
    id: str
    title_ar: Optional[str] = None
    title_en: Optional[str] = None
    abstract_ar: Optional[str] = None
    abstract_en: Optional[str] = None
    asset_type: str
    journal_name: Optional[str] = None
    publisher: Optional[str] = None
    publication_date: Optional[str] = None
    conference_name: Optional[str] = None
    doi: Optional[str] = None
    language: str
    # Same output-only, server-computed provenance as ScholarlyAssetResponse
    # — never internal verification machinery (no submission IDs, reviewer
    # data, etc.), just the truthful BASEERAH_PIPELINE_VERIFIED /
    # SELF_DECLARED label itself.
    publication_verification_status: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class PublicIdentifierResponse(BaseModel):
    identifier_type: str
    identifier_value: str
    profile_url: Optional[str] = None
    status: Optional[str] = "UNVERIFIED"
    model_config = ConfigDict(from_attributes=True)


class PublicAffiliationResponse(BaseModel):
    organization_name: str
    college: Optional[str] = None
    department: Optional[str] = None
    position_title: Optional[str] = None
    academic_rank: Optional[str] = None
    is_current: Optional[bool] = False
    country: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class PublicProfileResponse(BaseModel):
    has_photo: bool = False
    preferred_name_ar: Optional[str] = None
    preferred_name_en: Optional[str] = None
    academic_title: Optional[str] = None
    current_rank: Optional[str] = None
    country: Optional[str] = None
    university: Optional[str] = None
    college: Optional[str] = None
    department: Optional[str] = None
    general_specialization: Optional[str] = None
    specific_specialization: Optional[str] = None
    discipline: Optional[str] = None
    research_interests_json: Optional[List[str]] = None
    keywords_ar_json: Optional[List[str]] = None
    keywords_en_json: Optional[List[str]] = None
    public_email: Optional[str] = None
    short_bio_ar: Optional[str] = None
    short_bio_en: Optional[str] = None
    full_bio_ar: Optional[str] = None
    full_bio_en: Optional[str] = None
    completeness_score: int
    identifiers: List[PublicIdentifierResponse] = []
    affiliations: List[PublicAffiliationResponse] = []
    scholarly_assets: List[PublicScholarlyAssetResponse] = []


class ScholarlyAssetCreate(BaseModel):
    title_ar: Optional[str] = None
    title_en: Optional[str] = None
    abstract_ar: Optional[str] = None
    abstract_en: Optional[str] = None
    asset_type: str
    lifecycle_status: Optional[str] = "DRAFT"
    primary_discipline: Optional[str] = None
    secondary_disciplines_json: Optional[List[str]] = None
    keywords_json: Optional[List[str]] = None
    doi: Optional[str] = None
    issn: Optional[str] = None
    isbn: Optional[str] = None
    journal_name: Optional[str] = None
    publisher: Optional[str] = None
    publication_date: Optional[str] = None
    acceptance_date: Optional[str] = None
    conference_name: Optional[str] = None
    language: Optional[str] = "ar"
    visibility: Optional[str] = "PUBLIC"
    source_module: Optional[str] = None
    source_record_id: Optional[str] = None
    parent_asset_id: Optional[str] = None
    metadata_json: Optional[Dict[str, Any]] = None
    contributors: List[ScholarlyAssetContributorSchema] = []
    files: List[ScholarlyAssetFileSchema] = []
