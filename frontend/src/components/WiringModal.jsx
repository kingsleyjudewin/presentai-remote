import React from 'react';
import { 
  X, 
  Cpu, 
  Mic, 
  MousePointerClick, 
  Zap, 
  AlertTriangle, 
  CheckCircle2, 
  Sliders 
} from 'lucide-react';

export default function WiringModal({ isOpen, onClose, serverIps, serverPort }) {
  if (!isOpen) return null;

  const primaryIp = (serverIps && serverIps.length > 0) ? serverIps[0].address : 'YOUR_COMPUTER_IP';
  const serverUrl = `http://${primaryIp}:${serverPort || 5000}/event`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111624] border border-slate-700 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl p-6 sm:p-8">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Hardware Wiring & ESP32 Setup</h2>
              <p className="text-xs text-slate-400">Wiring instructions, pinouts, and quick calibration guide</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="space-y-6 mt-6 text-sm text-slate-300">
          
          {/* Section 1: Pinout Mapping Table */}
          <div>
            <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              Pin Connection Matrix
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-slate-400 font-mono uppercase">
                  <tr>
                    <th className="py-2.5 px-4">Component</th>
                    <th className="py-2.5 px-4">Component Pin</th>
                    <th className="py-2.5 px-4">ESP32 Pin</th>
                    <th className="py-2.5 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-sans">
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-semibold text-indigo-400">Push Button</td>
                    <td className="py-2.5 px-4">Terminal 1</td>
                    <td className="py-2.5 px-4 font-mono text-emerald-400">GPIO 18</td>
                    <td className="py-2.5 px-4 text-slate-400">Uses internal pull-up resistor</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-semibold text-indigo-400">Push Button</td>
                    <td className="py-2.5 px-4">Terminal 2</td>
                    <td className="py-2.5 px-4 font-mono text-slate-300">GND</td>
                    <td className="py-2.5 px-4 text-slate-400">Closes to ground when pressed</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-semibold text-cyan-400">Electret Mic</td>
                    <td className="py-2.5 px-4">VCC</td>
                    <td className="py-2.5 px-4 font-mono text-amber-400">3V3</td>
                    <td className="py-2.5 px-4 text-slate-400">Power supply (3.3V)</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-semibold text-cyan-400">Electret Mic</td>
                    <td className="py-2.5 px-4">GND</td>
                    <td className="py-2.5 px-4 font-mono text-slate-300">GND</td>
                    <td className="py-2.5 px-4 text-slate-400">Common ground</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-semibold text-cyan-400">Electret Mic</td>
                    <td className="py-2.5 px-4">OUT / AO</td>
                    <td className="py-2.5 px-4 font-mono text-emerald-400">GPIO 34</td>
                    <td className="py-2.5 px-4 text-slate-400">ADC1 pin (safe to read while WiFi is active!)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: Critical ESP32 ADC Warning */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <strong className="text-amber-300 font-semibold block">Important ESP32 Hardware Rule:</strong>
              <p className="text-slate-300 leading-relaxed">
                The ESP32 Wi-Fi driver uses <strong>ADC2</strong> channels internally. Therefore, analog input MUST connect to <strong>ADC1 (GPIO 32 to 39)</strong>. This firmware uses <strong>GPIO 34</strong> to guarantee 100% reliable analog microphone sampling without WiFi interference.
              </p>
            </div>
          </div>

          {/* Section 3: ASCII Breadboard Diagram */}
          <div>
            <h3 className="text-base font-semibold text-white mb-2">Wiring Diagram</h3>
            <pre className="bg-slate-900 border border-slate-800 rounded-xl p-4 font-mono text-xs text-indigo-300 overflow-x-auto leading-relaxed">
{` +---------------------------------------------------------+
 |                      ESP32 BOARD                        |
 |                                                         |
 |  [ 3V3 ] ------------------------+ (Mic VCC)            |
 |  [ GND ] -----------+------------| (Mic GND)            |
 |                     |            |                      |
 |  [GPIO 18] ----[Push Button]     |                      |
 |                     |            |                      |
 |  [ GND ] -----------+            |                      |
 |                                  |                      |
 |  [GPIO 34] (ADC1) ---------------+ (Mic Analog OUT)     |
 |                                                         |
 +---------------------------------------------------------+`}
            </pre>
          </div>

          {/* Section 4: Firmware Configuration in Arduino IDE */}
          <div>
            <h3 className="text-base font-semibold text-white mb-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Arduino IDE Setup
            </h3>
            <ol className="list-decimal list-inside space-y-2 text-xs text-slate-300 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
              <li>Open <code className="text-indigo-300 font-mono">esp32/presentai_remote.ino</code> in Arduino IDE.</li>
              <li>Under <strong>Tools &gt; Board</strong>, select <strong>ESP32 Dev Module</strong>.</li>
              <li>Update the configuration constants at top of the file:
                <div className="bg-slate-950 p-2.5 rounded-lg mt-1 font-mono text-indigo-300 text-[11px] select-all">
                  const char* WIFI_SSID = "Your_WiFi_Name";<br/>
                  const char* WIFI_PASSWORD = "Your_Password";<br/>
                  const char* SERVER_URL = "{serverUrl}";
                </div>
              </li>
              <li>Upload to your ESP32 board and open <strong>Serial Monitor at 115200 baud</strong>.</li>
            </ol>
          </div>

          {/* Section 5: Calibration Tips */}
          <div>
            <h3 className="text-base font-semibold text-white mb-2 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              Microphone Sensitivity Calibration
            </h3>
            <div className="text-xs text-slate-300 space-y-2 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
              <p>
                In <code className="text-indigo-300 font-mono">presentai_remote.ino</code>, set <code className="text-indigo-300 font-mono">ENABLE_CALIBRATION_OUTPUT = true</code> to monitor real-time acoustic amplitudes.
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-400">
                <li>Normal quiet room reading: <strong>100 - 300</strong></li>
                <li>Sharp hand clap reading: <strong>900 - 2500+</strong></li>
                <li>Default trigger threshold: <code className="text-amber-400 font-mono">CLAP_THRESHOLD = 800</code></li>
                <li>If claps are not registering, lower threshold to <code className="text-amber-400 font-mono">600</code>. If coughing/talking triggers slides, increase to <code className="text-amber-400 font-mono">1000</code>.</li>
              </ul>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs shadow-lg shadow-indigo-500/20 transition-all"
          >
            Got it, Close
          </button>
        </div>

      </div>
    </div>
  );
}
