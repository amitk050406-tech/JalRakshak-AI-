"""Real Indian river basin configurations with authentic river centerlines, gauges & critical assets."""

from __future__ import annotations

from typing import Any

BASINS: dict[str, dict[str, Any]] = {
    "brahmaputra_assam": {
        "id": "brahmaputra_assam",
        "name": "Brahmaputra Valley — Guwahati",
        "short_name": "Assam · Brahmaputra",
        "state": "Assam",
        "river_name": "Brahmaputra River",
        "center_lat": 26.192,
        "center_lon": 91.705,
        "default_zoom": 11.6,
        "default_pitch": 48,
        "default_bearing": -10,
        "bbox": [91.50, 26.07, 91.90, 26.30],
        "elevation_m": 55.0,
        "warning_level_m": 48.68,
        "danger_level_m": 49.68,
        "base_discharge_m3s": 28400.0,
        "population_est": 1150000,
        "area_km2": 842.0,
        "default_rainfall_24h": 118.0,
        "default_antecedent_72h": 246.0,
        "default_soil_sat": 88.0,
        "default_hist_freq": 0.84,
        "default_impervious": 38.0,
        "default_slope": 1.3,
        "current_risk_level": "High",
        "current_risk_score": 78.4,
        "featured_event_id": "assam_2022_brahmaputra",
        "description": (
            "Wide braided alluvial channel squeezed between Nilachal/Kamakhya hills and "
            "North Guwahati granite ridges. High monsoon runoff sensitivity and rapid bankline spill."
        ),
        # [lon, lat] following the real braided Brahmaputra channel around Guwahati, North Guwahati & Saraighat Bridge
        "river_line": [
            [91.900, 26.238],
            [91.862, 26.224],
            [91.825, 26.212],
            [91.788, 26.204],
            [91.752, 26.196],
            [91.722, 26.189],
            [91.694, 26.180],
            [91.669, 26.174],
            [91.635, 26.170],
            [91.595, 26.171],
            [91.550, 26.178],
            [91.500, 26.190],
        ],
        "river_width_deg": 0.0092,
        "secondary_channels": [
            [[91.882, 26.232], [91.840, 26.226], [91.795, 26.214], [91.748, 26.198]],
            [[91.695, 26.179], [91.652, 26.185], [91.610, 26.181], [91.565, 26.176]],
            [[91.658, 26.166], [91.622, 26.135], [91.640, 26.114], [91.668, 26.112]], # Deepor Beel outflow link
        ],
        "gauges": [
            {
                "id": "g_as_1", "name": "D.C. Court Gauge (Guwahati)",
                "lat": 26.195, "lon": 91.752,
                "warning_level_m": 48.68, "danger_level_m": 49.68,
                "current_level_m": 50.12, "discharge_m3s": 38900.0, "trend": "rising",
            },
            {
                "id": "g_as_2", "name": "Saraighat Bridge Station",
                "lat": 26.175, "lon": 91.669,
                "warning_level_m": 47.90, "danger_level_m": 48.95,
                "current_level_m": 49.18, "discharge_m3s": 36400.0, "trend": "rising",
            },
            {
                "id": "g_as_3", "name": "Chandrapur Upstream Monitor",
                "lat": 26.223, "lon": 91.860,
                "warning_level_m": 51.00, "danger_level_m": 52.10,
                "current_level_m": 51.72, "discharge_m3s": 40200.0, "trend": "steady",
            },
        ],
        "infrastructure": [
            {"id": "inf_as_1", "name": "Saraighat Rail-Road Bridge", "asset_type": "bridge", "lat": 26.174, "lon": 91.669, "elevation_m": 53.0, "criticality": "high"},
            {"id": "inf_as_2", "name": "Gauhati Medical College Hospital", "asset_type": "hospital", "lat": 26.154, "lon": 91.771, "elevation_m": 58.2, "criticality": "high"},
            {"id": "inf_as_3", "name": "Fancy Bazar Riverfront Market", "asset_type": "shelter", "lat": 26.185, "lon": 91.737, "elevation_m": 50.1, "criticality": "high"},
            {"id": "inf_as_4", "name": "North Guwahati Ferry Terminal", "asset_type": "embankment", "lat": 26.200, "lon": 91.743, "elevation_m": 49.8, "criticality": "high"},
            {"id": "inf_as_5", "name": "LGBI Airport Approach Corridor", "asset_type": "airport", "lat": 26.106, "lon": 91.586, "elevation_m": 49.5, "criticality": "high"},
            {"id": "inf_as_6", "name": "Uzan Bazar Water Intake Works", "asset_type": "waterworks", "lat": 26.192, "lon": 91.758, "elevation_m": 50.4, "criticality": "high"},
            {"id": "inf_as_7", "name": "Maligaon Grid Substation", "asset_type": "substation", "lat": 26.161, "lon": 91.688, "elevation_m": 53.6, "criticality": "medium"},
            {"id": "inf_as_8", "name": "Pandu Port Relief Staging Camp", "asset_type": "shelter", "lat": 26.169, "lon": 91.682, "elevation_m": 51.0, "criticality": "medium"},
        ],
    },
    "yamuna_delhi": {
        "id": "yamuna_delhi",
        "name": "Yamuna Floodplain — Delhi NCR",
        "short_name": "Delhi · Yamuna",
        "state": "Delhi NCR",
        "river_name": "Yamuna River",
        "center_lat": 28.625,
        "center_lon": 77.262,
        "default_zoom": 11.7,
        "default_pitch": 44,
        "default_bearing": 12,
        "bbox": [77.14, 28.49, 77.38, 28.77],
        "elevation_m": 208.0,
        "warning_level_m": 204.50,
        "danger_level_m": 205.33,
        "base_discharge_m3s": 4200.0,
        "population_est": 2450000,
        "area_km2": 620.0,
        "default_rainfall_24h": 76.0,
        "default_antecedent_72h": 154.0,
        "default_soil_sat": 74.0,
        "default_hist_freq": 0.66,
        "default_impervious": 78.0,
        "default_slope": 0.7,
        "current_risk_level": "High",
        "current_risk_score": 71.2,
        "featured_event_id": "delhi_2023_yamuna",
        "description": (
            "Dense urban floodplain corridor constrained by embankments and barrages between "
            "Wazirabad and Okhla. Sensitive to Hathnikund barrage upstream releases."
        ),
        "river_line": [
            [77.213, 28.770],
            [77.224, 28.732],
            [77.230, 28.712],
            [77.241, 28.680],
            [77.248, 28.662],
            [77.251, 28.640],
            [77.254, 28.622],
            [77.265, 28.601],
            [77.284, 28.576],
            [77.305, 28.550],
            [77.322, 28.528],
            [77.345, 28.490],
        ],
        "river_width_deg": 0.0052,
        "secondary_channels": [
            [[77.251, 28.652], [77.266, 28.636], [77.269, 28.612], [77.265, 28.601]],
            [[77.227, 28.712], [77.204, 28.704], [77.185, 28.698]], # Najafgarh drain link
        ],
        "gauges": [
            {
                "id": "g_dl_1", "name": "Old Railway Bridge (Loha Pul)",
                "lat": 28.663, "lon": 77.248,
                "warning_level_m": 204.50, "danger_level_m": 205.33,
                "current_level_m": 206.40, "discharge_m3s": 8920.0, "trend": "rising",
            },
            {
                "id": "g_dl_2", "name": "Wazirabad Barrage",
                "lat": 28.712, "lon": 77.229,
                "warning_level_m": 205.20, "danger_level_m": 206.00,
                "current_level_m": 206.15, "discharge_m3s": 8500.0, "trend": "steady",
            },
            {
                "id": "g_dl_3", "name": "Okhla Barrage Outflow",
                "lat": 28.545, "lon": 77.310,
                "warning_level_m": 200.50, "danger_level_m": 201.40,
                "current_level_m": 201.18, "discharge_m3s": 7780.0, "trend": "rising",
            },
        ],
        "infrastructure": [
            {"id": "inf_dl_1", "name": "ISBT Kashmere Gate Hub", "asset_type": "shelter", "lat": 28.667, "lon": 77.228, "elevation_m": 207.2, "criticality": "high"},
            {"id": "inf_dl_2", "name": "ITO Barrage & Crossing", "asset_type": "bridge", "lat": 28.628, "lon": 77.253, "elevation_m": 205.5, "criticality": "high"},
            {"id": "inf_dl_3", "name": "Rajghat Power Substation", "asset_type": "substation", "lat": 28.641, "lon": 77.249, "elevation_m": 206.0, "criticality": "high"},
            {"id": "inf_dl_4", "name": "Yamuna Bank Metro Depot", "asset_type": "embankment", "lat": 28.623, "lon": 77.268, "elevation_m": 204.9, "criticality": "high"},
            {"id": "inf_dl_5", "name": "LNJP Trauma & Hospital", "asset_type": "hospital", "lat": 28.638, "lon": 77.239, "elevation_m": 212.5, "criticality": "high"},
            {"id": "inf_dl_6", "name": "Wazirabad Water Treatment Plant", "asset_type": "waterworks", "lat": 28.711, "lon": 77.224, "elevation_m": 206.2, "criticality": "high"},
            {"id": "inf_dl_7", "name": "DND Flyway Toll Corridor", "asset_type": "bridge", "lat": 28.568, "lon": 77.289, "elevation_m": 207.8, "criticality": "medium"},
        ],
    },
    "ganga_patna": {
        "id": "ganga_patna",
        "name": "Ganga–Gandak Basin — Patna",
        "short_name": "Bihar · Ganga",
        "state": "Bihar",
        "river_name": "Ganga River",
        "center_lat": 25.616,
        "center_lon": 85.165,
        "default_zoom": 11.3,
        "default_pitch": 42,
        "default_bearing": -10,
        "bbox": [84.97, 25.49, 85.40, 25.73],
        "elevation_m": 51.0,
        "warning_level_m": 47.60,
        "danger_level_m": 48.60,
        "base_discharge_m3s": 31000.0,
        "population_est": 1920000,
        "area_km2": 940.0,
        "default_rainfall_24h": 102.0,
        "default_antecedent_72h": 218.0,
        "default_soil_sat": 85.0,
        "default_hist_freq": 0.80,
        "default_impervious": 44.0,
        "default_slope": 0.5,
        "current_risk_level": "Critical",
        "current_risk_score": 82.6,
        "featured_event_id": "bihar_2023_ganga",
        "description": (
            "Flat Indo-Gangetic confluence where the Gandak and Son tributaries meet the Ganga. "
            "Extremely low gradient causes prolonged waterlogging across diara islands and embankments."
        ),
        "river_line": [
            [84.970, 25.646],
            [85.025, 25.639],
            [85.075, 25.641],
            [85.115, 25.636],
            [85.158, 25.624],
            [85.206, 25.617],
            [85.252, 25.598],
            [85.302, 25.568],
            [85.352, 25.539],
            [85.400, 25.518],
        ],
        "river_width_deg": 0.0120,
        "secondary_channels": [
            [[85.190, 25.728], [85.196, 25.680], [85.204, 25.636], [85.206, 25.617]], # Gandak confluence
            [[85.030, 25.640], [85.095, 25.652], [85.155, 25.645], [85.204, 25.628]], # Diara split
        ],
        "gauges": [
            {
                "id": "g_bh_1", "name": "Gandhi Ghat Station",
                "lat": 25.622, "lon": 85.171,
                "warning_level_m": 47.60, "danger_level_m": 48.60,
                "current_level_m": 49.04, "discharge_m3s": 43800.0, "trend": "rising",
            },
            {
                "id": "g_bh_2", "name": "Digha Ghat Gauge",
                "lat": 25.635, "lon": 85.107,
                "warning_level_m": 49.45, "danger_level_m": 50.45,
                "current_level_m": 50.62, "discharge_m3s": 41200.0, "trend": "rising",
            },
            {
                "id": "g_bh_3", "name": "Hathidah Downstream Ref",
                "lat": 25.543, "lon": 85.344,
                "warning_level_m": 40.76, "danger_level_m": 41.76,
                "current_level_m": 41.58, "discharge_m3s": 45100.0, "trend": "steady",
            },
        ],
        "infrastructure": [
            {"id": "inf_bh_1", "name": "Mahatma Gandhi Setu", "asset_type": "bridge", "lat": 25.618, "lon": 85.206, "elevation_m": 53.5, "criticality": "high"},
            {"id": "inf_bh_2", "name": "JP Setu (Digha-Sonpur)", "asset_type": "bridge", "lat": 25.640, "lon": 85.113, "elevation_m": 54.0, "criticality": "high"},
            {"id": "inf_bh_3", "name": "PMCH Medical Complex", "asset_type": "hospital", "lat": 25.620, "lon": 85.161, "elevation_m": 51.8, "criticality": "high"},
            {"id": "inf_bh_4", "name": "Kankarbagh Drainage Pump Station", "asset_type": "waterworks", "lat": 25.599, "lon": 85.158, "elevation_m": 49.9, "criticality": "high"},
            {"id": "inf_bh_5", "name": "Hajipur Diara Relief Point", "asset_type": "shelter", "lat": 25.676, "lon": 85.204, "elevation_m": 49.2, "criticality": "high"},
            {"id": "inf_bh_6", "name": "Patna Airport Approach", "asset_type": "airport", "lat": 25.591, "lon": 85.088, "elevation_m": 51.6, "criticality": "high"},
        ],
    },
    "periyar_kerala": {
        "id": "periyar_kerala",
        "name": "Periyar Basin — Aluva & Kochi",
        "short_name": "Kerala · Periyar",
        "state": "Kerala",
        "river_name": "Periyar River",
        "center_lat": 10.105,
        "center_lon": 76.345,
        "default_zoom": 11.4,
        "default_pitch": 45,
        "default_bearing": 24,
        "bbox": [76.21, 9.98, 76.48, 10.22],
        "elevation_m": 11.0,
        "warning_level_m": 4.20,
        "danger_level_m": 5.50,
        "base_discharge_m3s": 1450.0,
        "population_est": 980000,
        "area_km2": 580.0,
        "default_rainfall_24h": 148.0,
        "default_antecedent_72h": 312.0,
        "default_soil_sat": 92.0,
        "default_hist_freq": 0.72,
        "default_impervious": 52.0,
        "default_slope": 2.6,
        "current_risk_level": "High",
        "current_risk_score": 76.5,
        "featured_event_id": "kerala_2018_periyar",
        "description": (
            "Steep Western Ghats outflow draining through Aluva into tidal Vembanad backwaters. "
            "Compounded risk when dam spill releases coincide with extreme monsoon rainfall & high tide."
        ),
        "river_line": [
            [76.475, 10.190],
            [76.438, 10.172],
            [76.404, 10.146],
            [76.372, 10.125],
            [76.351, 10.112],
            [76.332, 10.097],
            [76.308, 10.081],
            [76.283, 10.068],
            [76.266, 10.042],
            [76.254, 10.010],
            [76.245, 9.982],
        ],
        "river_width_deg": 0.0046,
        "secondary_channels": [
            [[76.348, 10.111], [76.322, 10.118], [76.285, 10.105], [76.260, 10.085]], # Mangalapuzha branch
            [[76.283, 10.068], [76.248, 10.062], [76.232, 10.032]],
        ],
        "gauges": [
            {
                "id": "g_kl_1", "name": "Aluva Marthandavarma Station",
                "lat": 10.112, "lon": 76.351,
                "warning_level_m": 4.20, "danger_level_m": 5.50,
                "current_level_m": 5.38, "discharge_m3s": 3920.0, "trend": "rising",
            },
            {
                "id": "g_kl_2", "name": "Kalady Upstream Gauge",
                "lat": 10.171, "lon": 76.438,
                "warning_level_m": 6.40, "danger_level_m": 7.80,
                "current_level_m": 7.15, "discharge_m3s": 3540.0, "trend": "steady",
            },
            {
                "id": "g_kl_3", "name": "Varapuzha Tidal Monitor",
                "lat": 10.068, "lon": 76.283,
                "warning_level_m": 1.65, "danger_level_m": 2.25,
                "current_level_m": 2.12, "discharge_m3s": 4180.0, "trend": "rising",
            },
        ],
        "infrastructure": [
            {"id": "inf_kl_1", "name": "Cochin International Airport", "asset_type": "airport", "lat": 10.152, "lon": 76.402, "elevation_m": 9.2, "criticality": "high"},
            {"id": "inf_kl_2", "name": "Aluva Water Treatment Plant", "asset_type": "waterworks", "lat": 10.104, "lon": 76.357, "elevation_m": 8.4, "criticality": "high"},
            {"id": "inf_kl_3", "name": "Marthandavarma Bridge", "asset_type": "bridge", "lat": 10.112, "lon": 76.350, "elevation_m": 10.5, "criticality": "high"},
            {"id": "inf_kl_4", "name": "District Hospital Aluva", "asset_type": "hospital", "lat": 10.106, "lon": 76.356, "elevation_m": 11.4, "criticality": "high"},
            {"id": "inf_kl_5", "name": "Eloor Industrial Substation", "asset_type": "substation", "lat": 10.075, "lon": 76.302, "elevation_m": 7.2, "criticality": "high"},
            {"id": "inf_kl_6", "name": "Kalamassery Relief Campus", "asset_type": "shelter", "lat": 10.056, "lon": 76.322, "elevation_m": 16.8, "criticality": "medium"},
        ],
    },
    "mithi_mumbai": {
        "id": "mithi_mumbai",
        "name": "Mithi River & Coastal — Mumbai",
        "short_name": "Mumbai · Mithi",
        "state": "Maharashtra",
        "river_name": "Mithi River",
        "center_lat": 19.082,
        "center_lon": 72.874,
        "default_zoom": 12.1,
        "default_pitch": 40,
        "default_bearing": -26,
        "bbox": [72.79, 19.01, 72.95, 19.16],
        "elevation_m": 8.0,
        "warning_level_m": 3.40,
        "danger_level_m": 4.20,
        "base_discharge_m3s": 620.0,
        "population_est": 3100000,
        "area_km2": 290.0,
        "default_rainfall_24h": 135.0,
        "default_antecedent_72h": 220.0,
        "default_soil_sat": 81.0,
        "default_hist_freq": 0.77,
        "default_impervious": 89.0,
        "default_slope": 1.1,
        "current_risk_level": "Moderate",
        "current_risk_score": 63.8,
        "featured_event_id": "mumbai_2024_mithi",
        "description": (
            "Highly impervious urban catchment draining Vihar & Powai lakes across CSMIA Airport "
            "and BKC into Mahim Creek. Flash waterlogging occurs during extreme rain + high spring tide."
        ),
        "river_line": [
            [72.905, 19.148],
            [72.899, 19.124],
            [72.890, 19.104],
            [72.880, 19.086],
            [72.868, 19.070],
            [72.853, 19.056],
            [72.838, 19.044],
            [72.815, 19.036],
            [72.795, 19.032],
        ],
        "river_width_deg": 0.0028,
        "secondary_channels": [
            [[72.886, 19.118], [72.874, 19.100], [72.868, 19.070]], # Vakola nalla
        ],
        "gauges": [
            {
                "id": "g_mh_1", "name": "Kurla CST Bridge Gauge",
                "lat": 19.073, "lon": 72.872,
                "warning_level_m": 3.40, "danger_level_m": 4.20,
                "current_level_m": 3.22, "discharge_m3s": 910.0, "trend": "rising",
            },
            {
                "id": "g_mh_2", "name": "Mahim Causeway Tidal Gate",
                "lat": 19.044, "lon": 72.839,
                "warning_level_m": 4.10, "danger_level_m": 4.65,
                "current_level_m": 3.94, "discharge_m3s": 1120.0, "trend": "steady",
            },
        ],
        "infrastructure": [
            {"id": "inf_mh_1", "name": "CSMIA Mumbai Airport", "asset_type": "airport", "lat": 19.089, "lon": 72.868, "elevation_m": 11.2, "criticality": "high"},
            {"id": "inf_mh_2", "name": "BKC Disaster Staging Hub", "asset_type": "shelter", "lat": 19.065, "lon": 72.869, "elevation_m": 6.4, "criticality": "high"},
            {"id": "inf_mh_3", "name": "Sion Municipal Hospital", "asset_type": "hospital", "lat": 19.036, "lon": 72.859, "elevation_m": 7.1, "criticality": "high"},
            {"id": "inf_mh_4", "name": "Kurla Substation & Rail Corridor", "asset_type": "substation", "lat": 19.068, "lon": 72.879, "elevation_m": 6.2, "criticality": "high"},
            {"id": "inf_mh_5", "name": "Mahim Causeway Crossing", "asset_type": "bridge", "lat": 19.045, "lon": 72.840, "elevation_m": 5.8, "criticality": "high"},
        ],
    },
    "mahanadi_odisha": {
        "id": "mahanadi_odisha",
        "name": "Mahanadi Delta — Cuttack",
        "short_name": "Odisha · Mahanadi",
        "state": "Odisha",
        "river_name": "Mahanadi River",
        "center_lat": 20.468,
        "center_lon": 85.875,
        "default_zoom": 11.1,
        "default_pitch": 42,
        "default_bearing": 8,
        "bbox": [85.68, 20.34, 86.10, 20.58],
        "elevation_m": 26.0,
        "warning_level_m": 22.22,
        "danger_level_m": 23.40,
        "base_discharge_m3s": 14800.0,
        "population_est": 1340000,
        "area_km2": 1060.0,
        "default_rainfall_24h": 68.0,
        "default_antecedent_72h": 142.0,
        "default_soil_sat": 72.0,
        "default_hist_freq": 0.70,
        "default_impervious": 34.0,
        "default_slope": 0.6,
        "current_risk_level": "Moderate",
        "current_risk_score": 56.2,
        "featured_event_id": "odisha_2022_mahanadi",
        "description": (
            "Delta headwaters at Naraj & Jobra barrages where the Mahanadi bifurcates around "
            "Cuttack island into the Kathajodi distributary."
        ),
        "river_line": [
            [85.680, 20.478],
            [85.728, 20.475],
            [85.762, 20.472],
            [85.815, 20.483],
            [85.876, 20.486],
            [85.932, 20.468],
            [85.995, 20.448],
            [86.060, 20.425],
            [86.100, 20.412],
        ],
        "river_width_deg": 0.0098,
        "secondary_channels": [
            [[85.762, 20.472], [85.805, 20.448], [85.875, 20.445], [85.948, 20.434], [86.035, 20.402]], # Kathajodi
        ],
        "gauges": [
            {
                "id": "g_od_1", "name": "Naraj Barrage Gauge",
                "lat": 20.472, "lon": 85.762,
                "warning_level_m": 25.41, "danger_level_m": 26.41,
                "current_level_m": 25.68, "discharge_m3s": 21400.0, "trend": "steady",
            },
            {
                "id": "g_od_2", "name": "Jobra Barrage Station",
                "lat": 20.486, "lon": 85.882,
                "warning_level_m": 22.22, "danger_level_m": 23.40,
                "current_level_m": 22.10, "discharge_m3s": 19600.0, "trend": "falling",
            },
        ],
        "infrastructure": [
            {"id": "inf_od_1", "name": "Naraj Barrage Regulator", "asset_type": "embankment", "lat": 20.472, "lon": 85.762, "elevation_m": 27.5, "criticality": "high"},
            {"id": "inf_od_2", "name": "Jobra Anicut Crossing", "asset_type": "bridge", "lat": 20.485, "lon": 85.883, "elevation_m": 24.8, "criticality": "high"},
            {"id": "inf_od_3", "name": "SCB Medical College Hospital", "asset_type": "hospital", "lat": 20.472, "lon": 85.890, "elevation_m": 24.2, "criticality": "high"},
            {"id": "inf_od_4", "name": "Trisulia Bridge (Kathajodi)", "asset_type": "bridge", "lat": 20.449, "lon": 85.822, "elevation_m": 26.1, "criticality": "medium"},
            {"id": "inf_od_5", "name": "Cuttack Ring Road Shelter", "asset_type": "shelter", "lat": 20.456, "lon": 85.869, "elevation_m": 23.5, "criticality": "high"},
        ],
    },
}

DEFAULT_BASIN_ID = "brahmaputra_assam"


def list_basins() -> list[dict[str, Any]]:
    return list(BASINS.values())


def get_basin(basin_id: str | None) -> dict[str, Any]:
    if basin_id and basin_id in BASINS:
        return BASINS[basin_id]
    return BASINS[DEFAULT_BASIN_ID]


def find_nearest_basin(lat: float, lon: float) -> dict[str, Any]:
    best_id = DEFAULT_BASIN_ID
    best_dist = float("inf")
    for bid, b in BASINS.items():
        d = (b["center_lat"] - lat) ** 2 + (b["center_lon"] - lon) ** 2
        if d < best_dist:
            best_dist = d
            best_id = bid
    return BASINS[best_id]
