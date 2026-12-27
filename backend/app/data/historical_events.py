"""Curated historical flood events and time-stepped replay trajectories."""

from __future__ import annotations

from typing import Any

EVENTS: list[dict[str, Any]] = [
    {
        "id": "assam_2022_brahmaputra",
        "basin_id": "brahmaputra_assam",
        "basin_name": "Brahmaputra Valley — Guwahati",
        "river_name": "Brahmaputra River",
        "title": "2022 Assam Monsoon Flood Wave",
        "event_date": "2022-06-15",
        "peak_date": "2022-06-21",
        "severity": "Critical",
        "peak_rainfall_mm_24h": 192.0,
        "peak_discharge_m3s": 54200.0,
        "affected_area_km2": 146.4,
        "reference_area_km2": 152.1,
        "affected_population": 284500,
        "iou_score": 0.862,
        "f1_score": 0.926,
        "precision": 0.941,
        "recall": 0.912,
        "false_alarm_rate": 0.041,
        "source_label": "Historical record summary · Synthetic Sen1Floods11-format SAR replay",
        "summary": (
            "Intense pre-monsoon and monsoon cloudbursts over the eastern Himalayas drove severe "
            "braided-channel expansion across North Guwahati, Pandu, and low-lying beel wetlands."
        ),
        "frames": [
            {"step": 0, "label": "Pre-Flood Baseline (Jun 14)", "timestamp_utc": "2022-06-14T06:00:00Z", "rainfall_mm_hr": 2.4, "discharge_m3s": 21800, "severity_factor": 0.18, "predicted_area_km2": 48.2, "reference_area_km2": 46.8, "iou": 0.892, "f1_score": 0.943, "exposed_population": 8400},
            {"step": 1, "label": "Warning Onset (Jun 16)", "timestamp_utc": "2022-06-16T06:00:00Z", "rainfall_mm_hr": 11.8, "discharge_m3s": 31400, "severity_factor": 0.42, "predicted_area_km2": 76.5, "reference_area_km2": 79.1, "iou": 0.874, "f1_score": 0.933, "exposed_population": 64200},
            {"step": 2, "label": "Embankment Breach Risk (Jun 18)", "timestamp_utc": "2022-06-18T12:00:00Z", "rainfall_mm_hr": 18.6, "discharge_m3s": 42800, "severity_factor": 0.68, "predicted_area_km2": 112.8, "reference_area_km2": 117.4, "iou": 0.868, "f1_score": 0.929, "exposed_population": 158400},
            {"step": 3, "label": "Peak Inundation (Jun 21)", "timestamp_utc": "2022-06-21T00:00:00Z", "rainfall_mm_hr": 24.2, "discharge_m3s": 54200, "severity_factor": 1.00, "predicted_area_km2": 146.4, "reference_area_km2": 152.1, "iou": 0.862, "f1_score": 0.926, "exposed_population": 284500},
            {"step": 4, "label": "Slow Recession (Jun 24)", "timestamp_utc": "2022-06-24T06:00:00Z", "rainfall_mm_hr": 6.1, "discharge_m3s": 38900, "severity_factor": 0.62, "predicted_area_km2": 103.6, "reference_area_km2": 109.2, "iou": 0.854, "f1_score": 0.921, "exposed_population": 122800},
        ],
    },
    {
        "id": "delhi_2023_yamuna",
        "basin_id": "yamuna_delhi",
        "basin_name": "Yamuna Floodplain — Delhi NCR",
        "river_name": "Yamuna River",
        "title": "July 2023 Yamuna Record Flood",
        "event_date": "2023-07-09",
        "peak_date": "2023-07-13",
        "severity": "Critical",
        "peak_rainfall_mm_24h": 153.0,
        "peak_discharge_m3s": 10180.0,
        "affected_area_km2": 64.2,
        "reference_area_km2": 68.5,
        "affected_population": 212000,
        "iou_score": 0.848,
        "f1_score": 0.918,
        "precision": 0.929,
        "recall": 0.907,
        "false_alarm_rate": 0.048,
        "source_label": "Historical record summary · Synthetic Sen1Floods11-format SAR replay",
        "summary": (
            "Record Yamuna river levels (208.66 m at Old Railway Bridge) driven by extreme Himachal "
            "rainfall and upstream barrage releases submerged low-lying floodplains from Wazirabad to Okhla."
        ),
        "frames": [
            {"step": 0, "label": "Normal Channel (Jul 08)", "timestamp_utc": "2023-07-08T06:00:00Z", "rainfall_mm_hr": 1.2, "discharge_m3s": 1450, "severity_factor": 0.16, "predicted_area_km2": 16.4, "reference_area_km2": 15.8, "iou": 0.881, "f1_score": 0.937, "exposed_population": 4100},
            {"step": 1, "label": "Barrage Release Surge (Jul 10)", "timestamp_utc": "2023-07-10T12:00:00Z", "rainfall_mm_hr": 14.5, "discharge_m3s": 5420, "severity_factor": 0.48, "predicted_area_km2": 34.8, "reference_area_km2": 36.2, "iou": 0.861, "f1_score": 0.925, "exposed_population": 58000},
            {"step": 2, "label": "Danger Mark Crossed (Jul 11)", "timestamp_utc": "2023-07-11T18:00:00Z", "rainfall_mm_hr": 9.8, "discharge_m3s": 8640, "severity_factor": 0.78, "predicted_area_km2": 51.6, "reference_area_km2": 54.4, "iou": 0.852, "f1_score": 0.920, "exposed_population": 142000},
            {"step": 3, "label": "Record Peak 208.66 m (Jul 13)", "timestamp_utc": "2023-07-13T06:00:00Z", "rainfall_mm_hr": 5.4, "discharge_m3s": 10180, "severity_factor": 1.00, "predicted_area_km2": 64.2, "reference_area_km2": 68.5, "iou": 0.848, "f1_score": 0.918, "exposed_population": 212000},
            {"step": 4, "label": "Receding Stage (Jul 16)", "timestamp_utc": "2023-07-16T06:00:00Z", "rainfall_mm_hr": 2.1, "discharge_m3s": 6300, "severity_factor": 0.56, "predicted_area_km2": 39.1, "reference_area_km2": 41.7, "iou": 0.843, "f1_score": 0.915, "exposed_population": 81500},
        ],
    },
    {
        "id": "bihar_2023_ganga",
        "basin_id": "ganga_patna",
        "basin_name": "Ganga–Gandak Basin — Patna",
        "river_name": "Ganga River",
        "title": "Bihar Ganga–Gandak Confluence Surge",
        "event_date": "2023-08-18",
        "peak_date": "2023-08-25",
        "severity": "Critical",
        "peak_rainfall_mm_24h": 168.0,
        "peak_discharge_m3s": 52600.0,
        "affected_area_km2": 182.5,
        "reference_area_km2": 191.0,
        "affected_population": 346000,
        "iou_score": 0.856,
        "f1_score": 0.922,
        "precision": 0.935,
        "recall": 0.910,
        "false_alarm_rate": 0.044,
        "source_label": "Historical record summary · Synthetic Sen1Floods11-format SAR replay",
        "summary": (
            "Combined discharges from the Gandak and Son tributaries caused prolonged inundation "
            "across diara sandbars north of Patna and low-lying embankment pockets."
        ),
        "frames": [
            {"step": 0, "label": "Baseline Flow (Aug 17)", "timestamp_utc": "2023-08-17T06:00:00Z", "rainfall_mm_hr": 3.0, "discharge_m3s": 26400, "severity_factor": 0.22, "predicted_area_km2": 64.0, "reference_area_km2": 62.5, "iou": 0.884, "f1_score": 0.938, "exposed_population": 12000},
            {"step": 1, "label": "Gandak Pulse (Aug 20)", "timestamp_utc": "2023-08-20T06:00:00Z", "rainfall_mm_hr": 13.4, "discharge_m3s": 37900, "severity_factor": 0.52, "predicted_area_km2": 108.4, "reference_area_km2": 112.1, "iou": 0.867, "f1_score": 0.929, "exposed_population": 118000},
            {"step": 2, "label": "Backwater Lock (Aug 22)", "timestamp_utc": "2023-08-22T18:00:00Z", "rainfall_mm_hr": 16.9, "discharge_m3s": 46200, "severity_factor": 0.79, "predicted_area_km2": 149.2, "reference_area_km2": 156.4, "iou": 0.860, "f1_score": 0.925, "exposed_population": 238000},
            {"step": 3, "label": "Peak Spill (Aug 25)", "timestamp_utc": "2023-08-25T06:00:00Z", "rainfall_mm_hr": 19.8, "discharge_m3s": 52600, "severity_factor": 1.00, "predicted_area_km2": 182.5, "reference_area_km2": 191.0, "iou": 0.856, "f1_score": 0.922, "exposed_population": 346000},
            {"step": 4, "label": "Post-Peak Drainage (Aug 29)", "timestamp_utc": "2023-08-29T06:00:00Z", "rainfall_mm_hr": 4.2, "discharge_m3s": 40100, "severity_factor": 0.66, "predicted_area_km2": 131.0, "reference_area_km2": 138.8, "iou": 0.849, "f1_score": 0.918, "exposed_population": 164000},
        ],
    },
    {
        "id": "kerala_2018_periyar",
        "basin_id": "periyar_kerala",
        "basin_name": "Periyar Basin — Aluva & Kochi",
        "river_name": "Periyar River",
        "title": "August 2018 Kerala Floods",
        "event_date": "2018-08-14",
        "peak_date": "2018-08-17",
        "severity": "Critical",
        "peak_rainfall_mm_24h": 256.0,
        "peak_discharge_m3s": 5180.0,
        "affected_area_km2": 72.8,
        "reference_area_km2": 77.4,
        "affected_population": 195000,
        "iou_score": 0.838,
        "f1_score": 0.912,
        "precision": 0.921,
        "recall": 0.903,
        "false_alarm_rate": 0.052,
        "source_label": "Historical record summary · Synthetic Sen1Floods11-format SAR replay",
        "summary": (
            "Extreme Western Ghats precipitation combined with synchronized reservoir releases "
            "inundated Aluva, Kalady, Eloor, and Cochin International Airport runways."
        ),
        "frames": [
            {"step": 0, "label": "Monsoon Saturation (Aug 12)", "timestamp_utc": "2018-08-12T06:00:00Z", "rainfall_mm_hr": 6.5, "discharge_m3s": 1480, "severity_factor": 0.20, "predicted_area_km2": 18.2, "reference_area_km2": 17.5, "iou": 0.870, "f1_score": 0.930, "exposed_population": 9200},
            {"step": 1, "label": "Dam Sluice Opening (Aug 15)", "timestamp_utc": "2018-08-15T00:00:00Z", "rainfall_mm_hr": 22.0, "discharge_m3s": 3420, "severity_factor": 0.58, "predicted_area_km2": 45.6, "reference_area_km2": 48.2, "iou": 0.848, "f1_score": 0.918, "exposed_population": 98000},
            {"step": 2, "label": "Airport Closure (Aug 16)", "timestamp_utc": "2018-08-16T12:00:00Z", "rainfall_mm_hr": 28.4, "discharge_m3s": 4760, "severity_factor": 0.86, "predicted_area_km2": 64.9, "reference_area_km2": 68.8, "iou": 0.841, "f1_score": 0.914, "exposed_population": 162000},
            {"step": 3, "label": "Peak Backwater Lock (Aug 17)", "timestamp_utc": "2018-08-17T06:00:00Z", "rainfall_mm_hr": 25.1, "discharge_m3s": 5180, "severity_factor": 1.00, "predicted_area_km2": 72.8, "reference_area_km2": 77.4, "iou": 0.838, "f1_score": 0.912, "exposed_population": 195000},
            {"step": 4, "label": "Recession (Aug 20)", "timestamp_utc": "2018-08-20T06:00:00Z", "rainfall_mm_hr": 7.4, "discharge_m3s": 2650, "severity_factor": 0.44, "predicted_area_km2": 36.2, "reference_area_km2": 38.9, "iou": 0.835, "f1_score": 0.910, "exposed_population": 61400},
        ],
    },
    {
        "id": "mumbai_2024_mithi",
        "basin_id": "mithi_mumbai",
        "basin_name": "Mithi River & Coastal — Mumbai",
        "river_name": "Mithi River",
        "title": "Extreme Urban Cloudburst & High Tide",
        "event_date": "2024-07-08",
        "peak_date": "2024-07-08",
        "severity": "High",
        "peak_rainfall_mm_24h": 268.0,
        "peak_discharge_m3s": 1480.0,
        "affected_area_km2": 29.4,
        "reference_area_km2": 32.1,
        "affected_population": 268000,
        "iou_score": 0.816,
        "f1_score": 0.899,
        "precision": 0.908,
        "recall": 0.890,
        "false_alarm_rate": 0.061,
        "source_label": "Historical record summary · Synthetic Sen1Floods11-format SAR replay",
        "summary": (
            "Over 260 mm of intense overnight rain coincided with a 4.4 m Arabian Sea high tide, "
            "triggering rapid waterlogging along Kurla, BKC, Sion, and Mahim Creek."
        ),
        "frames": [
            {"step": 0, "label": "Early Squall (00:00 IST)", "timestamp_utc": "2024-07-07T18:30:00Z", "rainfall_mm_hr": 14.2, "discharge_m3s": 540, "severity_factor": 0.28, "predicted_area_km2": 9.8, "reference_area_km2": 10.2, "iou": 0.834, "f1_score": 0.909, "exposed_population": 38000},
            {"step": 1, "label": "Peak Cloudburst (05:30 IST)", "timestamp_utc": "2024-07-08T00:00:00Z", "rainfall_mm_hr": 44.8, "discharge_m3s": 1220, "severity_factor": 0.78, "predicted_area_km2": 24.6, "reference_area_km2": 26.8, "iou": 0.822, "f1_score": 0.902, "exposed_population": 198000},
            {"step": 2, "label": "High-Tide Peak (11:30 IST)", "timestamp_utc": "2024-07-08T06:00:00Z", "rainfall_mm_hr": 31.4, "discharge_m3s": 1480, "severity_factor": 1.00, "predicted_area_km2": 29.4, "reference_area_km2": 32.1, "iou": 0.816, "f1_score": 0.899, "exposed_population": 268000},
            {"step": 3, "label": "Ebb Tide Drainage (17:00 IST)", "timestamp_utc": "2024-07-08T11:30:00Z", "rainfall_mm_hr": 8.6, "discharge_m3s": 780, "severity_factor": 0.45, "predicted_area_km2": 14.9, "reference_area_km2": 16.4, "iou": 0.819, "f1_score": 0.900, "exposed_population": 84000},
        ],
    },
    {
        "id": "odisha_2022_mahanadi",
        "basin_id": "mahanadi_odisha",
        "basin_name": "Mahanadi Delta — Cuttack",
        "river_name": "Mahanadi River",
        "title": "2022 Mahanadi Delta Release Event",
        "event_date": "2022-08-14",
        "peak_date": "2022-08-17",
        "severity": "High",
        "peak_rainfall_mm_24h": 142.0,
        "peak_discharge_m3s": 33900.0,
        "affected_area_km2": 118.6,
        "reference_area_km2": 124.2,
        "affected_population": 176000,
        "iou_score": 0.854,
        "f1_score": 0.921,
        "precision": 0.934,
        "recall": 0.909,
        "false_alarm_rate": 0.046,
        "source_label": "Historical record summary · Synthetic Sen1Floods11-format SAR replay",
        "summary": (
            "Sustained Hirakud sluice releases routed through Naraj and Jobra barrages expanded "
            "both the Mahanadi mainstem and Kathajodi distributary across low deltaic farmland."
        ),
        "frames": [
            {"step": 0, "label": "Pre-Release (Aug 13)", "timestamp_utc": "2022-08-13T06:00:00Z", "rainfall_mm_hr": 3.2, "discharge_m3s": 14800, "severity_factor": 0.24, "predicted_area_km2": 42.1, "reference_area_km2": 41.0, "iou": 0.880, "f1_score": 0.936, "exposed_population": 7200},
            {"step": 1, "label": "Naraj Surge (Aug 15)", "timestamp_utc": "2022-08-15T06:00:00Z", "rainfall_mm_hr": 12.6, "discharge_m3s": 25400, "severity_factor": 0.62, "predicted_area_km2": 79.8, "reference_area_km2": 83.2, "iou": 0.862, "f1_score": 0.926, "exposed_population": 89000},
            {"step": 2, "label": "Peak Delta Crest (Aug 17)", "timestamp_utc": "2022-08-17T06:00:00Z", "rainfall_mm_hr": 15.8, "discharge_m3s": 33900, "severity_factor": 1.00, "predicted_area_km2": 118.6, "reference_area_km2": 124.2, "iou": 0.854, "f1_score": 0.921, "exposed_population": 176000},
            {"step": 3, "label": "Subsidence (Aug 20)", "timestamp_utc": "2022-08-20T06:00:00Z", "rainfall_mm_hr": 4.0, "discharge_m3s": 21200, "severity_factor": 0.50, "predicted_area_km2": 66.4, "reference_area_km2": 69.8, "iou": 0.851, "f1_score": 0.919, "exposed_population": 52400},
        ],
    },
]


def list_events(basin_id: str | None = None) -> list[dict[str, Any]]:
    if basin_id:
        return [e for e in EVENTS if e["basin_id"] == basin_id]
    return list(EVENTS)


def get_event(event_id: str | None) -> dict[str, Any] | None:
    if not event_id:
        return None
    for e in EVENTS:
        if e["id"] == event_id:
            return e
    return None
