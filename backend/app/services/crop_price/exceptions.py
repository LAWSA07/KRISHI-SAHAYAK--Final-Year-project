"""Custom exception classes for crop price fetching operations."""


class CropPriceError(Exception):
    """Base exception for all crop price related errors."""

    pass


class DataSourceError(CropPriceError):
    """Raised when there's an error accessing the data source."""

    def __init__(self, message: str, source: str = "unknown"):
        self.source = source
        super().__init__(f"[{source}] {message}")


class NetworkError(CropPriceError):
    """Raised when there's a network-related error."""

    def __init__(self, message: str, status_code: int | None = None):
        self.status_code = status_code
        super().__init__(message)


class DataNotFoundError(CropPriceError):
    """Raised when no data is found for the given parameters."""

    def __init__(self, message: str, state: str | None = None, district: str | None = None):
        self.state = state
        self.district = district
        super().__init__(message)


class DataValidationError(CropPriceError):
    """Raised when fetched data fails validation."""

    pass
