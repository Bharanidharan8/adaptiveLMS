"""Re-exported diagnostic schemas for router clarity."""

from app.schemas.submission import (
    DailyErrorCount,
    DiagnosticEventResponse,
    DiagnosticsAnalyticsResponse,
    ErrorTypeCount,
    LabErrorCount,
)

__all__ = [
    "DailyErrorCount",
    "DiagnosticEventResponse",
    "DiagnosticsAnalyticsResponse",
    "ErrorTypeCount",
    "LabErrorCount",
]
