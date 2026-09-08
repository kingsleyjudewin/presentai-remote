# PresentAI Remote - Hardware Wiring & Pinout Guide

This document describes the circuit layout and hardware pin connections for the **PresentAI Remote** using an ESP32 microcontroller, push button, and an electret microphone module.

---

## 1. Bill of Materials (BOM)

| Component | Quantity | Purpose |
| :--- | :---: | :--- |
| **ESP32 Development Board** | 1 | Microcontroller (WiFi + Dual Core) |
| **I2S MEMS Microphone** | 1 | Digital sound sensing (INMP441 or SPH0645) |
| **Tactile Push Button** | 1 | Manual next/previous slide control |
| **Breadboard & Jumper Wires** | 1 set | Circuit prototyping |
| **Micro-USB / USB-C Cable** | 1 | Programming and power supply |

---

## 2. Complete Wiring Table

| Component | Component Pin | ESP32 Pin | Function / Description |
| :--- | :--- | :--- | :--- |
| **Push Button** | Terminal A | **GPIO 18** | Digital input with internal pull-up (`INPUT_PULLUP`) |
| **Push Button** | Terminal B | **GND** | Connects to ground when pressed (LOW active) |
| **I2S Mic** | **VDD** | **3V3** | Power supply — **3.3V only, 5V will damage the mic** |
| **I2S Mic** | **GND** | **GND** | Common ground reference |
| **I2S Mic** | **SCK** | **GPIO 26** | Bit clock (ESP32 drives this) |
| **I2S Mic** | **WS** | **GPIO 25** | Word select / LR clock |
| **I2S Mic** | **SD** | **GPIO 33** | Serial data out from mic into ESP32 |
| **I2S Mic** | **L/R** | **GND** | Selects the LEFT slot — must be tied, never left floating |
| **Built-in LED** | On-board | **GPIO 2** | Flashes on startup, WiFi connect, & detected actions |

---

## 3. Important Notes on the I2S Microphone

> [!WARNING]
> **Power the mic from 3V3 only.** An INMP441 is a 3.3V part; connecting VDD to 5V can
> destroy it permanently.

> [!IMPORTANT]
> **Tie L/R to GND.** Left floating, the mic may output on an unpredictable slot and the
> firmware will read silence. GND selects the **left** slot, which is what
> `presentai_remote.ino` configures (`I2S_STD_SLOT_LEFT`).

Because the mic is **digital**, the old ADC1-vs-ADC2 Wi-Fi conflict no longer applies —
I2S is unaffected by radio activity. GPIO 26/25/33 were chosen to avoid the button
(GPIO 18), the status LED (GPIO 2), and the boot strapping pins (0, 2, 12, 15).

---

## 4. Visual Breadboard Circuit Diagram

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

## 5. Control Gesture Guide

| Gesture | Hardware Event | Action Sent to Backend | Slide Result |
| :--- | :--- | :--- | :--- |
| **Single Press** | Button pressed & released once | `{"source":"button","action":"next_slide"}` | Slide increments (+1) |
| **Double Press** | Button clicked twice within 350ms | `{"source":"button","action":"previous_slide"}` | Slide decrements (-1) |
| **Single Clap** | 1 acoustic impulse above threshold | `{"source":"clap","action":"next_slide"}` | Slide increments (+1) |
| **Double Clap** | 2 acoustic impulses within 650ms | `{"source":"clap","action":"previous_slide"}` | Slide decrements (-1) |

---

## 6. Microphone Calibration & Sensitivity Tuning

1. In `presentai_remote.ino`, set:
   ```cpp
   const bool ENABLE_CALIBRATION_OUTPUT = true;
   ```
2. Upload the sketch and open the **Arduino Serial Monitor** (Baud rate: **115200**).
3. Observe the live peak amplitude values. Samples are scaled to a 16-bit-equivalent
   range (0 - 32767), so these numbers are independent of any analog gain setting:
   - **Quiet Room Baseline:** typically `50 - 400`
   - **Normal Conversation / Ambient:** typically `400 - 2000`
   - **Intentional Hand Clap:** spikes sharply to `5000 - 25000+`
4. Set `CLAP_THRESHOLD` accordingly (default is `4000`).
   - If claps are not caught: decrease it toward your observed clap peak.
   - If ambient room noise or speech triggers false claps: raise it.
   - A good rule: put it roughly midway between your loudest ambient reading and your
     typical clap peak.
5. Set `ENABLE_CALIBRATION_OUTPUT` back to `false` once tuned, to quiet the serial log.

> [!NOTE]
> The I2S mic has **no gain potentiometer** — sensitivity is fixed in hardware and tuned
> entirely through `CLAP_THRESHOLD`.
