# 🛡️ GARUDA WiFi Security Toolkit

**Gadget Analisis & Riset Untuk Defense & Audit**

Portable WiFi security assessment tool berbasis ESP8266 dengan web interface. Untuk keperluan edukasi dan audit keamanan jaringan wireless.

![Version](https://img.shields.io/badge/version-1.3.0-00d4aa)
![Platform](https://img.shields.io/badge/platform-ESP8266-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Fitur

- 📡 **WiFi Scanner** - Scan semua jaringan 2.4GHz terdekat
- 🔍 **Security Analysis** - Scoring keamanan berbasis standar industri
- 🏭 **Vendor Lookup** - Identifikasi merek router dari MAC address
- 📊 **Multi-format Export** - PDF, TXT, CSV, JSON reports
- 📱 **Mobile Friendly** - Responsive web interface
- 🖥️ **OLED Display** - Status real-time di layar 0.96"
- 📋 **Compliance Check** - NIST, PCI DSS, ISO 27001, Permenkominfo

## 🔧 Hardware

| Komponen | Spesifikasi |
|----------|-------------|
| MCU | NodeMCU ESP8266 |
| Display | OLED SSD1306 0.96" I2C |
| Power | USB 5V / Battery 3.7V |

**Wiring:**
```
OLED SDA → D2 (GPIO4)
OLED SCL → D1 (GPIO5)
OLED VCC → 3.3V
OLED GND → GND
```

## 🚀 Quick Start

1. **Install Arduino IDE** + ESP8266 Board Package
2. **Install Libraries:**
   - Adafruit GFX Library
   - Adafruit SSD1306
   - ArduinoJson
3. **Clone & Open:**
   ```bash
   git clone https://github.com/user/garuda-toolkit.git
   ```
4. **Upload SPIFFS:** `Tools → ESP8266 Sketch Data Upload`
5. **Upload Firmware:** `Ctrl+U`
6. **Connect:**
   - SSID: `GARUDA-Tool`
   - Password: `garuda2025`
   - URL: `http://192.168.4.1`

## 📱 Web Interface

| Section | Fungsi |
|---------|--------|
| Dashboard | Overview & quick actions |
| Scanner | Scan & view networks |
| Security Audit | Detail analisis per network |
| History | Lihat scan sebelumnya |
| Reports | Export TXT/CSV/JSON |

## ⚠️ Disclaimer

Tool ini dibuat untuk **edukasi** dan **audit yang sah**. Gunakan hanya pada jaringan yang Anda miliki atau punya izin untuk diaudit. Penggunaan tanpa izin adalah ilegal.

## 📄 License

MIT License - Gethuk Security © 2025

