from pydantic import BaseModel, ConfigDict, Field
from typing import List, Optional, Dict, Any

from .schemas_promotion import *  # noqa: F403
from .schemas_review import *  # noqa: F403
from .schemas_auth import *  # noqa: F403
from .schemas_saas import *  # noqa: F403
from .schemas_academic import *  # noqa: F403
from .schemas_literature import *  # noqa: F403
from .schemas_platform import *  # noqa: F403

class SampleSettingsSchema(BaseModel):
    populationSize: Optional[int] = None
    marginOfError: float = 0.05
    confidenceLevel: float = 0.95
    expectedPower: float = 0.80
    expectedEffectSize: float = 0.5
    expectedAttritionRate: float = 0.15
    groupsCount: float = 2.0
    # Omitted when unset so that protocol fingerprints of older projects hold.
    plannedSampleSize: Optional[int] = Field(default=None, ge=1, exclude_if=lambda value: value is None)


class VariableSchema(BaseModel):
    id: str
    nameAr: str
    nameEn: str
    type: str # independent, dependent, mediator, moderator, control
    scale: str # nominal, ordinal, interval, ratio
    maxValue: Optional[float] = None
    minValue: Optional[float] = None
    descriptionAr: Optional[str] = None
    descriptionEn: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class QuestionSchema(BaseModel):
    id: str
    textAr: str
    textEn: str
    associatedVariables: List[str]
    model_config = ConfigDict(from_attributes=True)


class HypothesisSchema(BaseModel):
    id: str
    questionId: Optional[str] = None
    textAr: str
    textEn: str
    type: str # null, directional, non-directional
    independentVarId: Optional[str] = None
    dependentVarId: Optional[str] = None
    mediatorVarId: Optional[str] = None
    moderatorVarId: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


class MeasurementInstrumentSchema(BaseModel):
    variableId: str
    name: str
    kind: str
    itemCount: Optional[int] = None
    scoringPlan: str
    validityPlan: str
    reliabilityMethod: str
    reliabilityValue: Optional[float] = None


class HypothesisAnalysisPlanSchema(BaseModel):
    hypothesisId: str
    statisticalTest: str
    assumptionsPlan: str
    effectSizeMetric: str
    notes: Optional[str] = None


class EthicsFeasibilityPlanSchema(BaseModel):
    approvalStatus: str
    consentPlan: str
    privacyPlan: str
    riskMitigationPlan: str


class PreRegistrationRevisionSchema(BaseModel):
    id: str
    protocolVersion: int
    hash: str
    lockedAt: str
    protocolSnapshot: Dict[str, Any]


class ProjectCreate(BaseModel):
    titleAr: str
    titleEn: str
    departmentAr: Optional[str] = None
    departmentEn: Optional[str] = None
    institutionAr: Optional[str] = None
    institutionEn: Optional[str] = None
    descriptionAr: Optional[str] = None
    descriptionEn: Optional[str] = None
    problemStatementAr: Optional[str] = None
    problemStatementEn: Optional[str] = None
    studyDesign: str
    variables: List[VariableSchema]
    questions: List[QuestionSchema]
    hypotheses: List[HypothesisSchema]
    sampleSettings: SampleSettingsSchema
    activePathId: Optional[str] = None
    completedSteps: Optional[List[str]] = None
    objectives: Optional[str] = None
    timeline: Optional[str] = None
    ethics: Optional[str] = None
    ethicsFeasibilityPlan: Optional[EthicsFeasibilityPlanSchema] = None
    measurementInstruments: Optional[List[MeasurementInstrumentSchema]] = None
    hypothesisAnalysisPlans: Optional[List[HypothesisAnalysisPlanSchema]] = None
    preRegistrationHash: Optional[str] = None
    preRegistrationLockedAt: Optional[str] = None
    preRegistrationHistory: Optional[List[PreRegistrationRevisionSchema]] = None


class ProjectUpdate(ProjectCreate):
    # Server version the client edited; a stale one is refused instead of overwriting.
    baseVersion: Optional[int] = None


class ProjectResponse(BaseModel):
    id: str
    titleAr: str
    titleEn: str
    departmentAr: Optional[str] = None
    departmentEn: Optional[str] = None
    institutionAr: Optional[str] = None
    institutionEn: Optional[str] = None
    descriptionAr: Optional[str] = None
    descriptionEn: Optional[str] = None
    problemStatementAr: Optional[str] = None
    problemStatementEn: Optional[str] = None
    studyDesign: str
    variables: List[VariableSchema]
    questions: List[QuestionSchema]
    hypotheses: List[HypothesisSchema]
    sampleSettings: SampleSettingsSchema
    preRegistrationHash: Optional[str] = None
    preRegistrationLockedAt: Optional[str] = None
    preRegistrationHistory: Optional[List[PreRegistrationRevisionSchema]] = None
    version: int
    activePathId: Optional[str] = None
    completedSteps: Optional[List[str]] = None
    intelligenceProfile: Optional[Dict[str, Any]] = None
    organizationId: Optional[str] = None
    objectives: Optional[str] = None
    timeline: Optional[str] = None
    ethics: Optional[str] = None
    ethicsFeasibilityPlan: Optional[EthicsFeasibilityPlanSchema] = None
    measurementInstruments: Optional[List[MeasurementInstrumentSchema]] = None
    hypothesisAnalysisPlans: Optional[List[HypothesisAnalysisPlanSchema]] = None
    model_config = ConfigDict(from_attributes=True)


class TitleAnalysisRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)


class TitleAnalysisResponse(BaseModel):
    independentVariables: List[str]
    dependentVariables: List[str]
    mediators: List[str]
    moderators: List[str]
    controls: List[str]
    population: str
    context: str
    suggestedMethodology: str
    confidence: float
    ambiguities: List[str]
    followUpQuestions: List[str]
    isFallback: bool = False


class SimulationParamsSchema(BaseModel):
    preTestMean: float
    preTestSd: float
    expectedGain: float
    gainType: str # fixed, relative, regression
    betaPre: Optional[float] = 0.8
    betaTreatment: Optional[float] = 10.0
    betaEngagement: Optional[float] = 5.0
    errorSd: float = 6.0
    interventionEngagement: float = 0.85
    attritionRate: float = 0.15
    maxScore: float = 100.0
    seed: int = 42
    iterations: int = Field(default=1000, ge=1, le=10000)


class SimulatedStudentRow(BaseModel):
    studentId: str
    group: str
    preScore: float
    postScore: float
    engagement: float
    retained: bool


class SimulationSummary(BaseModel):
    treatmentSize: int
    controlSize: int
    preMeanTreatment: float
    preMeanControl: float
    postMeanTreatment: float
    postMeanControl: float
    meanGainTreatment: float
    meanGainControl: float
    cohensD: float
    pValue: float
    statisticalPower: float
    attritionCount: int
    successProbability: float


class SimulationResponse(BaseModel):
    observedActualData: List[SimulatedStudentRow]
    summary: SimulationSummary


class DataInspectionResponse(BaseModel):
    qualityScore: int
    issues: List[str]


class SimulationJobResponse(BaseModel):
    id: str
    status: str
    progress: int
    sampleSize: int
    createdAt: str
    result: Optional[SimulationResponse] = None
    error: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


