import time
from typing import Dict, Any
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from config import PORT, HOST, CORS_ORIGINS
from models.schemas import (
    ClusteringRequest,
    ClusteringResponse,
    DimensionalityRequest,
    DimensionalityResponse,
    ValidationRequest,
    ValidationResponse,
    AnomalyRequest,
    AnomalyResponse,
    SIHBenchmarkRequest,
    SIHBenchmarkResponse,
    ProposedActorGroupsRequest,
    ProposedActorGroupsResponse,
)
from algorithms import (
    perform_clustering,
    perform_dimensionality_reduction,
    evaluate_clustering_metrics,
    detect_anomalies,
    evaluate_sih_benchmark,
    generate_proposed_actor_groups,
    extract_stylometric_features,
    extract_behavioral_features,
)

app = FastAPI(
    title="Dark Web Threat Actor Deanonymizer - ML Microservice",
    description="Unsupervised Machine Learning & Stylometric Analytics Microservice using FastAPI and Scikit-learn",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time-Sec"] = f"{process_time:.4f}"
    return response

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": str(exc), "type": type(exc).__name__}
    )

@app.get("/health", tags=["Health"])
@app.get("/api/v1/health", tags=["Health"])
async def health_check() -> Dict[str, Any]:
    return {
        "status": "UP",
        "service": "Dark Web Deanonymizer Python ML Microservice",
        "engine": "Scikit-Learn + SciPy + NumPy",
        "version": "1.0.0",
        "supported_algorithms": {
            "clustering": ["kmeans", "kmedoids", "hierarchical", "dbscan"],
            "dimensionality": ["pca", "tsne"],
            "validation": ["silhouette", "inertia_elbow", "davies_bouldin"],
            "anomaly": ["isolation_forest", "lof"],
            "distance_metrics": ["euclidean", "manhattan", "cosine"],
            "scaling_methods": ["standard", "minmax", "robust", "none"]
        }
    }

# ---------------------------------------------------------------------------
# ML Endpoints
# ---------------------------------------------------------------------------

@app.post(
    "/api/v1/ml/cluster",
    response_model=ClusteringResponse,
    tags=["Clustering"]
)
async def cluster_personas(req: ClusteringRequest) -> ClusteringResponse:
    try:
        return perform_clustering(req)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Clustering execution error: {str(e)}")


@app.post(
    "/api/v1/ml/dimensionality",
    response_model=DimensionalityResponse,
    tags=["Dimensionality Reduction"]
)
async def reduce_dimensionality(req: DimensionalityRequest) -> DimensionalityResponse:
    try:
        return perform_dimensionality_reduction(req)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Dimensionality reduction error: {str(e)}")


@app.post(
    "/api/v1/ml/validation",
    response_model=ValidationResponse,
    tags=["Cluster Validation"]
)
async def validate_clusters(req: ValidationRequest) -> ValidationResponse:
    try:
        return evaluate_clustering_metrics(req)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Validation evaluation error: {str(e)}")


@app.post(
    "/api/v1/ml/anomaly",
    response_model=AnomalyResponse,
    tags=["Anomaly Detection"]
)
async def detect_persona_anomalies(req: AnomalyRequest) -> AnomalyResponse:
    try:
        return detect_anomalies(req)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Anomaly detection error: {str(e)}")


@app.post(
    "/api/v1/ml/sih-benchmark",
    response_model=SIHBenchmarkResponse,
    tags=["SIH 2026 Problem Statement (SIH26151)"]
)
async def benchmark_sih_pipeline(req: SIHBenchmarkRequest) -> SIHBenchmarkResponse:
    try:
        return evaluate_sih_benchmark(req)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SIH benchmark evaluation error: {str(e)}")


@app.post(
    "/api/v1/ml/proposed-groups",
    response_model=ProposedActorGroupsResponse,
    tags=["SIH 2026 Problem Statement (SIH26151)"]
)
async def propose_actor_groups(req: ProposedActorGroupsRequest) -> ProposedActorGroupsResponse:
    try:
        return generate_proposed_actor_groups(req)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Proposed actor grouping error: {str(e)}")


@app.post(
    "/api/v1/ml/extract-features",
    tags=["Feature Extraction"]
)
async def extract_features_endpoint(req: Dict[str, Any]) -> Dict[str, Any]:
    text = req.get("text", "")
    timestamps = req.get("timestamps", [])
    timezone_str = req.get("timezone", None)

    stylo = extract_stylometric_features(text)
    behav = extract_behavioral_features(timestamps, timezone_str)

    combined = {}
    combined.update(stylo)
    combined.update(behav)

    return {
        "status": "SUCCESS",
        "stylometric_features": stylo,
        "behavioral_features": behav,
        "combined_features": combined
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host=HOST, port=PORT, reload=False)
