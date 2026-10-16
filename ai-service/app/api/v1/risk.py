"""
UniSmart AI - Student Early Warning & Dropout Risk API Routes
"""
from fastapi import APIRouter, HTTPException
from app.schemas.risk import RiskPredictRequest, RiskPredictResponse
from app.services.risk_service import RiskService

router = APIRouter()


@router.post("/predict", response_model=RiskPredictResponse)
async def predict_risk(payload: RiskPredictRequest):
    """
    Infer student failure and dropout risk index using composite multi-factor evaluation.
    """
    try:
        response = RiskService.predict_risk(payload)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Risk prediction error: {str(e)}")
