/**
 * API client — all calls go to FastAPI backend.
 * Re-export from api/client for consistency; TanStack Query uses these in hooks.
 */
export {
  getCropOptions,
  recommendCrop,
  processCropCsv,
  getSampleIotCsvUrl,
  detectDisease,
  askAI,
  askVoiceAI,
  health,
  getCropPrices,
  getCropPriceStates,
  getCropPriceDistricts,
  getCropPriceCrops,
  type CropRecommendationInput,
  type CropRecommendationOutput,
  type CropFromCsvRowResult,
  type CropFromCsvResponse,
  type DiseaseDetectionOutput,
  type VoiceAskResult,
  type CropPriceEntry,
  type CropPricesResponse,
} from "../api/client";
