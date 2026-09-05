from pydantic import BaseModel, ConfigDict, Field, model_validator
from typing import List, Optional, Literal

# ── Literature Synthesis & Studies Schemas ──────────────────────────────────
class LiteratureStudyBase(BaseModel):
    author: str
    year: int
    sampleSize: int = Field(gt=0, description="Sample size must be positive")
    effectSize: float
    ciLower: float
    ciUpper: float
    source: Optional[str] = "manual"
    doi: Optional[str] = None
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_study_bounds(self):
        if self.ciLower > self.ciUpper:
            raise ValueError("Confidence interval lower bound cannot exceed upper bound")
        return self


class LiteratureStudyCreate(LiteratureStudyBase):
    id: Optional[str] = None


class LiteratureStudyPatch(BaseModel):
    sampleSize: Optional[int] = Field(default=None, gt=0)
    effectSize: Optional[float] = None
    ciLower: Optional[float] = None
    ciUpper: Optional[float] = None
    notes: Optional[str] = None


class LiteratureStudySchema(LiteratureStudyBase):
    id: str
    projectId: str
    organizationId: Optional[str] = None
    createdAt: str
    updatedAt: str
    model_config = ConfigDict(from_attributes=True)


class LiteratureStudyBatchSyncRequest(BaseModel):
    studies: List[LiteratureStudyCreate]


class LiteratureSynthesisResponse(BaseModel):
    projectId: str
    studies: List[LiteratureStudySchema]
    totalStudies: int
    totalSampleCount: int
    pooledEffectSize: float
    pooledLower: float
    pooledUpper: float
    heterogeneityQ: float
    heterogeneityI2: float


class LiteratureImportRequest(BaseModel):
    query: str = Field(min_length=3, max_length=400)
    source: Literal["crossref", "pubmed"] = "crossref"


class LiteratureImportResponse(BaseModel):
    query: str
    source: str
    imported: int
    skipped: int
    studies: List[LiteratureStudySchema]


# ── PRISMA Flow Schemas ─────────────────────────────────────────────────────
class PrismaFlowBase(BaseModel):
    identified: int = Field(ge=0, default=0)
    duplicates: int = Field(ge=0, default=0)
    excludedScreening: int = Field(ge=0, default=0)
    excludedEligibility: int = Field(ge=0, default=0)
    source: Optional[str] = "manual"
    notes: Optional[str] = None

    @model_validator(mode="after")
    def validate_prisma_counts(self):
        if self.duplicates > self.identified:
            raise ValueError("Duplicates removed cannot exceed identified records")
        screened = self.identified - self.duplicates
        if self.excludedScreening > screened:
            raise ValueError("Records excluded during screening cannot exceed screened records")
        eligible = screened - self.excludedScreening
        if self.excludedEligibility > eligible:
            raise ValueError("Full-text reports excluded cannot exceed eligible reports sought")
        return self


class PrismaFlowUpsertRequest(PrismaFlowBase):
    pass


class PrismaFlowResponse(PrismaFlowBase):
    id: str
    projectId: str
    organizationId: Optional[str] = None
    screened: int = 0
    eligible: int = 0
    included: int = 0
    createdAt: str
    updatedAt: str
    model_config = ConfigDict(from_attributes=True)
