#!/usr/bin/env python3
"""
Virtual oscilloscope for the highspeed_adc FPGA project.

UART sample protocol:
    0x55, high_nibble_byte, low_byte

ADC reconstruction:
    adc = ((high_nibble_byte & 0x0F) << 8) | low_byte
"""

from __future__ import annotations

import csv
import sys
import time
from pathlib import Path

import numpy as np
import pyqtgraph as pg
import serial
from serial.tools import list_ports
from PySide6 import QtCore, QtWidgets


class SimReader(QtCore.QThread):
    """Generates synthetic ADC batches for UI testing without real hardware."""

    batch_ready   = QtCore.Signal(object, float)
    status_changed = QtCore.Signal(str)
    error_occurred = QtCore.Signal(str)

    WAVEFORMS = ("Sine", "Square", "Triangle")

    def __init__(
        self,
        waveform: str,
        frequency_hz: float,
        vpp: float,
        sample_rate_hz: float,
        batch_size: int,
        parent: QtCore.QObject | None = None,
    ) -> None:
        super().__init__(parent)
        self.waveform      = waveform
        self.frequency_hz  = frequency_hz
        self.vpp           = vpp
        self.sample_rate_hz = sample_rate_hz
        self.batch_size    = batch_size
        self._running      = True

    def stop(self) -> None:
        self._running = False

    def run(self) -> None:
        self.status_changed.emit(
            f"[SIM] {self.waveform}  {self.frequency_hz/1e3:.3f} kHz  {self.vpp:.3f} Vpp"
        )
        rng         = np.random.default_rng()
        t           = np.arange(self.batch_size) / self.sample_rate_hz
        phase       = 0.0          # accumulate phase across batches
        V_REF       = 2.0
        ADC_MAX     = 4095
        amplitude   = self.vpp / 2.0

        while self._running:
            start = time.perf_counter()

            phi = 2 * np.pi * self.frequency_hz * t + phase

            if self.waveform == "Sine":
                v = amplitude * np.sin(phi)
            elif self.waveform == "Square":
                v = amplitude * np.sign(np.sin(phi))
            else:  # Triangle
                v = amplitude * (2 / np.pi) * np.arcsin(np.sin(phi))

            v += rng.normal(0, 0.004, self.batch_size)  # ~0.4% noise
            adc = np.clip(
                np.round((v + 1.0) / V_REF * ADC_MAX), 0, ADC_MAX
            ).astype(np.uint16)

            # advance phase for next batch (keeps waveform continuous)
            phase = float(phi[-1] + 2 * np.pi * self.frequency_hz / self.sample_rate_hz)

            elapsed = time.perf_counter() - start
            self.batch_ready.emit(adc, elapsed)

            # throttle to ~1 frame/s so the UI is readable
            remaining = 1.0 - elapsed
            if remaining > 0 and self._running:
                self.msleep(int(remaining * 1000))

        self.status_changed.emit("Simulation stopped")


class SerialReader(QtCore.QThread):
    batch_ready = QtCore.Signal(object, float)
    status_changed = QtCore.Signal(str)
    error_occurred = QtCore.Signal(str)

    def __init__(
        self,
        port: str,
        baudrate: int,
        batch_size: int,
        validate_high_byte: bool,
        parent: QtCore.QObject | None = None,
    ) -> None:
        super().__init__(parent)
        self.port = port
        self.baudrate = baudrate
        self.batch_size = batch_size
        self.validate_high_byte = validate_high_byte
        self._running = True

    def stop(self) -> None:
        self._running = False

    def run(self) -> None:
        try:
            ser = serial.Serial(self.port, self.baudrate, timeout=0.05)
        except serial.SerialException as exc:
            self.error_occurred.emit(f"Could not open {self.port}: {exc}")
            return

        self.status_changed.emit(f"Connected to {self.port} @ {self.baudrate} baud")
        ser.reset_input_buffer()

        samples: list[int] = []
        state = 0
        high = 0
        batch_start = time.perf_counter()

        try:
            while self._running:
                data = ser.read(4096)
                if not data:
                    continue

                for byte in data:
                    if state == 0:
                        if byte == 0x55:
                            state = 1
                    elif state == 1:
                        if self.validate_high_byte and byte > 0x0F:
                            state = 1 if byte == 0x55 else 0
                            continue
                        high = byte
                        state = 2
                    else:
                        adc = ((high & 0x0F) << 8) | byte
                        samples.append(adc)
                        state = 0

                        if len(samples) >= self.batch_size:
                            elapsed = time.perf_counter() - batch_start
                            self.batch_ready.emit(
                                np.asarray(samples[: self.batch_size], dtype=np.uint16),
                                elapsed,
                            )
                            samples = samples[self.batch_size :]
                            batch_start = time.perf_counter()
        except serial.SerialException as exc:
            self.error_occurred.emit(f"Serial read error: {exc}")
        finally:
            ser.close()
            self.status_changed.emit("Disconnected")


class MeasurementPanel(QtWidgets.QGroupBox):
    def __init__(self) -> None:
        super().__init__("Measurements")

        self.min_label = self._make_value("Min", "--")
        self.max_label = self._make_value("Max", "--")
        self.vpp_label = self._make_value("Vpp", "--")
        self.mean_label = self._make_value("Mean", "--")
        self.freq_label = self._make_value("Freq", "--")

        layout = QtWidgets.QGridLayout(self)
        layout.setHorizontalSpacing(12)
        layout.setVerticalSpacing(10)
        layout.addWidget(self.min_label[0], 0, 0)
        layout.addWidget(self.min_label[1], 0, 1)
        layout.addWidget(self.max_label[0], 1, 0)
        layout.addWidget(self.max_label[1], 1, 1)
        layout.addWidget(self.vpp_label[0], 2, 0)
        layout.addWidget(self.vpp_label[1], 2, 1)
        layout.addWidget(self.mean_label[0], 3, 0)
        layout.addWidget(self.mean_label[1], 3, 1)
        layout.addWidget(self.freq_label[0], 4, 0)
        layout.addWidget(self.freq_label[1], 4, 1)

    @staticmethod
    def _make_value(name: str, value: str) -> tuple[QtWidgets.QLabel, QtWidgets.QLabel]:
        name_label = QtWidgets.QLabel(name)
        value_label = QtWidgets.QLabel(value)
        value_label.setObjectName("metricValue")
        value_label.setAlignment(QtCore.Qt.AlignmentFlag.AlignRight)
        return name_label, value_label

    def update_values(
        self,
        samples: np.ndarray,
        sample_rate_hz: float,
        as_voltage: bool = False,
    ) -> None:
        if samples.size == 0:
            return

        freq = estimate_frequency(samples, sample_rate_hz)

        if as_voltage:
            V_REF, ADC_MAX = 2.0, 4095.0
            v = samples.astype(np.float64) / ADC_MAX * V_REF - 1.0
            v_min  = float(v.min())
            v_max  = float(v.max())
            v_mean = float(v.mean())
            v_vpp  = v_max - v_min
            self.min_label[1].setText(f"{v_min:+.3f} V")
            self.max_label[1].setText(f"{v_max:+.3f} V")
            self.vpp_label[1].setText(f"{v_vpp:.3f} V")
            self.mean_label[1].setText(f"{v_mean:+.3f} V")
        else:
            s_min  = int(samples.min())
            s_max  = int(samples.max())
            s_vpp  = s_max - s_min
            s_mean = float(samples.mean())
            self.min_label[1].setText(f"{s_min:d}")
            self.max_label[1].setText(f"{s_max:d}")
            self.vpp_label[1].setText(f"{s_vpp:d}")
            self.mean_label[1].setText(f"{s_mean:.1f}")

        self.freq_label[1].setText(format_frequency(freq))


class MainWindow(QtWidgets.QMainWindow):
    def __init__(self) -> None:
        super().__init__()

        self.setWindowTitle("Highspeed ADC Virtual Oscilloscope")
        self.resize(1280, 760)

        self.reader: SerialReader | None = None
        self.latest_samples: np.ndarray | None = None
        self.batch_count = 0

        self.port_combo = QtWidgets.QComboBox()
        self.refresh_button = QtWidgets.QPushButton("Refresh")
        self.baud_combo = QtWidgets.QComboBox()
        self.batch_spin = QtWidgets.QSpinBox()
        self.sample_rate_spin = QtWidgets.QDoubleSpinBox()
        self.validate_check = QtWidgets.QCheckBox("Validate high byte")
        self.voltage_check  = QtWidgets.QCheckBox("Show as Voltage (V)")
        self.start_button = QtWidgets.QPushButton("Start Capture")
        self.start_button.setObjectName("startButton")

        # ── Simulation controls ──────────────────────────────────────────
        self.sim_wave_combo = QtWidgets.QComboBox()
        self.sim_freq_spin  = QtWidgets.QDoubleSpinBox()
        self.sim_vpp_spin   = QtWidgets.QDoubleSpinBox()
        self.sim_button     = QtWidgets.QPushButton("Start Simulation")
        self.sim_button.setObjectName("simButton")
        self.save_button = QtWidgets.QPushButton("Save CSV")
        self.status_label = QtWidgets.QLabel("Ready")
        self.measurements = MeasurementPanel()

        self.plot = pg.PlotWidget()
        self.curve = self.plot.plot([], [], pen=pg.mkPen("#2dd4bf", width=2))

        self._build_ui()
        self._connect_signals()
        self.refresh_ports()

    def _build_ui(self) -> None:
        pg.setConfigOptions(antialias=True)
        self.plot.setBackground("#0b1015")
        self.plot.showGrid(x=True, y=True, alpha=0.25)
        self.plot.setLabel("left", "ADC code")
        self.plot.setLabel("bottom", "Time", units="us")
        self.plot.setYRange(0, 4095)

        for baud in ["115200", "230400", "460800", "921600", "1000000", "2000000"]:
            self.baud_combo.addItem(baud)
        self.baud_combo.setEditable(True)

        self.batch_spin.setRange(16, 1_000_000)
        self.batch_spin.setValue(4096)
        self.batch_spin.setSingleStep(256)

        self.sample_rate_spin.setRange(0.001, 1000.0)
        self.sample_rate_spin.setDecimals(3)
        self.sample_rate_spin.setValue(65.0)
        self.sample_rate_spin.setSuffix(" MHz")

        self.validate_check.setChecked(True)
        self.voltage_check.setChecked(False)
        self.save_button.setEnabled(False)

        for w in SimReader.WAVEFORMS:
            self.sim_wave_combo.addItem(w)
        self.sim_freq_spin.setRange(0.001, 32500.0)
        self.sim_freq_spin.setDecimals(3)
        self.sim_freq_spin.setValue(100.0)
        self.sim_freq_spin.setSuffix(" kHz")
        self.sim_vpp_spin.setRange(0.01, 2.0)
        self.sim_vpp_spin.setDecimals(3)
        self.sim_vpp_spin.setValue(1.93)
        self.sim_vpp_spin.setSuffix(" V")

        side = QtWidgets.QWidget()
        side.setObjectName("sidePanel")
        side_layout = QtWidgets.QVBoxLayout(side)
        side_layout.setContentsMargins(18, 18, 18, 18)
        side_layout.setSpacing(14)

        side_layout.addWidget(self._make_serial_group())
        side_layout.addWidget(self._make_acquisition_group())
        side_layout.addWidget(self._make_sim_group())
        side_layout.addWidget(self.measurements)
        side_layout.addStretch(1)
        side_layout.addWidget(self.save_button)

        top_bar = QtWidgets.QWidget()
        top_bar.setObjectName("topBar")
        top_layout = QtWidgets.QHBoxLayout(top_bar)
        top_layout.setContentsMargins(20, 10, 20, 10)
        title = QtWidgets.QLabel("Highspeed ADC Virtual Oscilloscope")
        title.setObjectName("titleLabel")
        top_layout.addWidget(title)
        top_layout.addStretch(1)
        top_layout.addWidget(self.status_label)

        center = QtWidgets.QWidget()
        main_layout = QtWidgets.QGridLayout(center)
        main_layout.setContentsMargins(0, 0, 0, 0)
        main_layout.setSpacing(0)
        main_layout.addWidget(top_bar, 0, 0, 1, 2)
        main_layout.addWidget(side, 1, 0)
        main_layout.addWidget(self.plot, 1, 1)
        main_layout.setColumnStretch(0, 0)
        main_layout.setColumnStretch(1, 1)
        main_layout.setRowStretch(1, 1)

        self.setCentralWidget(center)
        self.setStyleSheet(APP_STYLE)

    def _make_serial_group(self) -> QtWidgets.QGroupBox:
        group = QtWidgets.QGroupBox("Serial")
        layout = QtWidgets.QGridLayout(group)
        layout.addWidget(QtWidgets.QLabel("Port"), 0, 0)
        layout.addWidget(self.port_combo, 0, 1)
        layout.addWidget(self.refresh_button, 1, 0, 1, 2)
        layout.addWidget(QtWidgets.QLabel("Baud"), 2, 0)
        layout.addWidget(self.baud_combo, 2, 1)
        layout.addWidget(self.start_button, 3, 0, 1, 2)
        return group

    def _make_acquisition_group(self) -> QtWidgets.QGroupBox:
        group = QtWidgets.QGroupBox("Acquisition")
        layout = QtWidgets.QGridLayout(group)
        layout.addWidget(QtWidgets.QLabel("Samples"), 0, 0)
        layout.addWidget(self.batch_spin, 0, 1)
        layout.addWidget(QtWidgets.QLabel("ADC clk"), 1, 0)
        layout.addWidget(self.sample_rate_spin, 1, 1)
        layout.addWidget(self.validate_check, 2, 0, 1, 2)
        layout.addWidget(self.voltage_check,  3, 0, 1, 2)
        return group

    def _make_sim_group(self) -> QtWidgets.QGroupBox:
        group = QtWidgets.QGroupBox("Simulation")
        layout = QtWidgets.QGridLayout(group)
        layout.addWidget(QtWidgets.QLabel("Waveform"), 0, 0)
        layout.addWidget(self.sim_wave_combo, 0, 1)
        layout.addWidget(QtWidgets.QLabel("Frequency"), 1, 0)
        layout.addWidget(self.sim_freq_spin, 1, 1)
        layout.addWidget(QtWidgets.QLabel("Vpp"), 2, 0)
        layout.addWidget(self.sim_vpp_spin, 2, 1)
        layout.addWidget(self.sim_button, 3, 0, 1, 2)
        return group

    def _connect_signals(self) -> None:
        self.refresh_button.clicked.connect(self.refresh_ports)
        self.start_button.clicked.connect(self.toggle_capture)
        self.sim_button.clicked.connect(self.toggle_sim)
        self.save_button.clicked.connect(self.save_csv)
        self.voltage_check.stateChanged.connect(self._apply_voltage_mode)

    def refresh_ports(self) -> None:
        current = self.port_combo.currentText()
        self.port_combo.clear()

        ports = list(list_ports.comports())
        for port in ports:
            self.port_combo.addItem(port.device, port.description)

        if current:
            index = self.port_combo.findText(current)
            if index >= 0:
                self.port_combo.setCurrentIndex(index)

        if not ports:
            self.status_label.setText("No serial ports found")
        else:
            self.status_label.setText(f"{len(ports)} serial port(s) found")

    def toggle_capture(self) -> None:
        if self.reader is None:
            self.start_capture()
        else:
            self.stop_capture()

    def start_capture(self) -> None:
        port = self.port_combo.currentText().strip()
        if not port:
            QtWidgets.QMessageBox.warning(self, "No port", "Please select a serial port.")
            return

        try:
            baudrate = int(self.baud_combo.currentText())
        except ValueError:
            QtWidgets.QMessageBox.warning(self, "Invalid baud", "Baud rate must be an integer.")
            return

        self.batch_count = 0
        self.reader = SerialReader(
            port=port,
            baudrate=baudrate,
            batch_size=self.batch_spin.value(),
            validate_high_byte=self.validate_check.isChecked(),
        )
        self.reader.batch_ready.connect(self.on_batch_ready)
        self.reader.status_changed.connect(self.status_label.setText)
        self.reader.error_occurred.connect(self.on_error)
        self.reader.finished.connect(self.on_reader_finished)
        self.reader.start()

        self.start_button.setText("Stop Capture")
        self._set_controls_enabled(False)
        self.status_label.setText("Connecting...")

    def stop_capture(self) -> None:
        if self.reader is not None:
            self.reader.stop()
            self.reader.wait(1000)
        self.on_reader_finished()

    def toggle_sim(self) -> None:
        if self.reader is None:
            self.start_sim()
        else:
            self.stop_capture()

    def start_sim(self) -> None:
        self.batch_count = 0
        self.reader = SimReader(
            waveform=self.sim_wave_combo.currentText(),
            frequency_hz=self.sim_freq_spin.value() * 1_000.0,
            vpp=self.sim_vpp_spin.value(),
            sample_rate_hz=self.sample_rate_spin.value() * 1_000_000.0,
            batch_size=self.batch_spin.value(),
        )
        self.reader.batch_ready.connect(self.on_batch_ready)
        self.reader.status_changed.connect(self.status_label.setText)
        self.reader.error_occurred.connect(self.on_error)
        self.reader.finished.connect(self.on_reader_finished)
        self.reader.start()
        self.sim_button.setText("Stop Simulation")
        self.sim_button.setObjectName("stopSimButton")
        self.sim_button.setStyle(self.sim_button.style())
        self._set_controls_enabled(False)

    # ── voltage conversion helpers ───────────────────────────────────────────
    _V_REF   = 2.0
    _ADC_MAX = 4095.0

    def _to_voltage(self, samples: np.ndarray) -> np.ndarray:
        return samples.astype(np.float64) / self._ADC_MAX * self._V_REF - 1.0

    def _apply_voltage_mode(self) -> None:
        if self.voltage_check.isChecked():
            self.plot.setLabel("left", "Voltage", units="V")
            self.plot.setYRange(-1.1, 1.1)
        else:
            self.plot.setLabel("left", "ADC code")
            self.plot.setYRange(0, 4095)
        # redraw last frame immediately so axis doesn't stay stale
        if self.latest_samples is not None:
            self._redraw(self.latest_samples)

    def _redraw(self, samples: np.ndarray) -> None:
        sample_rate_hz = self.sample_rate_spin.value() * 1_000_000.0
        x_us = np.arange(samples.size, dtype=np.float64) / sample_rate_hz * 1_000_000.0
        if self.voltage_check.isChecked():
            y = self._to_voltage(samples)
        else:
            y = samples.astype(np.float64)
        self.curve.setData(x_us, y)
        self.plot.setXRange(float(x_us[0]), float(x_us[-1]), padding=0)
        self.measurements.update_values(samples, sample_rate_hz,
                                        as_voltage=self.voltage_check.isChecked())

    @QtCore.Slot(object, float)
    def on_batch_ready(self, samples: np.ndarray, elapsed: float) -> None:
        self.latest_samples = samples
        self.batch_count += 1
        self._redraw(samples)
        self.save_button.setEnabled(True)
        self.status_label.setText(
            f"Batch {self.batch_count} | {samples.size} samples | receive {elapsed:.3f} s"
        )

    @QtCore.Slot(str)
    def on_error(self, message: str) -> None:
        QtWidgets.QMessageBox.critical(self, "Serial error", message)
        self.status_label.setText(message)
        self.stop_capture()

    @QtCore.Slot()
    def on_reader_finished(self) -> None:
        self.reader = None
        self.start_button.setText("Start Capture")
        self.sim_button.setText("Start Simulation")
        self.sim_button.setObjectName("simButton")
        self.sim_button.setStyle(self.sim_button.style())
        self._set_controls_enabled(True)

    def _set_controls_enabled(self, enabled: bool) -> None:
        self.port_combo.setEnabled(enabled)
        self.refresh_button.setEnabled(enabled)
        self.baud_combo.setEnabled(enabled)
        self.batch_spin.setEnabled(enabled)
        self.validate_check.setEnabled(enabled)
        self.sim_wave_combo.setEnabled(enabled)
        self.sim_freq_spin.setEnabled(enabled)
        self.sim_vpp_spin.setEnabled(enabled)

    def save_csv(self) -> None:
        if self.latest_samples is None:
            return

        filename, _ = QtWidgets.QFileDialog.getSaveFileName(
            self,
            "Save waveform",
            str(Path.cwd() / "adc_waveform.csv"),
            "CSV files (*.csv)",
        )
        if not filename:
            return

        sample_rate_hz = self.sample_rate_spin.value() * 1_000_000.0
        with open(filename, "w", newline="", encoding="utf-8") as fp:
            writer = csv.writer(fp)
            writer.writerow(["index", "time_us", "adc_code"])
            for index, value in enumerate(self.latest_samples):
                time_us = index / sample_rate_hz * 1_000_000.0
                writer.writerow([index, f"{time_us:.9f}", int(value)])

        self.status_label.setText(f"Saved {filename}")

    def closeEvent(self, event) -> None:  # noqa: N802
        self.stop_capture()
        event.accept()


def estimate_frequency(samples: np.ndarray, sample_rate_hz: float) -> float | None:
    if samples.size < 4:
        return None

    centered = samples.astype(np.float64) - float(samples.mean())
    rising = np.where((centered[:-1] < 0.0) & (centered[1:] >= 0.0))[0]
    if rising.size < 2:
        return None

    periods = np.diff(rising)
    periods = periods[periods > 0]
    if periods.size == 0:
        return None

    period_samples = float(np.mean(periods))
    return sample_rate_hz / period_samples


def format_frequency(freq_hz: float | None) -> str:
    if freq_hz is None or not np.isfinite(freq_hz):
        return "--"
    if freq_hz >= 1_000_000:
        return f"{freq_hz / 1_000_000:.3f} MHz"
    if freq_hz >= 1_000:
        return f"{freq_hz / 1_000:.3f} kHz"
    return f"{freq_hz:.2f} Hz"


APP_STYLE = """
QMainWindow, QWidget {
    background: #101317;
    color: #e9eef4;
    font-family: Segoe UI, Microsoft YaHei, Arial;
    font-size: 13px;
}
#topBar {
    background: #171c22;
    border-bottom: 1px solid #2b3540;
}
#titleLabel {
    font-size: 22px;
    font-weight: 600;
}
#sidePanel {
    background: #181f26;
    border-right: 1px solid #2b3540;
    min-width: 260px;
    max-width: 300px;
}
QGroupBox {
    border: 1px solid #2b3540;
    border-radius: 8px;
    margin-top: 12px;
    padding-top: 14px;
    color: #93a4b7;
}
QGroupBox::title {
    subcontrol-origin: margin;
    left: 10px;
    padding: 0 4px;
}
QLabel {
    color: #b6c2cf;
}
#metricValue {
    color: #ffffff;
    font-size: 18px;
    font-weight: 600;
}
QComboBox, QSpinBox, QDoubleSpinBox {
    background: #232c36;
    border: 1px solid #3a4653;
    border-radius: 5px;
    padding: 5px 8px;
    color: #e9eef4;
}
QPushButton {
    background: #232c36;
    border: 1px solid #3a4653;
    border-radius: 5px;
    padding: 8px 10px;
    color: #e9eef4;
}
QPushButton:hover {
    background: #2c3744;
}
QPushButton:pressed {
    background: #1f2933;
}
QPushButton#startButton {
    background: #2563eb;
    border-color: #2563eb;
}
QPushButton#simButton {
    background: #16a34a;
    border-color: #16a34a;
}
QPushButton#stopSimButton {
    background: #b45309;
    border-color: #b45309;
}
QCheckBox {
    color: #b6c2cf;
}
"""


def main() -> int:
    app = QtWidgets.QApplication(sys.argv)
    window = MainWindow()
    window.show()
    return app.exec()


if __name__ == "__main__":
    raise SystemExit(main())
