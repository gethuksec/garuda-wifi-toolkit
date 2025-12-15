#ifndef DISPLAY_H
#define DISPLAY_H

#include <Adafruit_SSD1306.h>
#include <Adafruit_GFX.h>
#include "config.h"

// Custom Icons (8x8 bitmaps)
const unsigned char PROGMEM icon_wifi[] = {
  0b00000000,
  0b01111110,
  0b10000001,
  0b00111100,
  0b01000010,
  0b00011000,
  0b00100100,
  0b00011000
};

const unsigned char PROGMEM icon_shield[] = {
  0b00111100,
  0b01111110,
  0b11111111,
  0b11111111,
  0b11111111,
  0b01111110,
  0b00111100,
  0b00011000
};

const unsigned char PROGMEM icon_lock[] = {
  0b00111100,
  0b01000010,
  0b01000010,
  0b11111111,
  0b11111111,
  0b11111111,
  0b11111111,
  0b01111110
};

const unsigned char PROGMEM icon_warning[] = {
  0b00011000,
  0b00011000,
  0b00111100,
  0b00111100,
  0b01111110,
  0b01100110,
  0b11111111,
  0b11111111
};

const unsigned char PROGMEM icon_check[] = {
  0b00000000,
  0b00000001,
  0b00000011,
  0b00000110,
  0b11001100,
  0b01111000,
  0b00110000,
  0b00000000
};

// Garuda Logo 32x32
const unsigned char PROGMEM logo_garuda[] = {
  0x00, 0x01, 0x80, 0x00, 0x00, 0x03, 0xC0, 0x00,
  0x00, 0x07, 0xE0, 0x00, 0x00, 0x0F, 0xF0, 0x00,
  0x00, 0x1F, 0xF8, 0x00, 0x00, 0x3F, 0xFC, 0x00,
  0x00, 0x7F, 0xFE, 0x00, 0x00, 0xFF, 0xFF, 0x00,
  0x01, 0xFF, 0xFF, 0x80, 0x03, 0xFC, 0x3F, 0xC0,
  0x07, 0xF0, 0x0F, 0xE0, 0x0F, 0xE0, 0x07, 0xF0,
  0x1F, 0xC0, 0x03, 0xF8, 0x3F, 0x80, 0x01, 0xFC,
  0x7F, 0x00, 0x00, 0xFE, 0x7E, 0x00, 0x00, 0x7E,
  0xFC, 0x00, 0x00, 0x3F, 0xF8, 0x07, 0xE0, 0x1F,
  0xF0, 0x0F, 0xF0, 0x0F, 0xE0, 0x1F, 0xF8, 0x07,
  0xC0, 0x3F, 0xFC, 0x03, 0x80, 0x7F, 0xFE, 0x01,
  0x00, 0xFF, 0xFF, 0x00, 0x01, 0xFF, 0xFF, 0x80,
  0x03, 0xFF, 0xFF, 0xC0, 0x07, 0xFF, 0xFF, 0xE0,
  0x0F, 0xFF, 0xFF, 0xF0, 0x1F, 0xFF, 0xFF, 0xF8,
  0x1F, 0xF8, 0x1F, 0xF8, 0x0F, 0xE0, 0x07, 0xF0,
  0x07, 0xC0, 0x03, 0xE0, 0x03, 0x80, 0x01, 0xC0
};

class Display {
  private:
    Adafruit_SSD1306* oled;
    bool initialized = false;
    unsigned long lastAnimFrame = 0;
    int animFrame = 0;

    // Draw progress bar
    void drawProgressBar(int x, int y, int width, int height, int percent) {
      oled->drawRect(x, y, width, height, WHITE);
      int fillWidth = ((width - 4) * percent) / 100;
      oled->fillRect(x + 2, y + 2, fillWidth, height - 4, WHITE);
    }

    // Draw signal bars
    void drawSignalBars(int x, int y, int rssi) {
      int bars = 0;
      if (rssi >= -50) bars = 4;
      else if (rssi >= -60) bars = 3;
      else if (rssi >= -70) bars = 2;
      else if (rssi >= -80) bars = 1;
      
      for (int i = 0; i < 4; i++) {
        int barHeight = 3 + (i * 3);
        if (i < bars) {
          oled->fillRect(x + (i * 4), y + (12 - barHeight), 3, barHeight, WHITE);
        } else {
          oled->drawRect(x + (i * 4), y + (12 - barHeight), 3, barHeight, WHITE);
        }
      }
    }

    // Draw security level indicator
    void drawSecurityLevel(int x, int y, int score) {
      // Draw arc segments
      if (score >= 30) oled->fillCircle(x, y + 8, 2, WHITE);
      if (score >= 50) oled->fillCircle(x + 8, y + 4, 2, WHITE);
      if (score >= 70) oled->fillCircle(x + 16, y + 8, 2, WHITE);
    }

  public:
    Display(Adafruit_SSD1306* d) {
      oled = d;
    }

    void setInitialized(bool state) {
      initialized = state;
    }

    bool isInitialized() {
      return initialized;
    }

    void clear() {
      if (!initialized) return;
      oled->clearDisplay();
    }

    // ═══════════════════════════════════════════
    // BOOT SCREEN - Animated Logo
    // ═══════════════════════════════════════════
    void showBootScreen() {
      if (!initialized) return;
      
      // Animation: Logo fade-in effect
      for (int i = 0; i < 3; i++) {
        oled->clearDisplay();
        
        // Draw logo centered
        oled->drawBitmap(48, 0, logo_garuda, 32, 32, WHITE);
        
        // Animated loading dots
        oled->setTextSize(1);
        oled->setTextColor(WHITE);
        oled->setCursor(30, 38);
        oled->print("GARUDA");
        
        for (int j = 0; j <= i; j++) {
          oled->print(".");
        }
        
        oled->setCursor(20, 50);
        oled->print("Security Toolkit");
        
        oled->display();
        delay(400);
      }
      
      // Final screen
      oled->clearDisplay();
      oled->drawBitmap(48, 0, logo_garuda, 32, 32, WHITE);
      
      oled->setTextSize(1);
      oled->setCursor(35, 38);
      oled->print("GARUDA v");
      oled->print(DEVICE_VERSION);
      
      oled->setCursor(12, 50);
      oled->print("WiFi Security Tool");
      
      // Draw bottom line
      oled->drawLine(0, 63, 127, 63, WHITE);
      
      oled->display();
      delay(1500);
    }

    // ═══════════════════════════════════════════
    // MAIN MENU - Status Dashboard
    // ═══════════════════════════════════════════
    void showMainMenu() {
      if (!initialized) return;
      
      oled->clearDisplay();
      
      // Header with icon
      oled->drawBitmap(0, 0, icon_shield, 8, 8, WHITE);
      oled->setTextSize(1);
      oled->setCursor(12, 0);
      oled->print("GARUDA READY");
      
      // Divider line with decoration
      oled->drawLine(0, 10, 128, 10, WHITE);
      oled->fillRect(60, 9, 8, 3, WHITE);
      
      // WiFi Info Box
      oled->drawRoundRect(0, 14, 128, 38, 3, WHITE);
      
      oled->setCursor(5, 18);
      oled->print("Connect to WiFi:");
      
      oled->setTextSize(1);
      oled->setCursor(5, 30);
      oled->print("SSID: ");
      oled->setTextColor(BLACK, WHITE);
      oled->print(AP_SSID);
      oled->setTextColor(WHITE);
      
      oled->setCursor(5, 42);
      oled->print("Web: 192.168.4.1");
      
      // Status indicator at bottom
      oled->fillCircle(5, 58, 3, WHITE);
      oled->setCursor(12, 55);
      oled->print("Status: Online");
      
      oled->display();
    }

    // ═══════════════════════════════════════════
    // SCANNING ANIMATION - Radar Style
    // ═══════════════════════════════════════════
    void showScanningAnimation(int networksFound, int progress) {
      if (!initialized) return;
      
      oled->clearDisplay();
      
      // Header
      oled->drawBitmap(0, 0, icon_wifi, 8, 8, WHITE);
      oled->setTextSize(1);
      oled->setCursor(12, 0);
      oled->print("SCANNING...");
      
      oled->drawLine(0, 10, 128, 10, WHITE);
      
      // Radar animation in center
      int centerX = 64;
      int centerY = 32;
      int radius = 18;
      
      // Draw radar circles
      oled->drawCircle(centerX, centerY, radius, WHITE);
      oled->drawCircle(centerX, centerY, radius - 6, WHITE);
      oled->drawCircle(centerX, centerY, radius - 12, WHITE);
      oled->fillCircle(centerX, centerY, 2, WHITE);
      
      // Animated sweep line
      animFrame = (animFrame + 1) % 12;
      float angle = (animFrame * 30) * 3.14159 / 180;
      int lineX = centerX + cos(angle) * radius;
      int lineY = centerY + sin(angle) * radius;
      oled->drawLine(centerX, centerY, lineX, lineY, WHITE);
      
      // Draw detected "blips"
      for (int i = 0; i < min(networksFound, 6); i++) {
        float blipAngle = (i * 60 + 15) * 3.14159 / 180;
        int blipR = 8 + (i % 3) * 5;
        int blipX = centerX + cos(blipAngle) * blipR;
        int blipY = centerY + sin(blipAngle) * blipR;
        oled->fillRect(blipX - 1, blipY - 1, 3, 3, WHITE);
      }
      
      // Progress bar at bottom
      drawProgressBar(0, 54, 100, 8, progress);
      
      // Network count
      oled->setCursor(104, 55);
      oled->print(networksFound);
      
      oled->display();
    }

    // ═══════════════════════════════════════════
    // SCAN COMPLETE - Results Summary
    // ═══════════════════════════════════════════
    void showScanComplete(int total, int secure, int warning, int critical) {
      if (!initialized) return;
      
      oled->clearDisplay();
      
      // Header
      oled->drawBitmap(0, 0, icon_check, 8, 8, WHITE);
      oled->setTextSize(1);
      oled->setCursor(12, 0);
      oled->print("SCAN COMPLETE!");
      
      oled->drawLine(0, 10, 128, 10, WHITE);
      
      // Big number - total networks
      oled->setTextSize(3);
      oled->setCursor(5, 16);
      oled->print(total);
      
      oled->setTextSize(1);
      oled->setCursor(50, 18);
      oled->print("Networks");
      oled->setCursor(50, 28);
      oled->print("Found");
      
      // Stats bars
      oled->drawLine(0, 42, 128, 42, WHITE);
      
      // Secure count (with filled bar)
      oled->setCursor(0, 46);
      oled->print("OK:");
      oled->setCursor(20, 46);
      oled->print(secure);
      int secureBar = min(secure * 8, 40);
      oled->fillRect(35, 46, secureBar, 6, WHITE);
      
      // Warning count
      oled->setCursor(80, 46);
      oled->print("WARN:");
      oled->print(warning);
      
      // Critical count
      oled->setCursor(0, 56);
      oled->print("CRIT:");
      oled->setCursor(30, 56);
      oled->print(critical);
      
      // Web hint
      oled->setCursor(60, 56);
      oled->print("->Web UI");
      
      oled->display();
    }

    // ═══════════════════════════════════════════
    // SECURITY SCORE - Big Display
    // ═══════════════════════════════════════════
    void showSecurityScore(String ssid, int score, String grade) {
      if (!initialized) return;
      
      oled->clearDisplay();
      
      // SSID (truncated)
      oled->setTextSize(1);
      String displaySSID = ssid;
      if (displaySSID.length() > 18) {
        displaySSID = displaySSID.substring(0, 16) + "..";
      }
      oled->setCursor(0, 0);
      oled->print(displaySSID);
      
      oled->drawLine(0, 10, 128, 10, WHITE);
      
      // Score circle
      int cx = 32;
      int cy = 38;
      int r = 22;
      
      // Draw score arc based on score
      oled->drawCircle(cx, cy, r, WHITE);
      oled->drawCircle(cx, cy, r - 1, WHITE);
      
      // Fill arc proportionally
      int arcEnd = (score * 360) / 100;
      for (int a = 270; a < 270 + arcEnd && a < 630; a += 10) {
        float rad = a * 3.14159 / 180;
        int x1 = cx + cos(rad) * (r - 3);
        int y1 = cy + sin(rad) * (r - 3);
        oled->fillCircle(x1, y1, 1, WHITE);
      }
      
      // Score number inside
      oled->setTextSize(2);
      if (score < 10) {
        oled->setCursor(cx - 6, cy - 7);
      } else if (score < 100) {
        oled->setCursor(cx - 11, cy - 7);
      } else {
        oled->setCursor(cx - 16, cy - 7);
      }
      oled->print(score);
      
      // Grade and status on right side
      oled->setTextSize(2);
      oled->setCursor(70, 18);
      oled->print(grade);
      
      oled->setTextSize(1);
      oled->setCursor(70, 38);
      if (score >= 70) {
        oled->print("SECURE");
      } else if (score >= 40) {
        oled->print("WARNING");
      } else {
        oled->print("CRITICAL");
      }
      
      // Security icon
      if (score >= 70) {
        oled->drawBitmap(70, 48, icon_lock, 8, 8, WHITE);
      } else {
        oled->drawBitmap(70, 48, icon_warning, 8, 8, WHITE);
      }
      
      oled->display();
    }

    // ═══════════════════════════════════════════
    // NETWORK DETAILS - Single Network Info
    // ═══════════════════════════════════════════
    void showNetworkDetails(String ssid, String enc, int rssi, int channel) {
      if (!initialized) return;
      
      oled->clearDisplay();
      
      // SSID Header
      oled->setTextSize(1);
      String displaySSID = ssid;
      if (displaySSID.length() > 21) {
        displaySSID = displaySSID.substring(0, 19) + "..";
      }
      oled->setCursor(0, 0);
      oled->print(displaySSID);
      
      oled->drawLine(0, 10, 128, 10, WHITE);
      
      // Signal bars on right
      drawSignalBars(100, 0, rssi);
      
      // Details grid
      oled->setCursor(0, 15);
      oled->print("Encryption:");
      oled->setCursor(70, 15);
      oled->print(enc);
      
      oled->setCursor(0, 27);
      oled->print("Signal:");
      oled->setCursor(70, 27);
      oled->print(rssi);
      oled->print(" dBm");
      
      oled->setCursor(0, 39);
      oled->print("Channel:");
      oled->setCursor(70, 39);
      oled->print(channel);
      
      // Security assessment
      oled->drawLine(0, 50, 128, 50, WHITE);
      oled->setCursor(0, 54);
      
      if (enc == "Open" || enc == "WEP") {
        oled->print("!! INSECURE !!");
      } else if (enc == "WPA") {
        oled->print("! OUTDATED !");
      } else {
        oled->print("OK - Protected");
      }
      
      oled->display();
    }

    // ═══════════════════════════════════════════
    // ALERT SCREEN - Warning/Error Display
    // ═══════════════════════════════════════════
    void showAlert(String title, String message, bool isError) {
      if (!initialized) return;
      
      oled->clearDisplay();
      
      // Icon based on type
      if (isError) {
        oled->drawBitmap(60, 2, icon_warning, 8, 8, WHITE);
      } else {
        oled->drawBitmap(60, 2, icon_check, 8, 8, WHITE);
      }
      
      // Title
      oled->setTextSize(1);
      oled->setCursor(0, 14);
      
      // Center title
      int titleX = (128 - (title.length() * 6)) / 2;
      if (titleX < 0) titleX = 0;
      oled->setCursor(titleX, 14);
      oled->print(title);
      
      oled->drawLine(10, 24, 118, 24, WHITE);
      
      // Message with word wrap
      oled->setCursor(0, 30);
      int charCount = 0;
      for (unsigned int i = 0; i < message.length(); i++) {
        oled->print(message[i]);
        charCount++;
        if (charCount >= 21 && message[i] == ' ') {
          oled->println();
          charCount = 0;
        }
      }
      
      oled->display();
    }

    // ═══════════════════════════════════════════
    // REPORT GENERATING - Progress Screen
    // ═══════════════════════════════════════════
    void showReportProgress(int progress) {
      if (!initialized) return;
      
      oled->clearDisplay();
      
      // Header
      oled->setTextSize(1);
      oled->setCursor(20, 5);
      oled->print("Generating Report");
      
      oled->drawLine(0, 15, 128, 15, WHITE);
      
      // Document icon animation
      oled->drawRect(50, 22, 28, 25, WHITE);
      oled->fillRect(52, 26, 24, 2, WHITE);
      oled->fillRect(52, 30, 20, 2, WHITE);
      oled->fillRect(52, 34, 22, 2, WHITE);
      oled->fillRect(52, 38, 18, 2, WHITE);
      
      // Progress bar
      drawProgressBar(10, 52, 108, 10, progress);
      
      // Percentage
      oled->setCursor(55, 54);
      oled->print(progress);
      oled->print("%");
      
      oled->display();
    }

    // ═══════════════════════════════════════════
    // SIMPLE TEXT - Generic Text Display
    // ═══════════════════════════════════════════
    void showText(String title, String subtitle) {
      if (!initialized) return;
      
      oled->clearDisplay();
      
      // Title
      oled->setTextSize(1);
      oled->setTextColor(WHITE);
      oled->setCursor(0, 0);
      oled->println(title);
      
      // Divider
      oled->drawLine(0, 10, 128, 10, WHITE);
      
      // Subtitle with better positioning
      oled->setCursor(0, 20);
      oled->println(subtitle);
      
      oled->display();
    }

    // ═══════════════════════════════════════════
    // STANDBY SCREEN - Screensaver
    // ═══════════════════════════════════════════
    void showStandby(unsigned long uptime) {
      if (!initialized) return;
      
      oled->clearDisplay();
      
      // Bouncing logo position
      static int logoX = 48;
      static int logoY = 16;
      static int dirX = 1;
      static int dirY = 1;
      
      logoX += dirX;
      logoY += dirY;
      
      if (logoX <= 0 || logoX >= 96) dirX = -dirX;
      if (logoY <= 0 || logoY >= 32) dirY = -dirY;
      
      // Draw small logo
      oled->drawBitmap(logoX, logoY, icon_shield, 8, 8, WHITE);
      
      // Uptime at bottom
      unsigned long secs = uptime / 1000;
      unsigned long mins = secs / 60;
      unsigned long hours = mins / 60;
      
      oled->setTextSize(1);
      oled->setCursor(30, 56);
      oled->print("Up: ");
      oled->print(hours);
      oled->print("h ");
      oled->print(mins % 60);
      oled->print("m");
      
      oled->display();
    }
};

#endif
