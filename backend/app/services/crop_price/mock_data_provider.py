"""Mock data provider for crop prices. Supports predefined crops and manual/custom crop names."""

from datetime import date
from typing import List, Optional

from .models import CropPrice

# All Indian states/UTs with sample districts (matches data.gov.in mandi API)
STATES_DISTRICTS: dict[str, list[str]] = {
    "Andhra Pradesh": ["Guntur", "Kurnool", "Chittoor", "Kadapa", "Anantapur", "East Godavari", "West Godavari"],
    "Arunachal Pradesh": ["Itanagar", "Papum Pare", "Changlang", "Lohit", "West Kameng"],
    "Assam": ["Kamrup", "Dibrugarh", "Jorhat", "Nagaon", "Sonitpur", "Cachar", "Tinsukia"],
    "Bihar": ["Patna", "Muzaffarpur", "Gaya", "Bhagalpur", "Purnia", "Darbhanga", "Samastipur"],
    "Chhattisgarh": ["Raipur", "Bilaspur", "Durg", "Rajnandgaon", "Korba", "Raigarh"],
    "Goa": ["North Goa", "South Goa"],
    "Gujarat": ["Ahmedabad", "Surat", "Rajkot", "Vadodara", "Mehsana", "Banaskantha", "Kheda"],
    "Haryana": ["Rohtak", "Hisar", "Karnal", "Faridabad", "Sonipat", "Panipat", "Ambala"],
    "Himachal Pradesh": ["Shimla", "Solan", "Kangra", "Mandi", "Hamirpur", "Una"],
    "Jharkhand": ["Ranchi", "Dhanbad", "Bokaro", "Jamshedpur", "Deoghar", "Hazaribagh"],
    "Karnataka": ["Bengaluru", "Mysuru", "Hubballi", "Belagavi", "Dharwad", "Ballari", "Dakshina Kannada"],
    "Kerala": ["Kottayam", "Kannur", "Thiruvananthapuram", "Ernakulam", "Kozhikode", "Malappuram", "Palakkad", "Thrissur"],
    "Madhya Pradesh": ["Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain", "Sagar", "Rewa"],
    "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Kolhapur", "Yavatmal", "Nashik", "Aurangabad", "Ahmednagar", "Satara"],
    "Manipur": ["Imphal East", "Imphal West", "Thoubal", "Bishnupur", "Churachandpur"],
    "Meghalaya": ["East Khasi Hills", "West Garo Hills", "Ri Bhoi", "East Garo Hills"],
    "Mizoram": ["Aizawl", "Lunglei", "Champhai", "Serchhip", "Mamit"],
    "Nagaland": ["Kohima", "Dimapur", "Mokokchung", "Tuensang", "Wokha"],
    "Odisha": ["Khordha", "Cuttack", "Ganjam", "Baleshwar", "Sambalpur", "Koraput", "Mayurbhanj"],
    "Punjab": ["Ludhiana", "Amritsar", "Patiala", "Jalandhar", "Bathinda", "Sangrur", "Firozpur"],
    "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Bikaner", "Ajmer", "Bharatpur", "Sikar"],
    "Sikkim": ["East Sikkim", "South Sikkim", "West Sikkim", "North Sikkim"],
    "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Erode", "Salem", "Tiruppur", "Dharmapuri", "Thanjavur", "Kanniyakumari"],
    "Telangana": ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar", "Khammam", "Mahabubnagar", "Nalgonda"],
    "Tripura": ["West Tripura", "South Tripura", "North Tripura", "Dhalai", "Unakoti"],
    "Uttar Pradesh": ["Lucknow", "Kanpur", "Varanasi", "Agra", "Meerut", "Allahabad", "Bareilly", "Ghaziabad", "Gorakhpur"],
    "Uttarakhand": ["Dehradun", "Haridwar", "Udham Singh Nagar", "Nainital", "Almora", "Pauri Garhwal"],
    "West Bengal": ["Kolkata", "Medinipur(E)", "Medinipur(W)", "Murshidabad", "Malda", "Nadia", "Bardhaman", "Hooghly", "Cooch Behar", "Jalpaiguri"],
    # Union Territories
    "Andaman and Nicobar Islands": ["South Andaman", "North Andaman", "Nicobar"],
    "Chandigarh": ["Chandigarh"],
    "Dadra and Nagar Haveli and Daman and Diu": ["Dadra and Nagar Haveli", "Daman", "Diu"],
    "Delhi": ["Central Delhi", "North Delhi", "South Delhi", "East Delhi", "West Delhi", "North East Delhi", "North West Delhi", "Shahdara", "South East Delhi", "South West Delhi"],
    "Jammu and Kashmir": ["Srinagar", "Jammu", "Anantnag", "Baramulla", "Budgam", "Kulgam", "Pulwama", "Shopian", "Ganderbal", "Bandipora", "Kupwara", "Kathua", "Samba", "Udhampur", "Reasi", "Rajouri", "Poonch", "Doda", "Ramban", "Kishtwar"],
    "Ladakh": ["Leh", "Kargil"],
    "Lakshadweep": ["Lakshadweep"],
    "Puducherry": ["Puducherry", "Karaikal", "Mahe", "Yanam"],
}

# Predefined crops with base price ranges (Rs/quintal)
BASE_CROP_PRICES: dict[str, tuple[float, float]] = {
    "Wheat": (2000, 2400),
    "Rice": (1700, 2100),
    "Tomato": (1000, 1800),
    "Potato": (700, 1200),
    "Onion": (1400, 2000),
    "Cotton": (5000, 6500),
    "Sugarcane": (250, 350),
    "Turmeric": (11000, 15000),
    "Maize": (1800, 2200),
    "Soybean": (4000, 5000),
    "Mustard": (4500, 5500),
    "Groundnut": (5000, 6500),
    "Chilli": (8000, 12000),
    "Coriander": (6000, 9000),
    "Garlic": (4000, 6000),
    "Ginger": (8000, 12000),
    "Brinjal": (800, 1500),
    "Cauliflower": (1000, 2000),
    "Cabbage": (600, 1200),
    "Okra": (2000, 3500),
    "Cucumber": (800, 1500),
    "Lady Finger": (2000, 3500),
    "Paddy": (1700, 2100),
    "Bajra": (1500, 2000),
    "Jowar": (1800, 2300),
    "Ragi": (2500, 3500),
    "Green Gram": (6000, 8000),
    "Black Gram": (5500, 7500),
    "Red Gram": (5500, 7500),
}


def _price_range_for_crop(crop_name: str) -> tuple[float, float]:
    """Get base price range for a crop; generate for unknown crops."""
    key = crop_name.strip().title()
    if key in BASE_CROP_PRICES:
        return BASE_CROP_PRICES[key]
    # For manual/custom crops: use a generic range based on hash for consistency
    base = 2000 + (hash(key) % 5000)
    return (base * 0.85, base * 1.15)


def _market_name_for_district(district: str) -> str:
    return f"{district} Mandi"


def get_mock_prices(
    state: str,
    district: Optional[str] = None,
    crop_name: Optional[str] = None,
    price_date: Optional[date] = None,
) -> List[CropPrice]:
    """Generate mock crop price data. Supports any state, district, and crop (including manual/custom)."""
    if price_date is None:
        price_date = date.today()

    state_title = state.strip().title()
    districts_to_use: list[str] = []
    if district:
        districts_to_use = [district.strip().title()]
    else:
        districts_to_use = list(STATES_DISTRICTS.get(state_title, [f"{state_title} Central"]))
        if not districts_to_use:
            districts_to_use = [f"{state_title} Mandi"]

    crops_to_use: list[str] = []
    if crop_name:
        crops_to_use = [crop_name.strip().title()]
    else:
        crops_to_use = list(BASE_CROP_PRICES.keys())[:8]

    prices: List[CropPrice] = []
    for d in districts_to_use[:5]:
        for c in crops_to_use:
            min_p, max_p = _price_range_for_crop(c)
            modal = (min_p + max_p) / 2
            prices.append(
                CropPrice(
                    crop_name=c,
                    min_price=round(min_p, 2),
                    max_price=round(max_p, 2),
                    modal_price=round(modal, 2),
                    market_name=_market_name_for_district(d),
                    district=d,
                    state=state_title,
                    price_date=price_date,
                )
            )

    return prices
