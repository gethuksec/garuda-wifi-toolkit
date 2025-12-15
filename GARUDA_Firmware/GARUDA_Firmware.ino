/**
 * ═══════════════════════════════════════════════════════════════
 *                 GARUDA WiFi Security Toolkit
 *                      Version 1.2.0
 * ═══════════════════════════════════════════════════════════════
 * 
 * An ESP8266-based WiFi security assessment toolkit with
 * comprehensive compliance checking (NIST, PCI DSS, ISO 27001).
 * 
 * Features:
 * - WiFi Network Discovery & Analysis
 * - Security Score Calculator
 * - Compliance-Ready Reporting
 * - Enhanced OLED Display
 * - Web-based Dashboard (Mobile Responsive)
 * 
 * Hardware:
 * - NodeMCU ESP8266 V3 (CH340)
 * - OLED 0.96" I2C SSD1306
 * 
 * Developed by: Gethuk Security
 * License: MIT
 * ═══════════════════════════════════════════════════════════════
 */

#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <FS.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <ArduinoJson.h>

#include "config.h"
#include "display.h"
#include "scanner.h"
#include "webserver.h"

// ═══════════════════════════════════════════════════════════════
// GLOBAL OBJECTS
// ═══════════════════════════════════════════════════════════════

Adafruit_SSD1306 oled(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);
ESP8266WebServer server(WEB_SERVER_PORT);

// Module instances
Display displayModule(&oled);
Scanner scannerModule;
GARUDAWebServer webModule(&server, &scannerModule, &displayModule);

// Timing
unsigned long lastDisplayUpdate = 0;
unsigned long lastHeapCheck = 0;
unsigned long bootTime = 0;
int displayState = 0;

// ═══════════════════════════════════════════════════════════════
// SETUP
// ═══════════════════════════════════════════════════════════════

void setup() {
  bootTime = millis();
  
  // Initialize Serial
  Serial.begin(SERIAL_BAUD);
  delay(500);
  
  printBanner();
  
  Serial.print("[BOOT] Reset Reason: ");
  Serial.println(ESP.getResetReason());
  Serial.printf("[BOOT] Free Heap: %d bytes\n", ESP.getFreeHeap());
  Serial.printf("[BOOT] Chip ID: %08X\n", ESP.getChipId());
  Serial.printf("[BOOT] Flash Size: %d bytes\n", ESP.getFlashChipSize());
  Serial.println();
  
  yield();

  // ─────────────────────────────────────────────────────────────
  // Initialize I2C & OLED Display
  // ─────────────────────────────────────────────────────────────
  Serial.println("[INIT] Initializing I2C bus...");
  Wire.begin(I2C_SDA, I2C_SCL);
  Wire.setClock(100000);
  
  yield();
  
  Serial.println("[INIT] Initializing OLED display...");
  if (!oled.begin(SSD1306_SWITCHCAPVCC, OLED_ADDRESS)) {
    Serial.println("[ERROR] OLED initialization failed!");
    Serial.println("[ERROR] Check wiring: SDA=D2(GPIO4), SCL=D1(GPIO5)");
    displayModule.setInitialized(false);
  } else {
    Serial.println("[OK] OLED display initialized");
    displayModule.setInitialized(true);
    displayModule.showBootScreen();
  }
  
  yield();

  // ─────────────────────────────────────────────────────────────
  // Initialize SPIFFS Filesystem
  // ─────────────────────────────────────────────────────────────
  Serial.println("[INIT] Mounting SPIFFS filesystem...");
  if (!SPIFFS.begin()) {
    Serial.println("[ERROR] SPIFFS mount failed!");
    Serial.println("[ERROR] Upload data folder: Tools > ESP8266 Sketch Data Upload");
    displayModule.showAlert("SPIFFS Error", "Upload data folder", true);
    delay(3000);
  } else {
    Serial.println("[OK] SPIFFS mounted");
    
    // List files
    Dir dir = SPIFFS.openDir("/");
    Serial.println("[SPIFFS] Files:");
    while (dir.next()) {
      Serial.printf("  - %s (%d bytes)\n", dir.fileName().c_str(), dir.fileSize());
    }
  }
  
  yield();

  // ─────────────────────────────────────────────────────────────
  // Initialize WiFi Access Point
  // ─────────────────────────────────────────────────────────────
  Serial.println("[INIT] Configuring WiFi...");
  
  WiFi.mode(WIFI_AP_STA);
  WiFi.persistent(false);
  WiFi.disconnect(true);
  delay(100);
  
  Serial.printf("[WIFI] Starting AP: %s\n", AP_SSID);
  
  bool apResult = WiFi.softAP(AP_SSID, AP_PASSWORD, AP_CHANNEL, AP_HIDDEN, AP_MAX_CLIENTS);
  
  if (apResult) {
    Serial.println("[OK] Access Point started");
    Serial.printf("[WIFI] AP IP: %s\n", WiFi.softAPIP().toString().c_str());
    Serial.printf("[WIFI] SSID: %s\n", AP_SSID);
    Serial.printf("[WIFI] Password: %s\n", AP_PASSWORD);
    Serial.printf("[WIFI] Channel: %d\n", AP_CHANNEL);
  } else {
    Serial.println("[ERROR] Failed to start Access Point!");
    displayModule.showAlert("WiFi Error", "AP failed to start", true);
    delay(3000);
  }
  
  yield();

  // ─────────────────────────────────────────────────────────────
  // Initialize Web Server
  // ─────────────────────────────────────────────────────────────
  Serial.println("[INIT] Starting web server...");
  webModule.begin();
  
  yield();

  // ─────────────────────────────────────────────────────────────
  // Setup Complete
  // ─────────────────────────────────────────────────────────────
  displayModule.showMainMenu();
  
  Serial.println();
  printReadyBanner();
  Serial.printf("[HEAP] Free: %d bytes\n", ESP.getFreeHeap());
}

// ═══════════════════════════════════════════════════════════════
// MAIN LOOP
// ═══════════════════════════════════════════════════════════════

void loop() {
  // Handle web server requests
  server.handleClient();
  yield();
  
  // ─────────────────────────────────────────────────────────────
  // Periodic Display Update (every 30 seconds in idle)
  // ─────────────────────────────────────────────────────────────
  if (millis() - lastDisplayUpdate > 30000) {
    lastDisplayUpdate = millis();
    
    // Only update if scanner is not running
    if (scannerModule.getState() != SCAN_RUNNING) {
      updateIdleDisplay();
    }
  }
  
  // ─────────────────────────────────────────────────────────────
  // Periodic Heap Check (every 60 seconds)
  // ─────────────────────────────────────────────────────────────
  if (millis() - lastHeapCheck > 60000) {
    lastHeapCheck = millis();
    
    uint32_t freeHeap = ESP.getFreeHeap();
    int clients = WiFi.softAPgetStationNum();
    
    #if DEBUG_ENABLED
    Serial.printf("[STATUS] Heap: %d, Clients: %d, Uptime: %lus\n", 
                  freeHeap, clients, (millis() - bootTime) / 1000);
    #endif
    
    // Warn if heap is critically low
    if (freeHeap < 8000) {
      Serial.println("[WARN] Critical low memory!");
    }
  }
  
  // Small delay to prevent tight loop
  delay(1);
}

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

void updateIdleDisplay() {
  static int idleFrame = 0;
  idleFrame = (idleFrame + 1) % 3;
  
  switch (idleFrame) {
    case 0:
      displayModule.showMainMenu();
      break;
    case 1:
      // Show uptime
      {
        unsigned long uptime = (millis() - bootTime) / 1000;
        displayModule.showStandby(millis());
      }
      break;
    case 2:
      displayModule.showMainMenu();
      break;
  }
}

void printBanner() {
  Serial.println();
  Serial.println("╔═══════════════════════════════════════════════════════════╗");
  Serial.println("║                                                           ║");
  Serial.println("║     ██████╗  █████╗ ██████╗ ██╗   ██╗██████╗  █████╗     ║");
  Serial.println("║    ██╔════╝ ██╔══██╗██╔══██╗██║   ██║██╔══██╗██╔══██╗    ║");
  Serial.println("║    ██║  ███╗███████║██████╔╝██║   ██║██║  ██║███████║    ║");
  Serial.println("║    ██║   ██║██╔══██║██╔══██╗██║   ██║██║  ██║██╔══██║    ║");
  Serial.println("║    ╚██████╔╝██║  ██║██║  ██║╚██████╔╝██████╔╝██║  ██║    ║");
  Serial.println("║     ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚═════╝ ╚═╝  ╚═╝    ║");
  Serial.println("║                                                           ║");
  Serial.println("║              WiFi Security Assessment Toolkit             ║");
  Serial.println("║                     Version 1.2.0                         ║");
  Serial.println("║                                                           ║");
  Serial.println("╚═══════════════════════════════════════════════════════════╝");
  Serial.println();
}

void printReadyBanner() {
  Serial.println("╔═══════════════════════════════════════════════════════════╗");
  Serial.println("║                  SYSTEM READY                             ║");
  Serial.println("╠═══════════════════════════════════════════════════════════╣");
  Serial.printf("║  WiFi SSID    : %-40s ║\n", AP_SSID);
  Serial.printf("║  Password     : %-40s ║\n", AP_PASSWORD);
  Serial.println("║  Web Interface: http://192.168.4.1                        ║");
  Serial.println("║                                                           ║");
  Serial.println("║  Compliance: NIST SP 800-153 | PCI DSS | ISO 27001       ║");
  Serial.println("╚═══════════════════════════════════════════════════════════╝");
  Serial.println();
}
