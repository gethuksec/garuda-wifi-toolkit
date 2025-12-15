#ifndef CONFIG_H
#define CONFIG_H

/**
 * ═══════════════════════════════════════════════════════════════
 *          GARUDA WiFi Security Toolkit - Configuration
 * ═══════════════════════════════════════════════════════════════
 * 
 * Edit these values to customize your device.
 * Changes require re-uploading the firmware.
 */

// ═══════════════════════════════════════════════════════════════
// DEVICE INFORMATION
// ═══════════════════════════════════════════════════════════════
#define DEVICE_NAME "GARUDA"
#define DEVICE_VERSION "1.2.0"
#define DEVICE_ID "GRDA-001"
#define DEVICE_AUTHOR "Gethuk Security"

// ═══════════════════════════════════════════════════════════════
// WIFI ACCESS POINT SETTINGS
// ═══════════════════════════════════════════════════════════════
#define AP_SSID "GARUDA-Tool"
#define AP_PASSWORD "garuda2025"    // Minimum 8 characters
#define AP_CHANNEL 1                // Use 1, 6, or 11 for best results
#define AP_HIDDEN false             // Set true to hide SSID
#define AP_MAX_CLIENTS 4            // Max simultaneous connections

// ═══════════════════════════════════════════════════════════════
// WEB SERVER SETTINGS
// ═══════════════════════════════════════════════════════════════
#define WEB_SERVER_PORT 80
#define WEB_AUTH_USER "admin"
#define WEB_AUTH_PASS "garuda123"
#define WEB_AUTH_ENABLED false      // Set true to require login

// ═══════════════════════════════════════════════════════════════
// OLED DISPLAY SETTINGS (SSD1306 0.96")
// ═══════════════════════════════════════════════════════════════
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1               // -1 if sharing Arduino reset pin
#define OLED_ADDRESS 0x3C           // Common: 0x3C or 0x3D

// I2C Pins for NodeMCU ESP8266
#define I2C_SDA 4                   // D2 = GPIO4
#define I2C_SCL 5                   // D1 = GPIO5

// ═══════════════════════════════════════════════════════════════
// SCANNER SETTINGS
// ═══════════════════════════════════════════════════════════════
#define SCAN_TIMEOUT 30000          // 30 seconds max scan time
#define MAX_NETWORKS 50             // Maximum networks to store
#define SCAN_HIDDEN true            // Scan for hidden networks

// ═══════════════════════════════════════════════════════════════
// SECURITY SCORING (Total = 100 points)
// Based on NIST SP 800-153 & PCI DSS guidelines
// ═══════════════════════════════════════════════════════════════
#define WEIGHT_ENCRYPTION 40        // Encryption protocol (40%)
#define WEIGHT_AUTH 15              // Authentication method (15%)
#define WEIGHT_SIGNAL 10            // Signal quality (10%)
#define WEIGHT_CHANNEL 10           // Channel optimization (10%)
#define WEIGHT_CONFIG 15            // Configuration security (15%)
#define WEIGHT_COMPLIANCE 10        // Regulatory compliance (10%)

// Score thresholds
#define SCORE_SECURE 70             // >= 70 = Secure (Green)
#define SCORE_WARNING 40            // >= 40 = Warning (Yellow)
                                    // < 40 = Critical (Red)

// ═══════════════════════════════════════════════════════════════
// DEBUG SETTINGS
// ═══════════════════════════════════════════════════════════════
#define DEBUG_ENABLED true          // Enable serial debug output
#define SERIAL_BAUD 115200          // Serial port baud rate

// ═══════════════════════════════════════════════════════════════
// FEATURE FLAGS
// ═══════════════════════════════════════════════════════════════
#define FEATURE_SCANNER true
#define FEATURE_ANALYZER true
#define FEATURE_REPORTS true
#define FEATURE_HISTORY true
#define FEATURE_WEB_INTERFACE true
#define FEATURE_OLED_DISPLAY true

// Future features (not implemented yet)
#define FEATURE_DEAUTH_TEST false   // Deauth vulnerability test
#define FEATURE_TELEGRAM false      // Telegram bot integration
#define FEATURE_HTTPS false         // HTTPS support (memory intensive)

#endif
