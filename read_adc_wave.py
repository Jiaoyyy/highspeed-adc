#!/usr/bin/env python3
"""
Read burst ADC samples from the FPGA UART and plot each captured batch.

Expected FPGA frame format per sample:
    0x55, high_nibble_byte, low_byte

ADC reconstruction:
    adc = ((high_nibble_byte & 0x0F) << 8) | low_byte
"""

from __future__ import annotations

import argparse
import sys
import time


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Display highspeed_adc UART burst samples as a live waveform."
    )
    parser.add_argument(
        "-p",
        "--port",
        help="Serial port, for example COM3 on Windows or /dev/ttyUSB0 on Linux.",
    )
    parser.add_argument(
        "-b",
        "--baud",
        type=int,
        default=115200,
        help="Serial baud rate. Default: 115200.",
    )
    parser.add_argument(
        "-n",
        "--batch-size",
        type=int,
        default=4096,
        help="Samples per burst frame. Default: 4096.",
    )
    parser.add_argument(
        "--list-ports",
        action="store_true",
        help="List available serial ports and exit.",
    )
    parser.add_argument(
        "--no-validate",
        action="store_true",
        help="Do not require the high byte to be in 0x00..0x0F.",
    )
    return parser.parse_args()


def import_dependencies():
    try:
        import serial
        from serial.tools import list_ports
    except ImportError:
        print("Missing dependency: pyserial")
        print("Install it with: python -m pip install pyserial")
        raise SystemExit(1)

    try:
        import matplotlib.pyplot as plt
    except ImportError:
        print("Missing dependency: matplotlib")
        print("Install it with: python -m pip install matplotlib")
        raise SystemExit(1)

    return serial, list_ports, plt


def list_serial_ports(list_ports) -> None:
    ports = list(list_ports.comports())
    if not ports:
        print("No serial ports found.")
        return

    for port in ports:
        print(f"{port.device}\t{port.description}")


def read_one_sample(ser, validate_high_byte: bool) -> int:
    while True:
        header = ser.read(1)
        if not header:
            raise TimeoutError("Timed out waiting for frame header 0x55.")

        if header[0] != 0x55:
            continue

        payload = ser.read(2)
        if len(payload) != 2:
            raise TimeoutError("Timed out waiting for sample payload.")

        high, low = payload[0], payload[1]

        if validate_high_byte and high > 0x0F:
            # This 0x55 was probably a data byte, not a real frame header.
            continue

        return ((high & 0x0F) << 8) | low


def read_batch(ser, batch_size: int, validate_high_byte: bool) -> list[int]:
    samples: list[int] = []
    while len(samples) < batch_size:
        try:
            samples.append(read_one_sample(ser, validate_high_byte))
        except TimeoutError as exc:
            print(f"\r{exc} Retrying...", end="", flush=True)
    return samples


def main() -> int:
    args = parse_args()
    serial, list_ports, plt = import_dependencies()

    if args.list_ports:
        list_serial_ports(list_ports)
        return 0

    if not args.port:
        print("Please provide a serial port, for example:")
        print("  python read_adc_wave.py --port COM3")
        print("Use --list-ports to see available ports.")
        return 2

    validate_high_byte = not args.no_validate

    ser = serial.Serial(args.port, args.baud, timeout=1)
    ser.reset_input_buffer()

    x = list(range(args.batch_size))
    fig, ax = plt.subplots()
    (line,) = ax.plot(x, [0] * args.batch_size, linewidth=1)
    ax.set_title("Highspeed ADC Burst Waveform")
    ax.set_xlabel("Sample index")
    ax.set_ylabel("ADC code")
    ax.set_ylim(0, 4095)
    ax.grid(True, alpha=0.3)
    text = ax.text(0.01, 0.98, "", transform=ax.transAxes, va="top")

    plt.ion()
    plt.show(block=False)

    batch_index = 0
    print(f"Reading {args.batch_size} samples per batch from {args.port} @ {args.baud} baud.")
    print("Press Ctrl+C in this terminal to stop.")

    try:
        while plt.fignum_exists(fig.number):
            start = time.perf_counter()
            samples = read_batch(ser, args.batch_size, validate_high_byte)
            elapsed = time.perf_counter() - start
            batch_index += 1

            line.set_ydata(samples)
            ax.set_xlim(0, args.batch_size - 1)
            text.set_text(
                f"batch: {batch_index}\n"
                f"min: {min(samples)}  max: {max(samples)}\n"
                f"time: {elapsed:.3f} s"
            )
            fig.canvas.draw_idle()
            fig.canvas.flush_events()

            print(
                f"\rBatch {batch_index}: "
                f"min={min(samples):4d} max={max(samples):4d} "
                f"time={elapsed:.3f}s",
                end="",
                flush=True,
            )
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        ser.close()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
