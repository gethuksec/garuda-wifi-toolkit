#ifndef SCANNER_H
#define SCANNER_H

#include <ESP8266WiFi.h>
#include <ArduinoJson.h>
#include "config.h"

// Scan states
enum ScanState {
  SCAN_IDLE,
  SCAN_RUNNING,
  SCAN_COMPLETE,
  SCAN_FAILED
};

class Scanner {
  private:
    ScanState state = SCAN_IDLE;
    unsigned long scanStartTime = 0;
    int lastNetworkCount = 0;

    String getEncType(int type) {
      switch (type) {
        case ENC_TYPE_WEP: return "WEP";
        case ENC_TYPE_TKIP: return "WPA";
        case ENC_TYPE_CCMP: return "WPA2";
        case ENC_TYPE_NONE: return "Open";
        case ENC_TYPE_AUTO: return "WPA2/WPA3";
        default: return "Unknown";
      }
    }

    int calculateScore(String enc, int rssi) {
      int score = 0;
      
      // Encryption Weight (60%)
      if (enc == "Open") score += 0;
      else if (enc == "WEP") score += 10;
      else if (enc == "WPA") score += 30;
      else if (enc == "WPA2") score += 50;
      else if (enc == "WPA2/WPA3" || enc == "WPA3") score += 60;
      else score += 40;

      // Signal Weight (20%)
      if (rssi > -50) score += 20;
      else if (rssi > -60) score += 15;
      else if (rssi > -70) score += 10;
      else if (rssi > -85) score += 5;
      
      return score;
    }

  public:
    // Start async WiFi scan
    bool startScan() {
      if (state == SCAN_RUNNING) {
        Serial.println("[SCANNER] Scan already running, ignoring");
        return false;
      }

      Serial.println("[SCANNER] Starting new scan...");
      
      // Cleanup any previous scan
      WiFi.scanDelete();
      yield();
      
      // Small delay to let WiFi stack settle
      delay(100);
      
      // Start async scan (async=true, show_hidden=true)
      int result = WiFi.scanNetworks(true, true);
      
      if (result == WIFI_SCAN_RUNNING) {
        state = SCAN_RUNNING;
        scanStartTime = millis();
        Serial.println("[SCANNER] Async scan started successfully");
        return true;
      } else if (result >= 0) {
        // Scan completed immediately (unlikely but handle it)
        state = SCAN_COMPLETE;
        lastNetworkCount = result;
        Serial.printf("[SCANNER] Scan completed immediately: %d networks\n", result);
        return true;
      } else {
        state = SCAN_FAILED;
        Serial.printf("[SCANNER] Scan failed to start: %d\n", result);
        return false;
      }
    }

    // Check scan status and update state
    ScanState checkStatus() {
      if (state == SCAN_RUNNING) {
        int result = WiFi.scanComplete();
        
        if (result >= 0) {
          // Scan completed
          state = SCAN_COMPLETE;
          lastNetworkCount = result;
          Serial.printf("[SCANNER] Scan complete: %d networks found\n", result);
        } else if (result == WIFI_SCAN_RUNNING) {
          // Still running - check timeout
          if (millis() - scanStartTime > SCAN_TIMEOUT) {
            state = SCAN_FAILED;
            WiFi.scanDelete();
            Serial.println("[SCANNER] Scan timeout!");
          }
        } else {
          // WIFI_SCAN_FAILED (-2)
          state = SCAN_FAILED;
          Serial.println("[SCANNER] Scan failed!");
        }
      }
      return state;
    }

    // Get current state
    ScanState getState() {
      return checkStatus();
    }

    // Get raw scan status (-1 = running, -2 = failed, >=0 = count)
    int getScanStatus() {
      if (state == SCAN_RUNNING) {
        return WiFi.scanComplete();
      } else if (state == SCAN_COMPLETE) {
        return lastNetworkCount;
      }
      return -2; // Failed or idle
    }

    // Get JSON results
    String getJsonResults() {
      checkStatus();
      
      if (state != SCAN_COMPLETE) {
        if (state == SCAN_RUNNING) {
          return "{\"status\":\"scanning\"}";
        }
        return "{\"status\":\"error\",\"message\":\"No scan data\"}";
      }

      int n = WiFi.scanComplete();
      if (n < 0) {
        return "{\"status\":\"error\",\"message\":\"Scan data lost\"}";
      }

      // Use static document to save heap
      StaticJsonDocument<4096> doc;
      doc["status"] = "complete";
      doc["count"] = n;
      JsonArray networks = doc.createNestedArray("networks");

      for (int i = 0; i < n && i < MAX_NETWORKS; i++) {
        yield(); // Prevent WDT during large loops
        
        JsonObject net = networks.createNestedObject();
        
        String ssid = WiFi.SSID(i);
        bool isHidden = (ssid.length() == 0);
        
        net["ssid"] = isHidden ? "[Hidden Network]" : ssid;
        net["hidden"] = isHidden;
        net["bssid"] = WiFi.BSSIDstr(i);
        net["rssi"] = WiFi.RSSI(i);
        net["channel"] = WiFi.channel(i);
        
        String enc = getEncType(WiFi.encryptionType(i));
        net["encryption"] = enc;
        net["securityScore"] = calculateScore(enc, WiFi.RSSI(i));
      }

      String output;
      serializeJson(doc, output);
      
      Serial.printf("[SCANNER] JSON generated, length: %d\n", output.length());
      return output;
    }

    // Clean up after getting results
    void cleanup() {
      WiFi.scanDelete();
      state = SCAN_IDLE;
      lastNetworkCount = 0;
      Serial.println("[SCANNER] Cleanup done");
    }

    // Reset scanner state
    void reset() {
      WiFi.scanDelete();
      state = SCAN_IDLE;
      lastNetworkCount = 0;
    }

    // Get network count from last scan
    int getNetworkCount() {
      return lastNetworkCount;
    }
};

#endif
