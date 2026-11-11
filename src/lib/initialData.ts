import { DisaggregationResult } from "@/types/alin";

export const INITIAL_DISAGGREGATION_DATA: DisaggregationResult = {
  "metadata": {
    "deviceId": "35e824b5-8bd4-4bc1-b023-a133f7388259",
    "granularity": "hourly",
    "timeframeLabel": "2026-11-09 (24 Jam)",
    "totalPoints": 24,
    "totalEnergyKwh": 0.6186,
    "totalEnergyMeasuredKwh": 0.62,
    "estimatedCostIdr": 894,
    "reconstructionAccuracyPct": 99.77,
    "rmse": 0.1353,
    "generatedAt": "2026-11-09T10:52:05.512Z"
  },
  "applianceBreakdown": [
    {
      "id": "kipas_angin",
      "name": "Kipas Angin",
      "category": "Motor Induktif AC",
      "usagePattern": "Sangat Sering (Siang & Malam)",
      "color": "#06b6d4",
      "icon": "🌪️",
      "signatureP": 47.6,
      "signatureS": 46.6,
      "signatureQ": 0,
      "totalKwh": 0.3768,
      "percentage": 60.91,
      "peakWatt": 41.99,
      "activeCount": 10
    },
    {
      "id": "charger_laptop",
      "name": "Charger Laptop",
      "category": "Switched-Mode Power Supply (SMPS)",
      "usagePattern": "Jam Produktif / Belajar",
      "color": "#6366f1",
      "icon": "💻",
      "signatureP": 59.2,
      "signatureS": 59.1,
      "signatureQ": 0,
      "totalKwh": 0.0856,
      "percentage": 13.84,
      "peakWatt": 43.26,
      "activeCount": 2
    },
    {
      "id": "charger_hp",
      "name": "Charger HP",
      "category": "USB-PD Fast Charge",
      "usagePattern": "Intermiten / Pulsa Pengisian",
      "color": "#f59e0b",
      "icon": "📱",
      "signatureP": 25,
      "signatureS": 25.3,
      "signatureQ": 0,
      "totalKwh": 0.088,
      "percentage": 14.23,
      "peakWatt": 15.46,
      "activeCount": 10
    },
    {
      "id": "pompa_galon_standby",
      "name": "Charger Pompa Galon & Standby",
      "category": "Beban Parasitik / Standby Base",
      "usagePattern": "24 Jam Kontinu (Always-on)",
      "color": "#10b981",
      "icon": "🚰",
      "signatureP": 6.5,
      "signatureS": 7.5,
      "signatureQ": 0,
      "totalKwh": 0.0682,
      "percentage": 11.03,
      "peakWatt": 4.7,
      "activeCount": 18
    },
    {
      "id": "setrika",
      "name": "Setrika Listrik",
      "category": "Elemen Pemanas Resistif Murni",
      "usagePattern": "Sangat Jarang (Idle)",
      "color": "#ef4444",
      "icon": "👔",
      "signatureP": 350,
      "signatureS": 350,
      "signatureQ": 350,
      "totalKwh": 0,
      "percentage": 0,
      "peakWatt": 0,
      "activeCount": 0
    }
  ],
  "points": [
    {
      "label": "00:00",
      "timestamp": null,
      "actualPower": 49.6,
      "actualVoltage": 218.2,
      "actualCurrent": 0.23,
      "apparentPower": 49.6,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0496,
      "powers": {
        "kipas_angin": 37.36,
        "charger_laptop": 0,
        "charger_hp": 8.1,
        "pompa_galon_standby": 4.14,
        "setrika": 0
      }
    },
    {
      "label": "01:00",
      "timestamp": null,
      "actualPower": 46.1,
      "actualVoltage": 219.6,
      "actualCurrent": 0.21,
      "apparentPower": 46.1,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0461,
      "powers": {
        "kipas_angin": 37.56,
        "charger_laptop": 0,
        "charger_hp": 4.39,
        "pompa_galon_standby": 4.15,
        "setrika": 0
      }
    },
    {
      "label": "02:00",
      "timestamp": null,
      "actualPower": 44.6,
      "actualVoltage": 218.8,
      "actualCurrent": 0.2,
      "apparentPower": 44.6,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0446,
      "powers": {
        "kipas_angin": 37.65,
        "charger_laptop": 0,
        "charger_hp": 2.79,
        "pompa_galon_standby": 4.15,
        "setrika": 0
      }
    },
    {
      "label": "03:00",
      "timestamp": null,
      "actualPower": 44.9,
      "actualVoltage": 220.5,
      "actualCurrent": 0.2,
      "apparentPower": 44.9,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0449,
      "powers": {
        "kipas_angin": 37.64,
        "charger_laptop": 0,
        "charger_hp": 3.11,
        "pompa_galon_standby": 4.15,
        "setrika": 0
      }
    },
    {
      "label": "04:00",
      "timestamp": null,
      "actualPower": 44.6,
      "actualVoltage": 219.7,
      "actualCurrent": 0.2,
      "apparentPower": 44.6,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0446,
      "powers": {
        "kipas_angin": 37.65,
        "charger_laptop": 0,
        "charger_hp": 2.79,
        "pompa_galon_standby": 4.15,
        "setrika": 0
      }
    },
    {
      "label": "05:00",
      "timestamp": null,
      "actualPower": 54.3,
      "actualVoltage": 215.5,
      "actualCurrent": 0.25,
      "apparentPower": 54.3,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0543,
      "powers": {
        "kipas_angin": 37.14,
        "charger_laptop": 0,
        "charger_hp": 13.03,
        "pompa_galon_standby": 4.14,
        "setrika": 0
      }
    },
    {
      "label": "06:00",
      "timestamp": null,
      "actualPower": 53.9,
      "actualVoltage": 215.7,
      "actualCurrent": 0.25,
      "apparentPower": 53.9,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0539,
      "powers": {
        "kipas_angin": 37.15,
        "charger_laptop": 0,
        "charger_hp": 12.61,
        "pompa_galon_standby": 4.14,
        "setrika": 0
      }
    },
    {
      "label": "07:00",
      "timestamp": null,
      "actualPower": 98.2,
      "actualVoltage": 217.6,
      "actualCurrent": 0.45,
      "apparentPower": 98.2,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0982,
      "powers": {
        "kipas_angin": 35.5,
        "charger_laptop": 43.26,
        "charger_hp": 15.46,
        "pompa_galon_standby": 3.98,
        "setrika": 0
      }
    },
    {
      "label": "08:00",
      "timestamp": null,
      "actualPower": 103,
      "actualVoltage": 219.2,
      "actualCurrent": 0.47,
      "apparentPower": 103,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.103,
      "powers": {
        "kipas_angin": 41.99,
        "charger_laptop": 42.3,
        "charger_hp": 14.01,
        "pompa_galon_standby": 4.7,
        "setrika": 0
      }
    },
    {
      "label": "09:00",
      "timestamp": null,
      "actualPower": 53,
      "actualVoltage": 217,
      "actualCurrent": 0.24,
      "apparentPower": 53,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.053,
      "powers": {
        "kipas_angin": 37.19,
        "charger_laptop": 0,
        "charger_hp": 11.67,
        "pompa_galon_standby": 4.14,
        "setrika": 0
      }
    },
    {
      "label": "10:00",
      "timestamp": null,
      "actualPower": 3.3,
      "actualVoltage": 220.4,
      "actualCurrent": 0.01,
      "apparentPower": 3.3,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0033,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 3.3,
        "setrika": 0
      }
    },
    {
      "label": "11:00",
      "timestamp": null,
      "actualPower": 3.3,
      "actualVoltage": 220.7,
      "actualCurrent": 0.01,
      "apparentPower": 3.3,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0033,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 3.3,
        "setrika": 0
      }
    },
    {
      "label": "12:00",
      "timestamp": null,
      "actualPower": 3.4,
      "actualVoltage": 224,
      "actualCurrent": 0.02,
      "apparentPower": 3.4,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0034,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 3.4,
        "setrika": 0
      }
    },
    {
      "label": "13:00",
      "timestamp": null,
      "actualPower": 3.4,
      "actualVoltage": 222,
      "actualCurrent": 0.02,
      "apparentPower": 3.4,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0034,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 3.4,
        "setrika": 0
      }
    },
    {
      "label": "14:00",
      "timestamp": null,
      "actualPower": 3.3,
      "actualVoltage": 225.3,
      "actualCurrent": 0.01,
      "apparentPower": 3.3,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0033,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 3.3,
        "setrika": 0
      }
    },
    {
      "label": "15:00",
      "timestamp": null,
      "actualPower": 3.3,
      "actualVoltage": 217.1,
      "actualCurrent": 0.02,
      "apparentPower": 3.3,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0033,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 3.3,
        "setrika": 0
      }
    },
    {
      "label": "16:00",
      "timestamp": null,
      "actualPower": 3.3,
      "actualVoltage": 217,
      "actualCurrent": 0.02,
      "apparentPower": 3.3,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0033,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 3.3,
        "setrika": 0
      }
    },
    {
      "label": "17:00",
      "timestamp": null,
      "actualPower": 3.1,
      "actualVoltage": 210.2,
      "actualCurrent": 0.01,
      "apparentPower": 3.1,
      "reactivePower": 0,
      "pf": 1,
      "usageKwh": 0.0031,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 3.1,
        "setrika": 0
      }
    },
    {
      "label": "18:00",
      "timestamp": null,
      "actualPower": 0.001,
      "actualVoltage": 220,
      "actualCurrent": 0,
      "apparentPower": 0.22,
      "reactivePower": 0.22,
      "pf": 0.1,
      "usageKwh": 0,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 0,
        "setrika": 0
      }
    },
    {
      "label": "19:00",
      "timestamp": null,
      "actualPower": 0.001,
      "actualVoltage": 220,
      "actualCurrent": 0,
      "apparentPower": 0.22,
      "reactivePower": 0.22,
      "pf": 0.1,
      "usageKwh": 0,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 0,
        "setrika": 0
      }
    },
    {
      "label": "20:00",
      "timestamp": null,
      "actualPower": 0.001,
      "actualVoltage": 220,
      "actualCurrent": 0,
      "apparentPower": 0.22,
      "reactivePower": 0.22,
      "pf": 0.1,
      "usageKwh": 0,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 0,
        "setrika": 0
      }
    },
    {
      "label": "21:00",
      "timestamp": null,
      "actualPower": 0.001,
      "actualVoltage": 220,
      "actualCurrent": 0,
      "apparentPower": 0.22,
      "reactivePower": 0.22,
      "pf": 0.1,
      "usageKwh": 0,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 0,
        "setrika": 0
      }
    },
    {
      "label": "22:00",
      "timestamp": null,
      "actualPower": 0.001,
      "actualVoltage": 220,
      "actualCurrent": 0,
      "apparentPower": 0.22,
      "reactivePower": 0.22,
      "pf": 0.1,
      "usageKwh": 0,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 0,
        "setrika": 0
      }
    },
    {
      "label": "23:00",
      "timestamp": null,
      "actualPower": 0.001,
      "actualVoltage": 220,
      "actualCurrent": 0,
      "apparentPower": 0.22,
      "reactivePower": 0.22,
      "pf": 0.1,
      "usageKwh": 0,
      "powers": {
        "kipas_angin": 0,
        "charger_laptop": 0,
        "charger_hp": 0,
        "pompa_galon_standby": 0,
        "setrika": 0
      }
    }
  ]
};
