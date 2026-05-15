"""
Simulate the virtual oscilloscope display for a 100 kHz, 1.93 Vpp sine wave.
Run:  python sim_screenshot.py
Saves: sim_screenshot.png
"""

import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.gridspec import GridSpec

# ── Signal parameters ──────────────────────────────────────────────────────
FS        = 65e6        # ADC sample rate
N         = 4096        # samples per batch
F_SIG     = 100e3       # 100 kHz
VPP       = 1.93        # V peak-to-peak
V_AMP     = VPP / 2     # 0.965 V amplitude
V_REF     = 2.0         # ADC full-scale range (±1 V → 2 V)
ADC_BITS  = 12
ADC_MAX   = 2**ADC_BITS - 1  # 4095

# ── Generate ADC samples ────────────────────────────────────────────────────
t    = np.arange(N) / FS
t_us = t * 1e6  # µs axis

rng     = np.random.default_rng(42)
noise   = rng.normal(0, 0.003, N)          # ~0.3% noise floor (realistic)
v_sig   = V_AMP * np.sin(2 * np.pi * F_SIG * t) + noise

adc = np.clip(np.round((v_sig + 1.0) / V_REF * ADC_MAX), 0, ADC_MAX).astype(np.int32)

# ── Measurements ────────────────────────────────────────────────────────────
adc_min  = int(adc.min())
adc_max  = int(adc.max())
adc_vpp  = adc_max - adc_min
adc_mean = float(adc.mean())

# Frequency via zero-crossing (median of rising crossings)
centered = adc.astype(np.float64) - adc_mean
rising   = np.where((centered[:-1] < 0) & (centered[1:] >= 0))[0]
if rising.size >= 2:
    period_samples = float(np.median(np.diff(rising)))
    freq_hz = FS / period_samples
    freq_str = f"{freq_hz/1e3:.3f} kHz"
else:
    freq_str = "--"

vpp_v    = adc_vpp / ADC_MAX * V_REF
min_v    = adc_min / ADC_MAX * V_REF - 1.0
max_v    = adc_max / ADC_MAX * V_REF - 1.0
mean_v   = adc_mean / ADC_MAX * V_REF - 1.0

# ── Figure layout ───────────────────────────────────────────────────────────
BG      = "#101317"
SIDE_BG = "#181f26"
BORDER  = "#2b3540"
TEXT    = "#e9eef4"
LABEL   = "#b6c2cf"
TEAL    = "#2dd4bf"
BLUE_BTN= "#2563eb"

fig = plt.figure(figsize=(14, 7.5), facecolor=BG)
gs  = GridSpec(1, 2, figure=fig, width_ratios=[2.5, 10],
               left=0.01, right=0.99, top=0.93, bottom=0.07, wspace=0)

ax_side = fig.add_subplot(gs[0])
ax_wave = fig.add_subplot(gs[1])

for ax in (ax_side, ax_wave):
    ax.set_facecolor(BG)
    for sp in ax.spines.values():
        sp.set_visible(False)

# ── Top bar ─────────────────────────────────────────────────────────────────
fig.text(0.015, 0.96, "Highspeed ADC Virtual Oscilloscope",
         color=TEXT, fontsize=14, fontweight="bold", va="center")
batch_info = (
    f"Batch 1 | 4096 samples | receive 1.067 s"
)
fig.text(0.99, 0.96, batch_info,
         color=LABEL, fontsize=10, va="center", ha="right")
fig.add_artist(plt.Line2D([0, 1], [0.925, 0.925],
               transform=fig.transFigure, color=BORDER, linewidth=1))

# ── Side panel ──────────────────────────────────────────────────────────────
ax_side.set_xlim(0, 1)
ax_side.set_ylim(0, 1)
ax_side.tick_params(left=False, bottom=False, labelleft=False, labelbottom=False)
ax_side.set_facecolor(SIDE_BG)
ax_side.add_patch(mpatches.FancyBboxPatch(
    (0, 0), 1, 1, boxstyle="square,pad=0",
    linewidth=1, edgecolor=BORDER, facecolor=SIDE_BG,
    transform=ax_side.transAxes, zorder=0))

def side_text(ax, y, label, value, value_color=TEXT, value_size=18):
    ax.text(0.08, y, label, color=LABEL, fontsize=10,
            va="center", transform=ax.transAxes)
    ax.text(0.95, y, value, color=value_color, fontsize=value_size,
            fontweight="bold", va="center", ha="right", transform=ax.transAxes)

# Serial group
ax_side.text(0.08, 0.94, "Serial", color="#93a4b7", fontsize=9,
             fontweight="bold", transform=ax_side.transAxes)
ax_side.add_patch(mpatches.FancyBboxPatch(
    (0.04, 0.86), 0.92, 0.085, boxstyle="round,pad=0.01",
    linewidth=1, edgecolor=BORDER, facecolor="#232c36",
    transform=ax_side.transAxes))
ax_side.text(0.5, 0.9, "COM4", color=TEXT, fontsize=10,
             ha="center", va="center", transform=ax_side.transAxes)
ax_side.add_patch(mpatches.FancyBboxPatch(
    (0.04, 0.775), 0.92, 0.07, boxstyle="round,pad=0.01",
    linewidth=1, edgecolor=BLUE_BTN, facecolor=BLUE_BTN,
    transform=ax_side.transAxes))
ax_side.text(0.5, 0.81, "Stop Capture", color="white", fontsize=10,
             ha="center", va="center", transform=ax_side.transAxes)

# Acquisition group
ax_side.text(0.08, 0.74, "Acquisition", color="#93a4b7", fontsize=9,
             fontweight="bold", transform=ax_side.transAxes)
side_text(ax_side, 0.695, "Samples", "4096", value_size=11)
side_text(ax_side, 0.655, "ADC clk", "65.000 MHz", value_size=11)

# Divider
ax_side.add_patch(plt.Rectangle((0.04, 0.630), 0.92, 0.001,
                  color=BORDER, transform=ax_side.transAxes))

# Measurements group
ax_side.text(0.08, 0.605, "Measurements", color="#93a4b7", fontsize=9,
             fontweight="bold", transform=ax_side.transAxes)

metrics = [
    ("Min",  f"{min_v:+.3f} V"),
    ("Max",  f"{max_v:+.3f} V"),
    ("Vpp",  f"{vpp_v:.3f} V"),
    ("Mean", f"{mean_v:+.3f} V"),
    ("Freq", freq_str),
]
ys = [0.555, 0.495, 0.435, 0.375, 0.315]
for (lbl, val), y in zip(metrics, ys):
    side_text(ax_side, y, lbl, val, value_color="white", value_size=14)

# Save CSV button
ax_side.add_patch(mpatches.FancyBboxPatch(
    (0.04, 0.06), 0.92, 0.07, boxstyle="round,pad=0.01",
    linewidth=1, edgecolor=BORDER, facecolor="#232c36",
    transform=ax_side.transAxes))
ax_side.text(0.5, 0.095, "Save CSV", color=TEXT, fontsize=10,
             ha="center", va="center", transform=ax_side.transAxes)

# Vertical border between side and wave
fig.add_artist(plt.Line2D(
    [ax_side.get_position().x1, ax_side.get_position().x1], [0, 1],
    transform=fig.transFigure, color=BORDER, linewidth=1))

# ── Waveform panel ──────────────────────────────────────────────────────────
ax_wave.set_facecolor("#0b1015")
ax_wave.set_xlim(t_us[0], t_us[-1])
ax_wave.set_ylim(-0.2, ADC_MAX + 200)

# Grid
ax_wave.grid(True, color="#1e2830", linewidth=0.6, linestyle="-")

# Plot waveform
ax_wave.plot(t_us, adc, color=TEAL, linewidth=1.2, antialiased=True)

# Axis labels
ax_wave.set_xlabel("Time (µs)", color=LABEL, fontsize=11)
ax_wave.set_ylabel("ADC code", color=LABEL, fontsize=11)
ax_wave.tick_params(colors=LABEL, labelsize=9)
for sp in ("bottom", "left"):
    ax_wave.spines[sp].set_visible(True)
    ax_wave.spines[sp].set_color(BORDER)

# Y-axis tick labels → voltage equivalent
yticks = np.arange(0, 4096, 512)
ylabels = [f"{int(v)}\n({v/ADC_MAX*V_REF-1:.2f}V)" for v in yticks]
ax_wave.set_yticks(yticks)
ax_wave.set_yticklabels(ylabels, fontsize=7, color=LABEL)

# Period markers (first 3 rising zero-crossings)
for i, rc in enumerate(rising[:7]):
    ax_wave.axvline(t_us[rc], color="#334155", linewidth=0.8, linestyle="--")

# Annotate one period
if rising.size >= 2:
    x0, x1 = t_us[rising[0]], t_us[rising[1]]
    mid = (x0 + x1) / 2
    ax_wave.annotate("", xy=(x1, 3900), xytext=(x0, 3900),
                     arrowprops=dict(arrowstyle="<->", color="#64748b", lw=1.2))
    ax_wave.text(mid, 3980, f"T = {(x1-x0):.2f} µs",
                 color="#64748b", fontsize=8, ha="center")

# ── Save ─────────────────────────────────────────────────────────────────────
out = "D:/vivado/highspeed_adc/sim_screenshot.png"
plt.savefig(out, dpi=150, bbox_inches="tight", facecolor=BG)
print(f"Saved → {out}")
plt.show()
