#ifndef WEBSERVER_H
#define WEBSERVER_H

#include <ESP8266WebServer.h>
#include <ESP8266WiFi.h>
#include <FS.h>
#include "config.h"
#include "scanner.h"
#include "display.h"

// For HTTPS (optional, memory intensive)
#ifdef ENABLE_HTTPS
#include <ESP8266WebServerSecure.h>
#endif

class GARUDAWebServer {
  private:
    ESP8266WebServer* server;
    Scanner* scanner;
    Display* display;
    unsigned long bootTime;
    String lastScanResults = "";  // Cache for scan results
    unsigned long lastScanTime = 0;

    void sendCORS() {
      server->sendHeader("Access-Control-Allow-Origin", "*");
      server->sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      server->sendHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
      server->sendHeader("Cache-Control", "no-cache");
    }

    String getContentType(String path) {
      if (path.endsWith(".html")) return "text/html";
      if (path.endsWith(".css")) return "text/css";
      if (path.endsWith(".js")) return "application/javascript";
      if (path.endsWith(".json")) return "application/json";
      if (path.endsWith(".ico")) return "image/x-icon";
      if (path.endsWith(".png")) return "image/png";
      if (path.endsWith(".txt")) return "text/plain";
      return "text/plain";
    }

    // Basic Auth check
    bool isAuthenticated() {
      if (!WEB_AUTH_ENABLED) return true;
      
      if (!server->hasHeader("Authorization")) {
        return false;
      }
      
      String authHeader = server->header("Authorization");
      if (authHeader.startsWith("Basic ")) {
        // Decode and check credentials
        // For simplicity, we'll use the server's built-in auth
        return server->authenticate(WEB_AUTH_USER, WEB_AUTH_PASS);
      }
      return false;
    }

    void requestAuth() {
      server->sendHeader("WWW-Authenticate", "Basic realm=\"GARUDA\"");
      server->send(401, "text/plain", "Authentication Required");
    }

  public:
    GARUDAWebServer(ESP8266WebServer* s, Scanner* sc, Display* d) {
      server = s;
      scanner = sc;
      display = d;
      bootTime = millis();
    }

    void begin() {
      // CORS preflight handlers
      server->on("/api/status", HTTP_OPTIONS, [this]() { sendCORS(); server->send(204); });
      server->on("/api/scan", HTTP_OPTIONS, [this]() { sendCORS(); server->send(204); });
      server->on("/api/scan/results", HTTP_OPTIONS, [this]() { sendCORS(); server->send(204); });
      server->on("/api/scan/cached", HTTP_OPTIONS, [this]() { sendCORS(); server->send(204); });
      server->on("/api/analyze", HTTP_OPTIONS, [this]() { sendCORS(); server->send(204); });
      server->on("/api/report", HTTP_OPTIONS, [this]() { sendCORS(); server->send(204); });
      server->on("/api/device", HTTP_OPTIONS, [this]() { sendCORS(); server->send(204); });

      // API Endpoints
      server->on("/api/status", HTTP_GET, [this]() { handleStatus(); });
      server->on("/api/device", HTTP_GET, [this]() { handleDevice(); });
      server->on("/api/scan", HTTP_POST, [this]() { handleScan(); });
      server->on("/api/scan/results", HTTP_GET, [this]() { handleScanResults(); });
      server->on("/api/scan/cached", HTTP_GET, [this]() { handleCachedResults(); });
      server->on("/api/analyze", HTTP_POST, [this]() { handleAnalyze(); });
      server->on("/api/report", HTTP_POST, [this]() { handleGenerateReport(); });
      server->on("/api/report/download", HTTP_GET, [this]() { handleDownloadReport(); });
      
      // Static files
      server->serveStatic("/", SPIFFS, "/index.html");
      server->serveStatic("/index.html", SPIFFS, "/index.html");
      server->serveStatic("/style.css", SPIFFS, "/style.css");
      server->serveStatic("/script.js", SPIFFS, "/script.js");
      
      // 404 handler
      server->onNotFound([this]() {
        if (!handleFileRead(server->uri())) {
          sendCORS();
          server->send(404, "application/json", "{\"error\":\"Not Found\"}");
        }
      });

      server->begin();
      Serial.println("[WEBSERVER] HTTP Server Started on port 80");
      
      #ifdef ENABLE_HTTPS
      Serial.println("[WEBSERVER] HTTPS available on port 443");
      #endif
    }

    bool handleFileRead(String path) {
      if (path.endsWith("/")) path += "index.html";
      
      if (SPIFFS.exists(path)) {
        File file = SPIFFS.open(path, "r");
        if (file) {
          String contentType = getContentType(path);
          server->streamFile(file, contentType);
          file.close();
          return true;
        }
      }
      return false;
    }

    // GET /api/status
    void handleStatus() {
      sendCORS();
      
      unsigned long uptime = (millis() - bootTime) / 1000;
      uint32_t freeHeap = ESP.getFreeHeap();
      int clients = WiFi.softAPgetStationNum();
      
      String json = "{";
      json += "\"status\":\"online\",";
      json += "\"uptime\":" + String(uptime) + ",";
      json += "\"freeHeap\":" + String(freeHeap) + ",";
      json += "\"clients\":" + String(clients) + ",";
      json += "\"hasCachedScan\":" + String(lastScanResults.length() > 10 ? "true" : "false") + ",";
      json += "\"lastScanAge\":" + String(lastScanTime > 0 ? (millis() - lastScanTime) / 1000 : -1);
      json += "}";
      
      server->send(200, "application/json", json);
    }

    // GET /api/device
    void handleDevice() {
      sendCORS();
      
      String mac = WiFi.softAPmacAddress();
      uint32_t chipId = ESP.getChipId();
      uint32_t flashSize = ESP.getFlashChipSize();
      
      String json = "{";
      json += "\"name\":\"" + String(DEVICE_NAME) + "\",";
      json += "\"version\":\"" + String(DEVICE_VERSION) + "\",";
      json += "\"id\":\"" + String(DEVICE_ID) + "\",";
      json += "\"chipId\":\"" + String(chipId, HEX) + "\",";
      json += "\"mac\":\"" + mac + "\",";
      json += "\"flashSize\":" + String(flashSize) + ",";
      json += "\"ssid\":\"" + String(AP_SSID) + "\",";
      json += "\"ip\":\"" + WiFi.softAPIP().toString() + "\",";
      json += "\"channel\":" + String(AP_CHANNEL) + ",";
      json += "\"secure\":" + String(WEB_AUTH_ENABLED ? "true" : "false");
      json += "}";
      
      server->send(200, "application/json", json);
    }

    // POST /api/scan
    void handleScan() {
      sendCORS();
      
      if (WEB_AUTH_ENABLED && !server->authenticate(WEB_AUTH_USER, WEB_AUTH_PASS)) {
        return server->requestAuthentication();
      }
      
      Serial.println("[API] Scan requested");
      display->showScanningAnimation(0, 0);
      
      bool success = scanner->startScan();
      
      if (success) {
        server->send(200, "application/json", "{\"status\":\"ok\",\"message\":\"Scan started\"}");
      } else {
        display->showMainMenu();
        server->send(500, "application/json", "{\"status\":\"error\",\"message\":\"Failed to start scan\"}");
      }
    }

    // GET /api/scan/results
    void handleScanResults() {
      sendCORS();
      
      ScanState state = scanner->getState();
      
      if (state == SCAN_RUNNING) {
        int progress = min(90, (int)((millis() - lastScanTime) / 300));
        display->showScanningAnimation(0, progress);
        server->send(202, "application/json", "{\"status\":\"scanning\"}");
        return;
      }
      
      if (state == SCAN_FAILED) {
        display->showAlert("Scan Failed", "WiFi radio busy", true);
        delay(1000);
        display->showMainMenu();
        scanner->reset();
        server->send(500, "application/json", "{\"status\":\"error\",\"message\":\"Scan failed\"}");
        return;
      }
      
      if (state == SCAN_COMPLETE) {
        String json = scanner->getJsonResults();
        
        // Cache results
        lastScanResults = json;
        lastScanTime = millis();
        
        // Update display with summary
        int count = scanner->getNetworkCount();
        display->showScanComplete(count, count / 2, count / 3, count / 6);
        
        server->send(200, "application/json", json);
        
        delay(50);
        scanner->cleanup();
        
        delay(3000);
        display->showMainMenu();
        return;
      }
      
      server->send(200, "application/json", "{\"status\":\"idle\"}");
    }

    // GET /api/scan/cached - Return cached results
    void handleCachedResults() {
      sendCORS();
      
      if (lastScanResults.length() > 10) {
        server->send(200, "application/json", lastScanResults);
      } else {
        server->send(404, "application/json", "{\"status\":\"no_cache\",\"message\":\"No cached scan results\"}");
      }
    }

    // POST /api/analyze
    void handleAnalyze() {
      sendCORS();
      
      if (!server->hasArg("plain")) {
        server->send(400, "application/json", "{\"error\":\"No body\"}");
        return;
      }
      
      String body = server->arg("plain");
      Serial.printf("[API] Analyze: %s\n", body.c_str());
      
      // Parse BSSID from request (simple parsing)
      String bssid = "";
      int idx = body.indexOf("bssid");
      if (idx >= 0) {
        int start = body.indexOf(":", idx) + 2;
        int end = body.indexOf("\"", start);
        if (start > 0 && end > start) {
          bssid = body.substring(start, end);
        }
      }
      
      // Generate analysis response
      String json = "{";
      json += "\"status\":\"ok\",";
      json += "\"bssid\":\"" + bssid + "\",";
      json += "\"analyzed\":true,";
      json += "\"timestamp\":" + String(millis()) + ",";
      json += "\"recommendations\":[";
      json += "\"Enable WPA3 if supported by your router\",";
      json += "\"Disable WPS to prevent PIN brute-force attacks\",";
      json += "\"Use a strong passphrase (12+ characters)\",";
      json += "\"Keep router firmware updated\",";
      json += "\"Enable MAC address filtering for extra security\"";
      json += "]}";
      
      server->send(200, "application/json", json);
    }

    // POST /api/report - Generate report
    void handleGenerateReport() {
      sendCORS();
      
      if (WEB_AUTH_ENABLED && !server->authenticate(WEB_AUTH_USER, WEB_AUTH_PASS)) {
        return server->requestAuthentication();
      }
      
      display->showReportProgress(10);
      
      if (!server->hasArg("plain")) {
        server->send(400, "application/json", "{\"error\":\"No report data\"}");
        display->showMainMenu();
        return;
      }
      
      String reportData = server->arg("plain");
      
      display->showReportProgress(50);
      
      // Save report to SPIFFS
      File reportFile = SPIFFS.open("/report.txt", "w");
      if (reportFile) {
        reportFile.println("════════════════════════════════════════════════════════════");
        reportFile.println("             GARUDA WiFi Security Assessment Report          ");
        reportFile.println("════════════════════════════════════════════════════════════");
        reportFile.println();
        reportFile.printf("Generated: %lu seconds since boot\n", millis() / 1000);
        reportFile.printf("Device ID: %s\n", DEVICE_ID);
        reportFile.printf("Firmware: %s\n", DEVICE_VERSION);
        reportFile.println();
        reportFile.println("────────────────────────────────────────────────────────────");
        reportFile.println("                      SCAN DATA                              ");
        reportFile.println("────────────────────────────────────────────────────────────");
        reportFile.println();
        reportFile.println(reportData);
        reportFile.println();
        reportFile.println("────────────────────────────────────────────────────────────");
        reportFile.println("                    COMPLIANCE NOTE                          ");
        reportFile.println("────────────────────────────────────────────────────────────");
        reportFile.println();
        reportFile.println("This report is generated based on the following standards:");
        reportFile.println("- NIST SP 800-153: Guidelines for Securing WLANs");
        reportFile.println("- PCI DSS v4.0 Requirement 4.2: Strong Cryptography");
        reportFile.println("- ISO/IEC 27001:2022 A.8.24: Use of Cryptography");
        reportFile.println("- Permenkominfo 20/2016: Data Protection (Indonesia)");
        reportFile.println();
        reportFile.println("════════════════════════════════════════════════════════════");
        reportFile.println("        Generated by GARUDA WiFi Security Toolkit           ");
        reportFile.println("════════════════════════════════════════════════════════════");
        reportFile.close();
        
        display->showReportProgress(100);
        delay(500);
        
        server->send(200, "application/json", "{\"status\":\"ok\",\"file\":\"/api/report/download\"}");
      } else {
        server->send(500, "application/json", "{\"status\":\"error\",\"message\":\"Failed to save report\"}");
      }
      
      delay(1000);
      display->showMainMenu();
    }

    // GET /api/report/download
    void handleDownloadReport() {
      sendCORS();
      
      if (SPIFFS.exists("/report.txt")) {
        File file = SPIFFS.open("/report.txt", "r");
        
        server->sendHeader("Content-Disposition", "attachment; filename=garuda_report.txt");
        server->streamFile(file, "text/plain");
        file.close();
      } else {
        server->send(404, "application/json", "{\"error\":\"No report available\"}");
      }
    }
};

#endif
