# PresentAI Remote 🎙️👏

A reliable, real-time presentation remote system powered by an **ESP32**, a **tactile push button**, and an **I2S MEMS microphone**. Control your slide transitions seamlessly with single/double button clicks or natural acoustic single/double hand claps.

Includes a dark-themed **React + TailwindCSS + Socket.IO** real-time presenter dashboard and an in-memory **Node.js Express** backend.

---

## 📸 Key Features

- **Button Control:**
  - **Single Press** ➔ Next Slide
  - **Double Press** ➔ Previous Slide
- **Acoustic Clap Detection (No ML):**
  - **Single Clap** ➔ Next Slide
  - **Double Clap** ➔ Previous Slide
  - Uses peak-to-peak amplitude thresholding with reverberation dead-time and multi-clap time windows to prevent false triggers.
- **Real-Time Web Dashboard:**
  - **Connection Status Card:** Live WebSocket status and ESP32 hardware presence indicator.
  - **Current Slide Card:** High-contrast slide display with manual presenter overrides.
  - **Presentation Timer Card:** Start, Stop, and Reset presentation timer synced in `HH:MM:SS`.
  - **Last Action Card:** Real-time indicator showing latest action (Next/Prev) and source (Button/Clap).
  - **Event Log Table:** Chronological history with Timestamp, Event Type, and Source.
  - **Virtual Hardware Simulator:** Built-in dashboard panel to test all gestures directly from the browser.
- **In-Memory Backend:** Zero database setup required.

---

## 📁 Project Folder Structure

```text
clap detection system/
├── backend/
│   ├── package.json               # Backend dependencies (express, cors, socket.io)
│   └── server.js                  # Express REST API, Socket.IO server & state manager
├── frontend/
│   ├── index.html                 # HTML shell
│   ├── package.json               # Frontend dependencies (React, Vite, TailwindCSS)
│   ├── postcss.config.js          # PostCSS configuration
│   ├── tailwind.config.js         # Custom dark theme configuration
│   ├── vite.config.js             # Vite bundler & reverse proxy config
│   └── src/
│       ├── App.jsx                # Main application state & Socket.IO listener
│       ├── index.css              # Global dark styles & animations
│       ├── main.jsx               # React DOM entry point
│       ├── components/
│       │   ├── Cards.jsx          # 4 Main Cards (Connection, Slide, Timer, Last Action)
│       │   ├── EventLog.jsx       # Real-time event log table with filters
│       │   ├── Header.jsx         # App navigation, live pills & quick controls
│       │   ├── SimulatorPanel.jsx # Interactive virtual remote for quick testing
│       │   └── WiringModal.jsx    # Pop-up wiring schematic & calibration guide
│       └── utils/
│           └── audioFeedback.js   # Zero-dependency Web Audio synthesizers (click/clap)
├── esp32/
│   ├── presentai_remote.ino       # Complete Arduino C++ sketch for ESP32
│   └── WIRING.md                  # Hardware schematics, ADC pin warnings & calibration
├── scripts/
│   └── test_remote_simulator.js   # CLI test script simulating button & clap events
├── package.json                   # Root convenience scripts
└── README.md                      # Complete system documentation
```

---

## 🔌 Hardware Wiring & Pinout

### Component Pin Connections

| Component | Component Pin | ESP32 Pin | Logic / Description |
| :--- | :--- | :--- | :--- |
| **Push Button** | Terminal 1 | **GPIO 18** | Input pull-up (`INPUT_PULLUP`), triggers `LOW` when pressed |
| **Push Button** | Terminal 2 | **GND** | Ground reference |
| **I2S Mic** | **VDD** | **3V3** | **3.3V only — 5V will damage the mic** |
| **I2S Mic** | **GND** | **GND** | Common ground reference |
| **I2S Mic** | **SCK** | **GPIO 26** | Bit clock |
| **I2S Mic** | **WS** | **GPIO 25** | Word select / LR clock |
| **I2S Mic** | **SD** | **GPIO 33** | Serial data out from mic |
| **I2S Mic** | **L/R** | **GND** | Selects the LEFT slot — do not leave floating |
| **Built-in LED** | On-board | **GPIO 2** | Flashes on startup, WiFi connect, and action triggers |

> [!IMPORTANT]
> **Why GPIO 26 / 25 / 33?**
> The mic is **digital (I2S)**, so the old ADC2-vs-Wi-Fi restriction does not apply. These pins were chosen to stay clear of the button (GPIO 18), the status LED (GPIO 2), and the boot strapping pins (0, 2, 12, 15).

### Visual Schematic

```text
               +-------------------------------------------+
               |             ESP32 DEV BOARD               |
               |                                           |
               |   [ 3V3 ] ---------------------+          |
               |                                | (VCC)    |
               |   [ GND ] ---------+           |          |
               |                    |           |          |
               |   [GPIO 18] ---+   |           |          |
               |                |   |           |          |
               |   [GPIO 26] ---|---|-------+   |          |
               |   [GPIO 25] ---|---|-------+   |          |
               |   [GPIO 33] ---|---|-------+   |          |
               +----------------|---|-------|---|----------+
                                |   |       |   |
                          +-----+---+--+    |   |
                          | Push Button|    |   |
                          | (Mom. NO)  |    |   |
                          +------------+    |   |
                                            |   |
                              +-------------+---+---------+
                              |    I2S MEMS Microphone    |
                              |     (INMP441 / SPH0645)   |
                              |                           |
                              | [SCK] [WS] [SD] [GND][VDD]|
                              |         [L/R] -> GND      |
                              +---------------------------+
```

---

## ⚡ Quick Start: Running Backend & Frontend

### 1. Install Dependencies

From the root directory:
```bash
# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
cd ..
```

### 2. Start the Backend Server

```bash
cd backend
npm start
```
*The backend starts on port `5000` and displays your local IP addresses (e.g., `http://192.168.0.54:5000/event`).*

### 3. Start the Frontend Dashboard

Open a second terminal window:
```bash
cd frontend
npm run dev
```
*Open your browser at **`http://localhost:3000`**.*

---

## 💻 ESP32 Firmware Setup & Upload

1. Open the [Arduino IDE](https://www.arduino.cc/en/software).
2. Install the **esp32 by Espressif Systems** board package:
   - Go to **File > Preferences** -> add to *Additional Board Manager URLs*:
     `https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json`
   - Go to **Tools > Board > Boards Manager**, search for `esp32`, and click **Install**.
3. Open [`esp32/presentai_remote.ino`](file:///home/kingsley-judewin/clap%20detection%20system/esp32/presentai_remote.ino).
4. Update your WiFi credentials and your computer's local IP address:
   ```cpp
   const char* WIFI_SSID     = "YOUR_WIFI_SSID";
   const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
   const char* SERVER_URL    = "http://192.168.0.54:5000/event"; // Your computer's IP
   ```
5. Select your board under **Tools > Board > ESP32 Arduino > ESP32 Dev Module** and select your USB port.
6. Click **Upload**.
7. Open **Tools > Serial Monitor** (set baud rate to `115200`). You will see:
   ```text
   [WIFI] Connecting to: YOUR_WIFI_SSID
   [WIFI] Connected successfully!
   [WIFI] ESP32 IP Address: 192.168.0.x
   [SYSTEM] Ready! Listening for button presses and claps...
   ```

---

## 🧪 Testing with the Built-In Simulators

You can test the entire workflow immediately even before flashing your ESP32!

### Option A: Using the In-Dashboard Virtual Remote
- Simply click any of the 4 buttons on the dashboard's top banner:
  - **Single Button Press** ➔ Increments slide
  - **Double Button Press** ➔ Decrements slide
  - **Single Clap** ➔ Increments slide
  - **Double Clap** ➔ Decrements slide

### Option B: Using the Command-Line Simulator Script
In a separate terminal, run:
```bash
# Test single button press
node scripts/test_remote_simulator.js single_button

# Test double button press
node scripts/test_remote_simulator.js double_button

# Test single clap
node scripts/test_remote_simulator.js single_clap

# Test double clap
node scripts/test_remote_simulator.js double_clap
```

---

## 📡 REST API & WebSocket Reference

### REST Endpoints

| Method | Route | Description | Example Payload / Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/status` | Complete system state | Returns slide, timer, last action, & events |
| `GET` | `/slides` | Current slide number | `{"currentSlide": 5}` |
| `POST` | `/event` | Trigger button or clap event | Body: `{"source":"button","action":"next_slide"}` |
| `POST` | `/timer/start` | Start presentation timer | `{"success":true,"message":"Presentation timer started"}` |
| `POST` | `/timer/stop` | Pause presentation timer | `{"success":true,"message":"Presentation timer stopped"}` |
| `POST` | `/timer/reset` | Reset timer to `00:00:00` | `{"success":true,"message":"Presentation timer reset"}` |
| `DELETE`| `/events` | Clear logged events | `{"success":true,"message":"Event logs cleared"}` |

### WebSocket Events (Socket.IO)

- `initial_state`: Sent immediately to newly connected web clients.
- `state_update`: Full synchronized state broadcasted on any mutation.
- `slide_change`: Emitted whenever current slide increments or decrements.
- `event_received`: Emitted when a new button or clap action is processed.
- `timer_tick`: Emitted every 1 second when the timer is active (`{ elapsedSeconds, formattedTime }`).
- `timer_status`: Emitted when timer starts, stops, or resets.
- `hardware_status`: Emitted when ESP32 status transitions (Active/Standby).

---

## 🎛️ Clap Sensitivity Calibration

1. In `presentai_remote.ino`, set:
   ```cpp
   const bool ENABLE_CALIBRATION_OUTPUT = true;
   ```
2. Upload to ESP32 and view the Serial Monitor at 115200 baud.
3. Compare the ambient reading to your clap:
   - Quiet room: `~100 - 250`
   - Hand clap: `~900 - 2500+`
4. Adjust `CLAP_THRESHOLD` (default is `800`).
   - If claps are not detected: lower to `600`.
   - If speech/coughing triggers slides: increase to `1000`.

---

## 🛡️ Architecture & Design Decisions

- **Acoustic Dead-Time Rejection:** After any clap spike, a dead-time of 180ms is enforced to reject the acoustic ringdown/echo of the same clap before looking for a second clap.
- **Microsecond Timing via `millis()`:** Both the button state machine (debouncing + double click) and the microphone state machine run non-blockingly inside `loop()`.
- **Local IP Auto-Discovery:** The Node.js server inspects local network interfaces on startup and in `/network-info`, giving the exact IP string to paste into `SERVER_URL`.
- **Audio Feedback Synthesis:** The dashboard includes an optional Web Audio synthesizer that creates realistic click and clap sounds when remote events trigger.
