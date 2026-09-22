/*
 * ======================================================================================
 *  PresentAI Remote - ESP32 Firmware
 * ======================================================================================
 *  Hardware Components:
 *   - ESP32 Development Board
 *   - I2S MEMS Microphone (INMP441 / SPH0645 - digital, 3.3V only)
 *   - Push Button
 *   - Breadboard & Jumper Wires
 *
 *  Pin Connections:
 *   - Push Button: GPIO 18 (One side to GPIO 18, other side to GND. Internal PULLUP enabled)
 *   - Microphone SCK (bit clock):   GPIO 26
 *   - Microphone WS  (word select): GPIO 25
 *   - Microphone SD  (data out):    GPIO 33
 *   - Microphone L/R: GND (selects the LEFT slot - must be tied, not floating)
 *   - Microphone VDD: 3V3 ONLY (5V will damage an INMP441)
 *   - Status LED: GPIO 2 (Built-in LED on most ESP32 boards)
 *
 *  Features:
 *   - Single Button Press  -> Next Slide
 *   - Double Button Press  -> Previous Slide
 *   - Single Clap          -> Next Slide
 *   - Double Clap          -> Previous Slide
 *   - Automatic WiFi Reconnect
 *   - Non-blocking state machines with debouncing and echo dead-time rejection
 *   - Real-time Serial calibration telemetry
 * ======================================================================================
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ESP_I2S.h>

// ==========================================
// CONFIGURATION CONSTANTS
// ==========================================
// Replace with your local WiFi credentials
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Replace with your computer's local IP running the Node.js backend
// Example: "http://192.168.1.50:5000/event"
const char* SERVER_URL    = "http://192.168.1.50:5000/event";  // your backend IP

// ==========================================
// HARDWARE PIN DEFINITIONS
// ==========================================
#define BUTTON_PIN      18    // Push button pin (using INPUT_PULLUP, triggers LOW)
#define I2S_SCK_PIN     26    // I2S bit clock  -> mic SCK
#define I2S_WS_PIN      25    // I2S word select-> mic WS
#define I2S_SD_PIN      33    // I2S data in    <- mic SD
#define STATUS_LED_PIN   2    // Built-in Blue LED indicator

// ==========================================
// TUNING PARAMETERS
// ==========================================
// Clap Detection Parameters
// Adjust CLAP_THRESHOLD based on room noise (watch Serial Monitor calibration readings).
// Samples are scaled to a 16-bit-equivalent range (0 - 32767) regardless of mic gain.
// Typical INMP441 quiet baseline: 50 - 400. A sharp clap spikes to 5000 - 25000+.
int CLAP_THRESHOLD           = 4000;  // Peak amplitude threshold for a clap
const uint32_t I2S_SAMPLE_RATE = 16000; // 16 kHz is ample for impulse detection
const int SAMPLE_COUNT       = 256;   // Frames per analysis block (256 @ 16kHz = 16 ms)
const unsigned long CLAP_DEAD_TIME_MS = 180; // Dead time after a clap to ignore room echo/reverberation
const unsigned long DOUBLE_CLAP_WINDOW_MS = 650; // Max time window to catch a second clap

// Button Timing Parameters
const unsigned long BUTTON_DEBOUNCE_MS = 50;
const unsigned long DOUBLE_CLICK_WINDOW_MS = 350;

// Calibration & Debug output
// Left ON for first-time bring-up so you can read real amplitudes and pick a
// threshold. Set to false once CLAP_THRESHOLD is dialled in.
const bool ENABLE_CALIBRATION_OUTPUT = true; // Stream peak values to Serial Monitor

// ==========================================
// STATE MACHINE VARIABLES
// ==========================================
// Button State
int lastButtonState = HIGH;
int currentButtonReading = HIGH;
unsigned long lastDebounceTime = 0;
int clickCount = 0;
unsigned long lastClickTime = 0;
bool buttonActive = false;

// I2S Microphone
I2SClass I2S;
int32_t i2sBuffer[SAMPLE_COUNT];  // Raw 32-bit frames from the mic
bool micReady = false;            // False if I2S failed to start; button keeps working

// Clap State
int clapCount = 0;
unsigned long firstClapTime = 0;
unsigned long lastClapEndTime = 0;

// LED Flash timing
unsigned long ledOffTime = 0;

// ==========================================
// FUNCTION PROTOTYPES
// ==========================================
void connectToWiFi();
void checkButton();
void checkMicrophone();
void sendEvent(const char* source, const char* action);
void flashLED(int durationMs);

// ==========================================
// SETUP
// ==========================================
void setup() {
  Serial.begin(115200);
  delay(500);

  Serial.println("\n==========================================");
  Serial.println(" PresentAI Remote - ESP32 Starting Up");
  Serial.println("==========================================");

  // Configure Pins
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(STATUS_LED_PIN, OUTPUT);
  digitalWrite(STATUS_LED_PIN, LOW);

  // Configure I2S Microphone
  // setPins(bclk, ws, dout, din) - dout is -1 because we only ever receive.
  I2S.setPins(I2S_SCK_PIN, I2S_WS_PIN, -1, I2S_SD_PIN);
  I2S.setTimeout(50); // ms - never let a dead mic block the button loop forever
  // Mono on the LEFT slot, matching the mic's L/R pin tied to GND.
  micReady = I2S.begin(I2S_MODE_STD, I2S_SAMPLE_RATE, I2S_DATA_BIT_WIDTH_32BIT,
                       I2S_SLOT_MODE_MONO, I2S_STD_SLOT_LEFT);

  if (micReady) {
    Serial.println("[MIC] I2S microphone ready (16 kHz mono, left slot).");
  } else {
    Serial.println("[MIC] ERROR: I2S init failed - check SCK/WS/SD wiring.");
    Serial.println("[MIC] Clap detection disabled. Button control still works.");
  }

  // Connect to WiFi
  connectToWiFi();

  Serial.println("[SYSTEM] Ready! Listening for button presses and claps...");
  Serial.println(" - Single Button Press : Next Slide");
  Serial.println(" - Double Button Press : Previous Slide");
  Serial.println(" - Single Clap         : Next Slide");
  Serial.println(" - Double Clap         : Previous Slide");
}

// ==========================================
// MAIN LOOP
// ==========================================
void loop() {
  // Maintain WiFi Connection
  if (WiFi.status() != WL_CONNECTED) {
    connectToWiFi();
  }

  // Turn off LED if flash duration expired
  if (ledOffTime > 0 && millis() >= ledOffTime) {
    digitalWrite(STATUS_LED_PIN, LOW);
    ledOffTime = 0;
  }

  // Poll inputs
  checkButton();
  checkMicrophone();
}

// ==========================================
// WIFI CONNECTION HELPER
// ==========================================
void connectToWiFi() {
  Serial.print("[WIFI] Connecting to: ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.disconnect(true);   // drop any half-open association before re-issuing config
  delay(100);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startAttemptTime = millis();

  // Try to connect for up to 10 seconds
  while (WiFi.status() != WL_CONNECTED && millis() - startAttemptTime < 10000) {
    digitalWrite(STATUS_LED_PIN, HIGH);
    delay(100);
    digitalWrite(STATUS_LED_PIN, LOW);
    delay(100);
    Serial.print(".");
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WIFI] Connected successfully!");
    Serial.print("[WIFI] ESP32 IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.print("[WIFI] Target Backend: ");
    Serial.println(SERVER_URL);
    flashLED(500);
  } else {
    Serial.print("\n[WIFI] Connection failed, status=");
    Serial.println(WiFi.status());
    Serial.println("[WIFI] 1=SSID not found  4=auth failed (bad password)  6=disconnected");
  }
}

// ==========================================
// BUTTON DETECTION STATE MACHINE
// ==========================================
void checkButton() {
  int reading = digitalRead(BUTTON_PIN);
  unsigned long now = millis();

  // Handle Debounce
  if (reading != lastButtonState) {
    lastDebounceTime = now;
    lastButtonState = reading;
  }

  if ((now - lastDebounceTime) > BUTTON_DEBOUNCE_MS) {
    if (reading != currentButtonReading) {
      currentButtonReading = reading;

      // Button Transition: Pressed (LOW with INPUT_PULLUP)
      if (currentButtonReading == LOW) {
        buttonActive = true;
      }
      // Button Transition: Released (HIGH)
      else if (currentButtonReading == HIGH && buttonActive) {
        buttonActive = false;
        clickCount++;
        lastClickTime = now;
      }
    }
  }

  // Check click count resolution after double-click window expires
  if (clickCount > 0) {
    // If user clicked twice within the window
    if (clickCount >= 2) {
      Serial.println("[BUTTON] >>> Double Press Detected! (Action: previous_slide)");
      flashLED(150);
      sendEvent("button", "previous_slide");
      clickCount = 0;
    }
    // If window elapsed and only one click was registered
    else if ((now - lastClickTime) > DOUBLE_CLICK_WINDOW_MS) {
      Serial.println("[BUTTON] >>> Single Press Detected! (Action: next_slide)");
      flashLED(150);
      sendEvent("button", "next_slide");
      clickCount = 0;
    }
  }
}

// ==========================================
// CLAP DETECTION LOGIC
// ==========================================
void checkMicrophone() {
  if (!micReady) {
    return; // No mic - button control still runs normally
  }

  // Pull one block of audio (blocking, but bounded by setTimeout above)
  size_t bytesRead = I2S.readBytes((char *)i2sBuffer, sizeof(i2sBuffer));
  if (bytesRead < sizeof(i2sBuffer)) {
    return; // Timeout or partial block - skip rather than judge on short data
  }

  // The mic delivers 24-bit samples left-justified in a 32-bit slot. Shifting
  // down by 16 yields a 16-bit-equivalent range, so CLAP_THRESHOLD stays a
  // readable number instead of running into the millions.
  int32_t sum = 0;
  for (int i = 0; i < SAMPLE_COUNT; i++) {
    sum += (i2sBuffer[i] >> 16);
  }
  int32_t dcOffset = sum / SAMPLE_COUNT; // MEMS mics never sit exactly at zero

  // Peak deviation from the DC baseline - a clap is a sharp impulse
  unsigned int peakToPeak = 0;
  for (int i = 0; i < SAMPLE_COUNT; i++) {
    int32_t centered = (i2sBuffer[i] >> 16) - dcOffset;
    unsigned int magnitude = (centered < 0) ? (unsigned int)(-centered) : (unsigned int)centered;
    if (magnitude > peakToPeak) {
      peakToPeak = magnitude;
    }
  }

  unsigned long now = millis();

  if (ENABLE_CALIBRATION_OUTPUT) {
    static unsigned long lastPrint = 0;
    if (now - lastPrint > 150) {
      Serial.print("Current Mic Peak Amplitude: ");
      Serial.print(peakToPeak);
      Serial.print(" | Threshold: ");
      Serial.println(CLAP_THRESHOLD);
      lastPrint = now;
    }
  }

  // Check if a sharp sound impulse exceeded the clap threshold
  // and we are past the acoustic reverberation dead-time
  if (peakToPeak > (unsigned int)CLAP_THRESHOLD && (now - lastClapEndTime) > CLAP_DEAD_TIME_MS) {
    clapCount++;
    lastClapEndTime = now;

    if (clapCount == 1) {
      firstClapTime = now;
      Serial.print("[CLAP] 1st Clap pulse detected (Amplitude: ");
      Serial.print(peakToPeak);
      Serial.println("). Waiting for potential 2nd clap...");
      flashLED(80);
    } else if (clapCount == 2) {
      Serial.print("[CLAP] 2nd Clap pulse detected (Amplitude: ");
      Serial.print(peakToPeak);
      Serial.println(")");
      flashLED(80);
    }
  }

  // Resolve clap decisions based on timing window
  if (clapCount > 0) {
    // If second clap arrived within allowable double clap window
    if (clapCount >= 2) {
      Serial.println("[CLAP] >>> Double Clap Confirmed! (Action: previous_slide)");
      flashLED(250);
      sendEvent("clap", "previous_slide");
      clapCount = 0;
      lastClapEndTime = millis() + 150; // Extra guard dead-time after action
    }
    // If double clap window expired with only 1 clap registered
    else if ((now - firstClapTime) > DOUBLE_CLAP_WINDOW_MS) {
      Serial.println("[CLAP] >>> Single Clap Confirmed! (Action: next_slide)");
      flashLED(250);
      sendEvent("clap", "next_slide");
      clapCount = 0;
      lastClapEndTime = millis() + 150; // Extra guard dead-time after action
    }
  }
}

// ==========================================
// HTTP EVENT TRANSMITTER
// ==========================================
void sendEvent(const char* source, const char* action) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP ERROR] Cannot send event: WiFi not connected!");
    return;
  }

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(3000); // 3 seconds timeout

  // Build JSON payload: {"source": "button", "action": "next_slide"}
  String payload = "{\"source\":\"" + String(source) + "\",\"action\":\"" + String(action) + "\"}";

  Serial.print("[HTTP POST] Sending payload to ");
  Serial.print(SERVER_URL);
  Serial.print(" -> ");
  Serial.println(payload);

  int httpResponseCode = http.POST(payload);

  if (httpResponseCode > 0) {
    String response = http.getString();
    Serial.print("[HTTP SUCCESS] Response code: ");
    Serial.print(httpResponseCode);
    Serial.print(" | Body: ");
    Serial.println(response);
  } else {
    Serial.print("[HTTP ERROR] POST failed, error code: ");
    Serial.println(httpResponseCode);
  }

  http.end();
}

// ==========================================
// VISUAL STATUS LED HELPER
// ==========================================
void flashLED(int durationMs) {
  digitalWrite(STATUS_LED_PIN, HIGH);
  ledOffTime = millis() + durationMs;
}
