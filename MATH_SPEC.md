# NSWC-11 Mathematical Specification

**Source Documents (Read Visually):**
- `reference_docs/nswc11_ch3_seals.pdf.pdf` — Chapter 3: Seals and Gaskets (Revision G, pp. 3-1 to 3-39)
- `reference_docs/nswc11_ch4_springs.pdf.pdf` — Chapter 4: Springs (Revision E, pp. 4-1 to 4-41; p. 43 of PDF is Ch. 5 title page)
- `reference_docs/nswc11_ch7_bearings.pdf.pdf` — Chapter 7: Bearings (Revision D, pp. 7-1 to 7-20)
- `reference_docs/nswc11_ch8_gears.pdf.pdf` — Chapter 8: Gears and Splines (Revision A, pp. 8-1 to 8-20)

> **Worked Textbook Examples:** None of the four attached NSWC-11 PDFs contain worked numerical textbook examples or final numerical answers. (Chapter 7, p. 7-8 mentions an illustrative comparison—400,000 hours in a direct-drive motor vs. 40,000 hours in a belt drive or pillow block—without input parameters or calculation steps.)

---

## Strict Engineering Integrity Note (Rolling-Element Bearings & Fatigue Life)

> **CRITICAL:** The **ISO 281:2007 $L_{10}$ rating life** (and the Lundberg–Palmgren $L_{10}$ rating used in NSWC-11 Chapter 7) is a **statistical rolling-contact fatigue life at 90% survival probability** (i.e., 10% cumulative failure probability due to subsurface fatigue), **NOT** a constant-failure-rate Mean Time Between Failures ($\text{MTBF} = 1/\lambda$) and **NOT** a full Weibull reliability model ($\beta, \eta$).
>
> - Rolling-contact fatigue is inherently wear-out / increasing-hazard-rate behavior ($\beta > 1$), whereas constant failure rate $\lambda$ assumes an exponential distribution ($\beta = 1$).
> - As NSWC-11 Chapter 7 itself notes (p. 7-8), fewer than 10% of bearings in service last long enough to fail by normal fatigue; most fail earlier due to static overload, wear, corrosion, lubricant failure, contamination, or overheating.
> - NSWC-11 converts $L_{10}$ to a constant-rate-style $\lambda_{BE}$ (and suggests using $L_{50}$ via $C_R = 0.29$ on p. 7-10 for compatibility with MTBF-based assembly sums; similarly Ch. 4 p. 4-5 notes multiplying $S_{10}$ cycles by $4.55$ to approximate average life). Treat resulting $\lambda_{BE}$ values strictly as empirical handbook reliability-allocation approximations, **never** as exact constant-hazard MTBF or full Weibull life predictions.

---

## Chapter 3: Seals and Gaskets (Revision G)

### 3.1 Fundamental Leakage & Conductance Equations (Supporting)

- **Empirical Failure Rate Ratio (Eq. 3-1, p. 3-6):**
  $$\lambda_{SE} = \lambda_{SE,B} \left(\frac{Q_a}{Q_f}\right)$$
  - $\lambda_{SE}$: Failure rate of gasket or seal considering operating environment ($\text{failures} / 10^6\text{ hr}$)
  - $\lambda_{SE,B}$: Base failure rate due to random cuts, installation errors, etc. ($\text{failures} / 10^6\text{ hr}$)
  - $Q_a$: Actual leakage rate ($\text{in}^3/\text{min}$)
  - $Q_f$: Allowable leakage rate under conditions of usage ($\text{in}^3/\text{min}$)

- **Circular Seal Laminar Leakage (Eq. 3-2, p. 3-6):**
  $$Q_a = \left(\frac{\pi (P_1^2 - P_2^2)}{25\,\nu_a P_2}\right)\left(\frac{r_o + r_i}{r_o - r_i}\right) H^3$$
  - $P_1$: System or upstream pressure ($\text{lbs/in}^2$)
  - $P_2$: Standard atmospheric pressure or downstream pressure ($\text{lbs/in}^2$), $P_2 > 0$
  - $\nu_a$: Absolute fluid viscosity ($\text{lb-min/in}^2$; i.e., $\text{lbf}\cdot\text{min/in}^2$)
  - $r_i$: Inside radius of circular interface ($\text{in}$)
  - $r_o$: Outside radius of circular interface ($\text{in}$), $r_o > r_i$
  - $H$: Conductance parameter ($\text{in}$)

- **Flat Seal / Gasket Laminar Leakage (Eq. 3-3, p. 3-7):**
  $$Q_a = \left(\frac{\pi L (P_1^2 - P_2^2)}{12\,\nu_a w P_2}\right) H^3$$
  - $w$: Width of non-circular flat seals ($\text{in}$), $w > 0$
  - $L$: Contact length ($\text{in}$)

- **Conductance Parameter (Eq. 3-4, p. 3-7):**
  $$H = 0.23 \left(\frac{M}{C}\right)^{1.5} \cdot f^{2/3}$$
  - $M$: Meyer hardness (or Young's modulus for rubber/resilient materials) ($\text{lbs/in}^2$)
  - $C$: Contact stress ($\text{lbs/in}^2$)
  - $f$: Surface finish ($\text{in}$ in Eq. 3-4; note Figures 3.15 & 3.17 express $f$ in $\mu\text{in RMS}$)

- **Combined Empirical Equations (Eq. 3-5, 3-6, p. 3-8):**
  $$\lambda_{SE} = \lambda_{SE,B} \left[\frac{K_1 (P_1^2 - P_2^2) H^3}{Q_f \nu_a P_2}\right] \cdot \left[\frac{r_o + r_i}{r_o - r_i}\right] \quad \text{(circular, Eq. 3-5)}$$
  $$\lambda_{SE} = \lambda_{SE,B} \left[\frac{K_2 (P_1^2 - P_2^2) L H^3}{Q_f \nu_a w P_2}\right] \quad \text{(flat, Eq. 3-6)}$$
  - `[VERIFY]` $K_1$ and $K_2$ are described only as "empirically derived constants" with no numerical values published; they are absorbed into the normalized C-factor model below.

- **IRHD / Young's Modulus & Contact Stress (Eq. 3-8, 3-9, 3-10, pp. 3-11 to 3-14):**
  $$\frac{F_1}{M_p} = 1.90\, R_p^2 \left(\frac{P_D}{R_p}\right)^{1.35} \quad \text{(Eq. 3-8)}$$
  - $F_1$: Indenting force ($\text{lbf}$; standard IRHD tester: $1.243\text{ lbf}$). `[VERIFY]` Subscript printed as $F_1$ in Eq. 3-8 and "Where:" list, and $M_P$/$R_P$ capitalization varies between equation and legend.
  - $M_p$: Young's modulus ($\text{lbs/in}^2$); Figure 3.4 maps Shore A / IRHD ($30\text{–}90^\circ$) to Young's modulus ($\sim 200\text{–}3100\text{ lbs/in}^2$).
  - $R_p$: Radius of ball ($\text{in}$; standard IRHD tester: $0.047\text{ in}$)
  - $P_D$: Penetration ($\text{in}$; Figure 3.3 plots IRHD $30\text{–}90^\circ$ vs. plunger movement $0.070\text{–}0.008\text{ in}$)
  $$C = \frac{F_C}{A_{SC}} \quad \text{(Eq. 3-9)}$$
  $$C = \frac{F_C - P_1 \pi r_i^2 - (P_1 - P_2)\left(\frac{r_o + r_i}{2}\right)(r_o - r_i)}{\pi (r_o^2 - r_i^2)} \quad \text{(Eq. 3-10)}$$
  - $F_C$: Force compressing seals ($\text{lb}$); $A_{SC}$: Area of seal contact ($\text{in}^2$).
  - `[VERIFY]` Text on p. 3-14 states: *"For most seals, the force compressing the seal $F_C$ is normally two and one-half times the Young's modulus for the material."* This is dimensionally inconsistent ($\text{lb}$ vs. $\text{lbs/in}^2$); likely intended as $2.5 \times M_p \times A_{SC}$ (or contact stress $C \approx 2.5 M_p$, though note $M/C = 0.4$ in Fig. 3.14 gives $C_H \approx 0.25$).

---

### 3.2 Model 1: Gaskets and Static Seals (Section 3.2.3, Eq. 3-7)

$$\lambda_{SE} = \lambda_{SE,B} \cdot C_P \cdot C_Q \cdot C_{DL} \cdot C_H \cdot C_F \cdot C_V \cdot C_T \cdot C_N \qquad \text{(Eq. 3-7, p. 3-8)}$$

- **Base Failure Rate:** $\lambda_{SE,B} = 2.4\text{ failures}/10^6\text{ hr}$
- **Output Units:** $\text{failures}/10^6\text{ hr}$
- `[VERIFY]` Symbol notation in PDF: Eq. (3-7) and p. 3-9 write $C_V$ and $C_F$, whereas Table 3-3 writes $C_\nu$ and Figure 3.15 formula writes $C_f$.

#### Multiplying Factors for Static Seals & Gaskets

| Factor | Equation / Lookup | Inputs & Units | Chart / Valid Range & Limits |
| :--- | :--- | :--- | :--- |
| **$C_P$** (Fluid Pressure, Fig. 3.10, p. 3-29) | $C_P = 0.25$ for $P_S \le 1500$<br>$C_P = \left(\frac{P_S}{3000}\right)^2$ for $P_S > 1500$ | $P_S = P_1 - P_2$ ($\text{lbs/in}^2$) | Plotted for $0 \le P_S \le 10{,}000\text{ lbs/in}^2$ ($C_P = 0.25$ to $11.11$). Discontinuous/flat below $1500$ ($1500/3000)^2 = 0.25$, so continuous at $P_S=1500$. |
| **$C_Q$** (Allowable Leakage, Fig. 3.11, p. 3-30) | $C_Q = \frac{0.055}{Q_f}$ for $Q_f > 0.03$<br>$C_Q = 4.2 - 79\, Q_f$ for $Q_f \le 0.03$ | $Q_f$: Allowable leakage ($\text{in}^3/\text{min}$) | Plotted for $0.01 \le Q_f \le 0.15\text{ in}^3/\text{min}$. `[VERIFY]` At $Q_f = 0.03$: $0.055/0.03 = 1.833$ vs. $4.2 - 79(0.03) = 1.830$. Zero-leakage ($Q_f = 0$) gives $C_Q = 4.2$ analytically, though curve stops at $0.01$. |
| **$C_{DL}$** (Seal Size, Figs. 3.12 & 3.13, pp. 3-31–3-32) | **Circular seal (Fig. 3.12):** $C_{DL} = 1.1\, D_{SL} + 0.32$<br>**Flat gasket (Fig. 3.13):** $C_{DL} = 0.45\left(\frac{L}{w}\right) + 0.32$ | $D_{SL}$: Seal inner diameter ($\text{in}$)<br>$L$: Total linear length of gasket ($\text{in}$)<br>$w$: Minimum width of gasket ($\text{in}$) | Fig. 3.12 plotted $0.5 \le D_{SL} \le 10.0\text{ in}$.<br>Fig. 3.13 plotted $2.0 \le L/w \le 24.0$. |
| **$C_H$** (Hardness / Contact Stress, Fig. 3.14, p. 3-33) | $C_H = \left(\frac{M/C}{0.55}\right)^{4.3}$ | $M$: Meyer hardness ($\text{lbs/in}^2$)<br>$C$: Contact pressure ($\text{lbs/in}^2$) | Plotted for $0.2 \le M/C \le 1.4$. Note: Metal-to-metal mating generally requires seating stress $2\text{–}3\times$ yield strength of softer material (p. 3-13). |
| **$C_F$ / $C_f$** (Surface Finish — Static, Fig. 3.15, p. 3-34) | $C_f = 0.25$ for $f \le 15$<br>$C_f = \frac{f^{1.65}}{353}$ for $f > 15$ | $f$: Surface finish ($\mu\text{in RMS}$) | Plotted for $5 \le f \le 125\ \mu\text{in RMS}$. Typical gland finishes (p. 3-12): $32\ \mu\text{in}$ (elastomer), $16\ \mu\text{in}$ (plastic), $8\ \mu\text{in}$ (metal). |
| **$C_V$ / $C_\nu$** (Fluid Viscosity, Table 3-3, p. 3-37) | $C_\nu = \frac{\nu_o}{\nu}$ where $\nu_o = 2 \times 10^{-8}\text{ lbf-min/in}^2$ | $\nu$: Dynamic viscosity ($\text{lbf-min/in}^2$) at operating temperature, or lookup in Table 3-3 | Table 3-3 covers 14 fluids from $-50^\circ\text{F}$ to $350^\circ\text{F}$. `[VERIFY]` Table 3-3 lists MIL-H-83282 at $300^\circ\text{F}$ as `0.6114` and $350^\circ\text{F}$ as `0.7766` (anomalous drop from `4.063` at $250^\circ\text{F}$; likely decimal typo in source PDF). |
| **$C_T$** (Operating Temp., Eq. 3-11, Fig. 3.16, Table 3-5, pp. 3-16, 3-35, 3-38) | $C_T = \frac{1}{2^t}$ with $t = \frac{T_R - T_O}{18}$ for $(T_R - T_O) \le 40^\circ\text{F}$<br>$C_T = 0.21$ for $(T_R - T_O) > 40^\circ\text{F}$ | $T_R$: Max rated material temp ($^\circ\text{F}$, Table 3-5)<br>$T_O$: Operating temp ($^\circ\text{F}$) | Plotted for $-50^\circ\text{F} \le (T_R - T_O) \le +60^\circ\text{F}$. `[VERIFY]` Fig. 3.16 caption mistakenly cites "Table 3-6" for $T_R$; $T_R$ values ($160\text{–}500^\circ\text{F}$) are in **Table 3-5**. |
| **$C_N$** (Contaminants, Table 3-4, p. 3-38) | $C_N = \left(\frac{C_o}{C_{10}}\right)^3 \cdot FR \cdot N_{10}$ | $C_o$: System filter size ($\text{microns}$)<br>$C_{10} = 10\text{ micron}$ (standard)<br>$FR$: Rated flow rate ($\text{GPM}$)<br>$N_{10}$: Particle factor (Table 3-4) | Table 3-4 $N_{10}$ values: Piston Pump `0.017`, Gear Pump `0.019`, Vane Pump `0.006`, Cylinder `0.008`, Sliding action valve `0.0004`, Hose `0.0013`. `[VERIFY]` For static seals with zero flow ($FR=0$), formula yields $C_N = 0 \Rightarrow \lambda_{SE} = 0$; no zero-flow floor or multi-component summation rule is stated. |

---

### 3.3 Model 2: Dynamic Seals (Section 3.3.3, Eq. 3-14)

$$\lambda_{SE} = \lambda_{SE,B} \cdot C_P \cdot C_Q \cdot C_{DL} \cdot C_H \cdot C_F \cdot C_V \cdot C_T \cdot C_N \cdot C_{PV} \qquad \text{(Eq. 3-14, p. 3-22)}$$

- **Base Failure Rate:** $\lambda_{SE,B} = 22.8\text{ failures}/10^6\text{ hr}$
- **Supporting PV & Heat Equations:**
  - Heat input (Eq. 3-12, p. 3-20): $Q_S = 0.077 \cdot PV \cdot \mu \cdot a_o$ ($\text{BTU/hr}$), $\mu$ from Table 3-6 ($0.015\text{–}0.08$), $a_o$: seal face area ($\text{in}^2$).
  - Pressure-Velocity (Eq. 3-13, p. 3-21):
    $$PV = \frac{\pi}{12} \cdot DP \cdot d \cdot V \cdot k$$
    - $PV$: Pressure-Velocity ($\text{lbs/in}^2 \cdot \text{ft/min}$)
    - $DP$: Pressure differential across seal ($\text{lbs/in}^2$)
    - $d$: Diameter of seal ($\text{in}$)
    - $V$: Operating speed ($\text{rpm}$)
    - $k$: Degree of seal unbalance ($1.0$ unbalanced, $0.4$ balanced)
    - `[VERIFY]` Page 3-21 also prints `Or: PV = (π/12) · DP · d · V · k  Where: V = Operating speed, ft/min`, which erroneously retains $\pi d / 12$ when $V$ is already linear speed in $\text{ft/min}$.
  - $C_{PV}$ (Eq. 3-15, p. 3-24):
    $$C_{PV} = \frac{PV_{OP}}{PV_{DS}}$$
    - $PV_{OP}$: PV factor for actual seal operation; $PV_{DS}$: PV factor for original design.
- **Speed-Regime Conditional Rules (pp. 3-22 to 3-23):**
  - **Movement $< 800\text{ rpm}$ or $< 600\text{ ft/min}$:**
    - $C_P$: Fig. 3.10; $C_{DL}$: Fig. 3.12 (circular seal formula); $C_H$: Fig. 3.14; $C_{PV} = 1.0$.
  - **Movement $\ge 800\text{ rpm}$ or $\ge 600\text{ ft/min}$:**
    - $C_P = 1.0$; $C_{DL} = 1.0$; $C_H = 1.0$; $C_{PV} = PV_{OP} / PV_{DS}$ (Eq. 3-15).
  - `[VERIFY]` Section 3.3.3.3 (p. 3-23) states $C_{PV}$ applies to rotary/lip/dynamic seals rotating or reciprocating with velocity $> 5\text{ in/sec}$ ($25\text{ ft/min}$) when manufacturer design $PV$ is available, whereas p. 3-22/3-23 definitions specify $\ge 800\text{ rpm}$ and/or $600\text{ ft/min}$ ($120\text{ in/sec}$). Also p. 3-17 notes O-rings are not generally used above $800\text{ rpm}$ and/or $600\text{ ft/min}$.
- **Remaining Factors in Eq. (3-14):**
  - $C_Q$: Fig. 3.11; $C_V$/$C_\nu$: Table 3-3; $C_T$: Fig. 3.16 / Eq. 3-11 / Table 3-5; $C_N$: Table 3-4.
  - **$C_F$ / $C_f$ (Surface Finish — Dynamic, Fig. 3.17, p. 3-36):**
    - For $f \le 10\ \mu\text{in RMS}$: $C_f = 1.00$
    - For $f > 10\ \mu\text{in RMS}$: $C_f = \frac{1}{2^{(10 - f)/38}} = 2^{(f - 10)/38}$
    - Chart range: $0 \le f \le 100\ \mu\text{in RMS}$. Section 3.3.3.1 (p. 3-23) notes optimal gland finish is $10\text{–}20\ \mu\text{in}$; $< 8\ \mu\text{in rms}$ increases frictional drag.

---

### 3.4 Model 3: Mechanical Seals (Section 3.4.2, Eq. 3-16)

$$\lambda_{SE} = \lambda_{SE,B} \cdot C_Q \cdot C_F \cdot C_V \cdot C_T \cdot C_N \cdot C_{PV} \qquad \text{(Eq. 3-16, p. 3-28)}$$

- **Base Failure Rate:** $\lambda_{SE,B} = 22.8\text{ failures}/10^6\text{ hr}$
- **Key Assumptions & Applicability Limits:**
  - Assumes a **balanced seal** (explicitly stated on pp. 3-25 and 3-27).
  - Rotating in contact with fluid **$> 800\text{ rpm}$** or sliding contact **$> 600\text{ ft/min}$** (p. 3-2).
  - Seal face $PV$ should not exceed material $PV$ limits (Table 3-7, p. 3-39: $543{,}000$ to $2{,}570{,}000\text{ lb/in}^2\cdot\text{ft/min}$). `[VERIFY]` Text on pp. 3-21 & 3-27 compares $PV = 500{,}000$ (solid SiC) vs. $50{,}000$ (carbon-graphite) and calls the heat generated "five times greater" (arithmetically $10\times$ if $\mu$ and $a_o$ are equal).
- **Multiplying Factors:**
  - $C_Q$: Fig. 3.11; $C_f$/$C_F$: Fig. 3.17 (dynamic surface finish); $C_V$/$C_\nu$: Table 3-3; $C_T$: Fig. 3.16 / Eq. 3-11 / Table 3-5; $C_N$: Table 3-4; $C_{PV}$: Eq. (3-15) using Eq. (3-13).

---

## Chapter 4: Springs (Revision E)

### 4.1 General Notes & $S_{10}$ Relationship

- **Static vs. Cyclic Springs:** Static = $< 10{,}000$ cycles over expected life; Cyclic = $\ge 10{,}000$ cycles (Table 4-1, p. 4-7; Section 4.1, p. 4-2).
- **$S_{10}$ Fatigue Cycles (Section 4.2.1, p. 4-5):** $S_{10}$ is the cycle count at 90% survival before first fatigue evidence; chapter notes multiplying $S_{10}$ by $4.55$ to approximate average life (MTBF basis) when $S_{10}$ data exist. The C-factor models in Section 4.4 are intended for use in the absence of specific $S_{10}$ data.
- **Shaped Springs (Section 4.3.7, p. 4-9):** Conical, barrel, and hourglass springs are divided into smaller increments and individual increment failure rates are summed.
- **Universal Spring Factors (used across multiple spring models):**
  - **$C_G$** (Rigidity Modulus, Table 4-2, p. 4-39): $C_G = \left(\frac{G_M}{11.5 \times 10^6}\right)^3$, $G_M$ in $\text{lbs/in}^2$ (compression & extension springs).
  - **$C_E$** (Elasticity Modulus, Table 4-2, p. 4-39): $C_E = \left(\frac{E_M}{28.5 \times 10^6}\right)^3$, $E_M$ in $\text{lbs/in}^2$ (torsion, flat/cantilever/beam springs, washers).
  - **$C_Y$** (Tensile Strength, Table 4-3, p. 4-40): $C_Y = \left(\frac{190 \times 10^3}{T_S}\right)^3$, $T_S$ in $\text{lbs/in}^2$ (table values $110\text{–}295 \times 10^3\text{ lbs/in}^2$ based on $0.1\text{ in}$ wire diameter).
  - **$C_{CS}$** (Cycle Rate, Fig. 4.20, p. 4-36):
    - $C_{CS} = 0.100$ for $CR \le 30\text{ cycles/min}$
    - $C_{CS} = \frac{CR}{300}$ for $30 < CR \le 300\text{ cycles/min}$
    - $C_{CS} = \left(\frac{CR}{300}\right)^3$ for $CR > 300\text{ cycles/min}$ (chart plotted to $500\text{ cycles/min}$)
  - **$C_R$** (Corrosive Environment, Sec. 4.3.10, p. 4-9): $C_R = 1.0$ if corrosion protection is applied during manufacturing; $> 1.0$ based on user experience. `[VERIFY]` No analytical equation or table provided for $C_R > 1.0$.
  - **$C_M$** (Manufacturing Process / QC, Sec. 4.3.11, p. 4-10): $C_M = 1.0$ for known acceptable quality control procedures; $> 1.0$ based on experience with manufacturer. `[VERIFY]` No analytical equation or table provided for $C_M > 1.0$.

---

### 4.2 Model 4: Helical Compression & Extension Springs (Sections 4.4.1 & 4.4.2, Eq. 4-6)

- **Supporting Stress & Spring Rate Equations:**
  - Eq. (4-1) / (4-2): $R = \frac{P_L}{L_1 - L_2} = \frac{P_2 - P_1}{L_1 - L_2}$ ($\text{lbs/in}$). `[VERIFY]` Eq. (4-1) defines $L_2$ as "Final deflection of spring, in", whereas Eq. (4-2) defines $L_1, L_2$ as spring lengths at 20% and 80% deflection and Fig. 4.13 uses $L_1 - L_2$ as total spring deflection ($\text{in}$).
  - Eq. (4-3): $S_G = \frac{8 P_L D_C}{\pi D_W^3} K_W$ ($\text{lbs/in}^2$)
  - Eq. (4-4): $K_W = \frac{4r - 1}{4r - 4} + \frac{0.615}{r}$, where $r = \frac{D_C}{D_W}$ (requires $r > 1$)
  - Eq. (4-5): $\lambda_{SP} = \lambda_{SP,B} \left(\frac{S_G}{T_S}\right)^3 = \lambda_{SP,B} \left(\frac{8 P_L D_C K_W}{\pi T_S D_W^3}\right)^3$

$$\lambda_{SP} = \lambda_{SP,B} \cdot C_G \cdot C_{DW} \cdot C_{DC} \cdot C_N \cdot C_Y \cdot C_L \cdot C_K \cdot C_{CS} \cdot C_R \cdot C_M \qquad \text{(Eq. 4-6, p. 4-12)}$$

- **Base Failure Rate:** $\lambda_{SP,B} = 23.8\text{ failures}/10^6\text{ hr}$
- **Extension Spring Rule (Sec. 4.4.2, p. 4-13):** Uses the exact same equations as Compression Springs, except all coils are active ($N_a = N_{\text{total}}$), whereas closed-end compression springs use $N_a = N_{\text{total}} - 2$ (Sec. 4.3.8, p. 4-9).
- **Specific Multiplying Factors:**
  - $C_{DW} = \left(\frac{D_W}{0.085}\right)^3$ (Fig. 4.10, p. 4-26; $D_W$ wire diameter in $\text{in}$, chart range $0.01\text{–}0.17\text{ in}$)
  - $C_{DC} = \left(\frac{0.58}{D_C}\right)^6$ (Fig. 4.11, p. 4-27; $D_C$ mean coil diameter in $\text{in}$, chart range $0.30\text{–}2.90\text{ in}$)
  - $C_N = \left(\frac{14}{N_a}\right)^3$ (Fig. 4.12, p. 4-28; $N_a$ active coils, chart range $5\text{–}25$)
  - $C_L = \left(\frac{L_1 - L_2}{1.07}\right)^3$ (Fig. 4.13, p. 4-29; deflection $L_1 - L_2$ in $\text{in}$, chart range $0.2\text{–}6.2\text{ in}$)
  - $C_K = \left(\frac{K_W}{1.219}\right)^3$ (Fig. 4.14, p. 4-30; spring index $r = D_C/D_W$, chart range $4.0\text{–}16.0$)
  - Plus $C_G$, $C_Y$, $C_{CS}$, $C_R$, $C_M$ defined in Section 4.1.

---

### 4.3 Model 5: Helical Torsion Springs (Section 4.4.3, Eq. 4-12)

- **Supporting Equations (pp. 4-13 to 4-15):**
  - Eq. (4-7): $D_I = \frac{ID + OD}{2}$ ($\text{in}$)
  - Eq. (4-8): $D_C = \frac{D_I N_a}{N_a + \theta}$ ($\text{in}$, mean diameter after deflection $\theta$ in revolutions)
  - Eq. (4-9): $L_2 = D_W (N_a + 1 + \theta)$ ($\text{in}$, body length for close-wound torsion spring)
  - Eq. (4-10): $S = \frac{3 E_M D_W \theta}{\pi D_I N_a}$ ($\text{lbs/in}^2$). `[VERIFY]` Standard mechanics round-wire bending stress is $\frac{\pi E_M D_W \theta}{D_I N_a}$ (when $\theta$ is in revolutions); NSWC-11 uses $3/\pi$ here, which is calibrated to $\lambda_{SP,B} = 14.3$ and Figs. 4.15/4.21.
  - Eq. (4-11): $\lambda_{SP} = \lambda_{SP,B} \left(\frac{S}{T_S}\right)^3 \cdot C_{CS} \cdot C_R \cdot C_M$

$$\lambda_{SP} = \lambda_{SP,B} \cdot C_E \cdot C_{DW} \cdot C_N \cdot C_Y \cdot C_L \cdot C_{CS} \cdot C_{DC} \cdot C_R \cdot C_M \qquad \text{(Eq. 4-12, p. 4-15)}$$

- **Base Failure Rate:** $\lambda_{SP,B} = 14.3\text{ failures}/10^6\text{ hr}$
- **Applicability Limit:** Must be loaded in a direction that decreases body diameter (p. 4-13).
- **Specific Multiplying Factors:**
  - $C_E$ (Table 4-2), $C_{DW}$ (Fig. 4.10), $C_N$ (Fig. 4.12), $C_Y$ (Table 4-3), $C_{CS}$ (Fig. 4.20), $C_R$, $C_M$
  - $C_L = \left(\frac{\theta}{0.667}\right)^3$ (Fig. 4.15, p. 4-31; $\theta$ angular rotation in revolutions, chart range $0.08\text{–}1.40\text{ rev}$). `[VERIFY]` Text on p. 4-15 mistakenly cites `(See Figure 4.13)`; Figure 4.15 is the torsion-spring deflection factor.
  - $C_{DC} = \left(\frac{0.58}{D_C}\right)^3$ (Fig. 4.21, p. 4-37; $D_C$ coil diameter in $\text{in}$, chart range $0.30\text{–}3.00\text{ in}$; exponent is $3$, not $6$).

---

### 4.4 Model 6: Curved Washers (Section 4.4.4, Eq. 4-14)

- **Bending Stress (Eq. 4-13, p. 4-16):** $S = \frac{6 E_M f t}{(OD)^2}$ ($\text{lb/in}^2$)

$$\lambda_{SP} = \lambda_{SP,B} \cdot C_E \cdot C_t \cdot C_D \cdot C_Y \cdot C_f \cdot C_{CS} \cdot C_R \cdot C_M \qquad \text{(Eq. 4-14, p. 4-17)}$$

- **Base Failure Rate:** $\lambda_{SP,B} = 1.1\text{ failures}/10^6\text{ hr}$
- **Washer Multiplying Factors:**
  - $C_t = \left(\frac{t}{0.025}\right)^3$ (Fig. 4.16, p. 4-32; $t$ thickness in $\text{in}$, chart range $0.010\text{–}0.080\text{ in}$)
  - $C_D = \left(\frac{1.20}{OD}\right)^6$ (Fig. 4.17, p. 4-33; $OD$ outside diameter in $\text{in}$, chart range $0.60\text{–}3.50\text{ in}$)
  - $C_f = \left(\frac{f}{0.055}\right)^3$ (Fig. 4.18, p. 4-34; $f$ deflection in $\text{in}$, chart range $0.02\text{–}0.14\text{ in}$)
  - Plus $C_E$, $C_Y$, $C_{CS}$, $C_R$, $C_M$.

---

### 4.5 Model 7: Wave Washers (Section 4.4.5, Eq. 4-16)

- **Bending Stress (Eq. 4-15, p. 4-18):** $S = \frac{0.3 \pi E_M f t N^2}{D^2}$ ($\text{lbs/in}^2$), where $D = \frac{OD + ID}{2}$, $N = \text{number of waves}$.

$$\lambda_{SP} = \lambda_{SP,B} \cdot C_E \cdot C_t \cdot C_D \cdot C_Y \cdot C_f \cdot C_{NW} \cdot C_{CS} \cdot C_R \cdot C_M \qquad \text{(Eq. 4-16, p. 4-19)}$$

- **Base Failure Rate:** $\lambda_{SP,B} = 1.9\text{ failures}/10^6\text{ hr}$
- **Multiplying Factors:** $C_E$, $C_t$ (Fig. 4.16), $C_D$ (Fig. 4.17, uses $OD$), $C_Y$, $C_f$ (Fig. 4.18), $C_{CS}$, $C_R$, $C_M$, plus:
  - **$C_{NW}$** (Number of Waves, Table 4-4, p. 4-40):
    $$C_{NW} = \left(\frac{5}{NW}\right)^2$$
    Tabulated for $NW \in \{3, 4, 5, 6, 7, 8\}$ ($C_{NW} = 2.78, 1.56, 1.00, 0.69, 0.51, 0.39$). `[VERIFY]` Eq. (4-15) places $N^2$ in the numerator of stress $S$, which in $(S/T_S)^3$ would scale as $N^6$, whereas Table 4-4 defines $C_{NW} = (5/NW)^2$ (decreasing with $NW$).

---

### 4.6 Model 8: Belleville Washers (Section 4.4.6, Eq. 4-18)

- **Bending Stress (Eq. 4-17, p. 4-20):** $S = \frac{E_M f R}{1 - \mu^2} \cdot \left(\frac{t}{a^2}\right)$ ($\text{lbs/in}^2$), where $\mu = \text{Poisson's Ratio}$, $a = OD/2$ ($\text{in}$). `[VERIFY]` Text on p. 4-20 defines $R$ as "Dimension factor (See Figure 4.17)", whereas Figure 4.17 is Washer Size $C_D$ ($OD$); Figure 4.19 defines $R = OD / ID$ as the Belleville Washer Dimension Factor.

$$\lambda_{SP} = \lambda_{SP,B} \cdot C_E \cdot C_t \cdot C_D \cdot C_f \cdot C_Y \cdot C_S \cdot C_{CS} \cdot C_R \cdot C_M \qquad \text{(Eq. 4-18, p. 4-21)}$$

- **Base Failure Rate:** $\lambda_{SP,B} = 2.6\text{ failures}/10^6\text{ hr}$
- **Multiplying Factors:** $C_E$, $C_t$ (Fig. 4.16), $C_D$ (Fig. 4.17), $C_f$ (Fig. 4.18), $C_Y$, $C_{CS}$, $C_R$, $C_M$, plus:
  - **$C_S$** (Belleville Compressive Stress Factor, Fig. 4.19, p. 4-35):
    $$C_S = \left(\frac{6}{\pi \ln R}\right)^3 \left(\frac{R - 1}{\ln R} - 1\right) \left(\frac{R - 1}{2}\right) \left(\frac{(R - 1)^2}{R^2}\right), \quad R = \frac{OD}{ID} > 1$$
    Chart range: $1.2 \le R \le 5.0$ ($C_S \approx 0.33$ to $3.18$).

---

### 4.7 Model 9: Cantilever Springs (Section 4.4.7, Eq. 4-20)

- **Bending Stress (Eq. 4-19, p. 4-22):** $S = \frac{3 E_M f t}{2 L^2}$ ($\text{lbs/in}^2$)

$$\lambda_{SP} = \lambda_{SP,B} \cdot C_E \cdot C_t \cdot C_L \cdot C_f \cdot C_Y \cdot C_{CS} \cdot C_R \cdot C_M \qquad \text{(Eq. 4-20, p. 4-23)}$$

- **Base Failure Rate:** $\lambda_{SP,B} = 1.1\text{ failures}/10^6\text{ hr}$
- **Specific Multiplying Factor:**
  - **$C_L$** (Spring Length, Fig. 4.22, p. 4-38): $C_L = \left(\frac{1.20}{L}\right)^6$, $L$ in $\text{in}$, chart range $0.6 \le L \le 3.5\text{ in}$.
  - Plus $C_E$, $C_t$ (Fig. 4.16), $C_f$ (Fig. 4.18), $C_Y$, $C_{CS}$, $C_R$, $C_M$.

---

### 4.8 Model 10: Beam Springs (Section 4.4.8, Eq. 4-22)

- **Bending Stress (Eq. 4-21, p. 4-24):** $S = \frac{6 E_M f t}{L^2}$ ($\text{lbs/in}^2$), assuming ends are free to laterally expand.

$$\lambda_{SP} = \lambda_{SP,B} \cdot C_E \cdot C_t \cdot C_L \cdot C_f \cdot C_Y \cdot C_{CS} \cdot C_R \cdot C_M \qquad \text{(Eq. 4-22, p. 4-25)}$$

- **Base Failure Rate:** $\lambda_{SP,B} = 4.4\text{ failures}/10^6\text{ hr}$. `[VERIFY]` Ratio of Beam vs. Cantilever base failure rates is $4.4 / 1.1 = 4$, whereas $(S_{\text{beam}}/S_{\text{cant}})^3 = 4^3 = 64$; report exact printed $\lambda_{SP,B} = 4.4$.
- **Multiplying Factors:** Identical factor formulas to Cantilever Spring ($C_E, C_t, C_L\text{ [Fig. 4.22]}, C_f, C_Y, C_{CS}, C_R, C_M$).

---

## Chapter 7: Bearings (Revision D)

### 7.1 Supporting $L_{10}$ & Equivalent Load Equations

- **Basic $L_{10}$ Life (Eq. 7-1, p. 7-9):**
  $$L_{10} = \left(\frac{L_S}{L_A}\right)^y \quad (\text{millions of revolutions})$$
- **Life in Operating Hours (Eq. 7-2, p. 7-9):**
  $$L_{10h} = \frac{10^6}{60\, n} \left(\frac{L_S}{L_A}\right)^y \quad (\text{hours})$$
  - $L_S$: Dynamic load rating of bearing ($\text{lbf}$)
  - $L_A$: Equivalent radial load on bearing ($\text{lbf}$; preliminary default $L_A \approx 0.5 L_S$ if unknown)
  - $y$: Load-life exponent: **$3.0$** for ball bearings, **$3.3$** for roller bearings
  - $n$: Operating speed ($\text{revolutions/min}$, $n > 0$)
- **Equivalent Radial Load (Eq. 7-3, p. 7-10):**
  $$L_A = X F_R + Y F_A$$
  - $F_R$: Radial load ($\text{lbf}$); $F_A$: Axial load ($\text{lbf}$)
  - $X$: Radial factor (from manufacturer catalog, by contact angle)
  - $Y$: Thrust factor (from manufacturer catalog, by contact angle, thrust load, rolling element size/count)
  - **Applicability Limit (p. 7-10):** $F_A$ should not exceed $30\%$ of $F_R$ ($F_A \le 0.30\, F_R$).

---

### 7.2 Bearing Failure Rate Models (Section 7.6, Eqs. 7-4 & 7-5)

- **Model A — Dynamic Load Rating Provided (Eq. 7-4, p. 7-11):**
  $$\lambda_{BE} = \lambda_{BE,B} \cdot C_R \cdot C_\nu \cdot C_{CW} \cdot C_t \cdot C_{SF} \cdot C_C$$
  - $\lambda_{BE,B} = 1 / L_{10h}$ where $L_{10h} = \frac{10^6}{60\, n}\left(\frac{L_S}{L_A}\right)^y\text{ hr}$.

- **Model B — Manufacturer $L_{10h}$ Life Provided (Eq. 7-5, p. 7-11):**
  $$\lambda_{BE} = \lambda_{BE,B} \cdot C_Y \cdot C_R \cdot C_\nu \cdot C_{CW} \cdot C_t \cdot C_{SF} \cdot C_C$$
  - $\lambda_{BE,B} = 1 / L_{10h}$ where $L_{10h} = \text{rated life in hours at } 90\% \text{ reliability}$.

- `[VERIFY]` **CRITICAL UNIT DISCREPANCY ON $\lambda_{BE,B}$ (p. 7-11):** NSWC-11 defines $\lambda_{BE}$ and $\lambda_{BE,B}$ in `failures/million hours`, yet writes $\lambda_{BE,B} = 1 / L_{10h}$ where $L_{10h}$ is explicitly in `operating hours`. Dimensionally, $1 / L_{10h}$ is **failures/hour**; to express $\lambda_{BE,B}$ in **failures/million hours**, it must be $10^6 / L_{10h}$ (i.e., $60\, n \left(L_A / L_S\right)^y$ failures/$10^6$ hr).

#### Multiplying Factors for Bearings

| Factor | Equation / Lookup | Inputs & Units | Chart / Valid Range & Limits |
| :--- | :--- | :--- | :--- |
| **$C_Y$ / $C_y$** (Applied Load, Fig. 7.2, p. 7-14; Eq. 7-5 only) | $C_y = \left(\frac{L_A}{L_S}\right)^y$ | $L_A$: Equivalent radial load ($\text{lbf}$)<br>$L_S$: Dynamic load rating ($\text{lbf}$)<br>$y = 3.0$ (ball), $3.3$ (roller) | Plotted for $0.1 \le L_A / L_S \le 1.4$. (Note uppercase $C_Y$ in Eq. 7-5 vs. lowercase $C_y$ in Fig. 7.2.) |
| **$C_R$** (Reliability Adjustment, Table 7-2, p. 7-18) | $C_R = \frac{0.223}{\left[\ln\left(\frac{100}{R}\right)\right]^{2/3}}$ | $R$: Reliability in % ($0 < R < 100$) | Table 7-2 values: $R=90\%$ ($L_{10}$): `1.00`; $95\%$ ($L_5$): `1.62`; $96\%$ ($L_4$): `1.88`; $97\%$ ($L_3$): `2.29`; $98\%$ ($L_2$): `3.01`; $99\%$ ($L_1$): `4.79`; $50\%$ ($L_{50}$): `0.29` (recommended p. 7-10 when combining with MTBF-based components). |
| **$C_\nu$** (Lubricant Viscosity, Eq. 7-6, Fig. 7.3, pp. 7-12, 7-15) | $C_\nu = \left(\frac{\nu_O}{\nu_L}\right)^{0.54}$ | $\nu_O$: Specification lubricant viscosity ($\text{lb-min/in}^2$)<br>$\nu_L$: Lubricant used viscosity ($\text{lb-min/in}^2$) | Plotted for $0.1 \le \nu_O / \nu_L \le 2.0$. `[VERIFY]` Text on p. 7-12 erroneously points to "Figure 7.2"; actual figure is **Figure 7.3**. |
| **$C_{CW}$** (Water Contamination, Eq. 7-7, Fig. 7.4, pp. 7-12, 7-16) | $C_{CW} = 1.0 + 25.50\, CW - 16.25\, CW^2$ for $CW \le 0.8$<br>$C_{CW} = 11.00$ for $CW > 0.8$ | $CW$: Percentage of water in lubricant ($\%$, e.g., $0.5 = 0.5\%$) | Plotted for $0.0 \le CW \le 1.0\%$. For bearings designed for water-based lubricants: $CW = 0$ and $C_{CW} = 1.00$. |
| **$C_t$** (Operating Temp., Fig. 7.5, p. 7-17) | $C_t = 1.0$ for $T_O < 183^\circ\text{C}$<br>$C_t = \left(\frac{T_O}{183}\right)^3$ for $T_O \ge 183^\circ\text{C}$ | $T_O$: Operating temperature of bearing ($^\circ\text{C}$) | Plotted for $60^\circ\text{C} \le T_O \le 250^\circ\text{C}$. |
| **$C_{SF}$** (Service Factor, Table 7-3, p. 7-18) | Lookup by application & bearing type | Application shock/drive category; Ball vs. Roller | Uniform/steady: `1.0` (ball), `1.0` (roller); Light shock: `1.5`, `1.0`; Moderate shock: `2.0`, `1.3`; Heavy shock: `2.5`, `1.7`; Extreme shock: `3.0`, `2.0`; Precision gearing: `1.2` (ball); Commercial gearing: `1.3` (ball); Toothed belts: `1.2` (roller); Vee belts: `1.8` (roller); Flat belts: `3.0` (roller). |
| **$C_C$** (Lubricant Contamination, Table 7-4, p. 7-19) | Lookup by cleanliness & bearing diameter | Contamination condition; Bearing diameter ($<100\text{ mm}$ vs. $>100\text{ mm}$) | Lab extreme cleanliness: `1.0`/`1.0`; High ($\le 10\ \mu\text{m}$ filter): `1.4`/`1.2`; Normal: `1.8`/`1.4`; Slight ($>10\ \mu\text{m}$): `2.5`/`2.0`; Severe (coarse/no seals): `5.0`/`3.3`. `[VERIFY]` Table header mislabels $C_C$ as "Service Factor, $C_C$"; exact boundary at $=100\text{ mm}$ is unstated. |

---

## Chapter 8: Gears and Splines (Revision A)

### 8.1 Supporting Film Thickness Equation

- **Non-Dimensional Film Thickness (Eq. 8-1, p. 8-4):**
  $$H_L = \frac{2.65\, G^{0.54}\, U^{0.7}}{W^{0.13}}$$
  - Qualitative evaluation only (parameters $G, U, W$ rarely obtained directly).

---

### 8.2 Model 11: Gears (Section 8.4, Eq. 8-2)

$$\lambda_G = \lambda_{G,B} \cdot C_{GS} \cdot C_{GP} \cdot C_{GA} \cdot C_{GL} \cdot C_{GT} \cdot C_{GV} \qquad \text{(Eq. 8-2, p. 8-8)}$$

- **Output Units:** $\text{failures}/10^6\text{ operating hours}$
- **Base Failure Rate ($\lambda_{G,B}$):** Obtained from manufacturer specification or similar equipment data; otherwise a default design life of $10^8\text{ revolutions}$ is assumed (p. 8-8 to 8-9):
  $$\lambda_{G,B} = (\text{RPM} \times 60) \times \frac{1}{\text{design life (revolutions)}}$$
  - `[VERIFY]` **UNIT DISCREPANCY:** `(RPM × 60) / 10^8` yields **failures/operating hour** (as stated in the footnote prose on p. 8-9), whereas Eq. (8-2) defines $\lambda_{G,B}$ and $\lambda_G$ in **failures/million operating hours** (requiring multiplication by $10^6$, i.e., $0.6 \times \text{RPM}$ for $10^8$-rev design life).

#### Multiplying Factors for Gears

| Factor | Equation / Lookup | Inputs & Units | Chart / Valid Range & Limits |
| :--- | :--- | :--- | :--- |
| **$C_{GS}$** (Velocity, Eq. 8-3, Fig. 8.6, pp. 8-9, 8-14) | $C_{GS} = k + \left(\frac{V_o}{V_d}\right)^{0.7}$, $k = 1.0$ | $V_o$: Operating speed ($\text{RPM}$)<br>$V_d$: Design speed ($\text{RPM}$) | Plotted for $0.1 \le V_o / V_d \le 1.4$. Note: at $V_o = V_d$, $C_{GS} = 2.0$. |
| **$C_{GP}$** (Gear Loading, Eqs. 8-4–8-6, Fig. 8.7, pp. 8-9–8-10, 8-15) | $C_{GP} = \left(\frac{L_O / L_D}{k}\right)^{4.69}$, $k = 0.50$ | $L_O$: Operating load ($\text{lbs}$)<br>$L_D$: Design load ($\text{lbs}$) | Derived from lubricant exponent $0.13$ (Eq. 8-4) + fatigue exponent $4.56$ (Eq. 8-5). Plotted for $0.1 \le L_O / L_D \le 1.2$. Note: $C_{GP} = 1.0$ at $L_O/L_D = 0.5$. |
| **$C_{GA}$** (Misalignment, Eq. 8-7, Fig. 8.8, pp. 8-10, 8-16) | Eq. (8-7): $C_{GA} = \left(\frac{A_E}{0.006}\right)^{2.36}$ ($A_E$ in $\text{rad}$)<br>Fig. 8.8: $C_{GA} = 12.44\, A_E^{2.36}$ ($A_E$ in $\text{deg}$) | $A_E$: Misalignment angle ($\text{radians}$ in Eq. 8-7; $\text{degrees}$ in Fig. 8.8) | Algebraically equivalent ($(\pi/180 / 0.006)^{2.36} \approx 12.44$). Plotted for $0.4^\circ \le A_E \le 2.2^\circ$ ($\approx 0.007\text{–}0.038\text{ rad}$). |
| **$C_{GL}$** (Lubricant, Eq. 8-8, Fig. 8.9, pp. 8-11, 8-17) | $C_{GL} = \left(\frac{\nu_O}{\nu_L}\right)^{0.54}$ | $\nu_O$: Spec lubricant viscosity ($\text{lb-min/in}^2$)<br>$\nu_L$: Used lubricant viscosity ($\text{lb-min/in}^2$) | Plotted for $0.1 \le \nu_O / \nu_L \le 2.0$. |
| **$C_{GT}$** (Temperature, Eq. 8-9, Fig. 8.10, pp. 8-11, 8-18) | $C_{GT} = \frac{460 + T_{AT}}{620}$ for $T_{AT} > 160^\circ\text{F}$<br>$C_{GT} = 1.0$ for $T_{AT} \le 160^\circ\text{F}$ | $T_{AT}$: Operating temperature ($^\circ\text{F}$) | Plotted for $-50^\circ\text{F} \le T_{AT} \le 700^\circ\text{F}$. |
| **$C_{GV}$** (AGMA Service Factor, Eq. 8-10, Table 8-1, pp. 8-12, 8-19) | $C_{GV} = \text{AGMA Service Factor}$ | Prime Mover vs. Driven Load shock class | `[VERIFY]` Chapter 8 contains two tables numbered `Table 8-1` (p. 8-7 Gear Failure Modes; p. 8-19 Typical AGMA Service Factor for speed-decreasing drive: `1.00` to `2.25`). |

---

### 8.3 Model 12: Spline Gears (Section 8.5, Eqs. 8-11, 8-12, 8-13)

- **Base Failure Rate & Spline Life (Eqs. 8-11 & 8-12, p. 8-12):**
  $$\lambda_{GS,B} = \frac{10^6}{\theta} \qquad \text{(Eq. 8-11)}$$
  $$\theta = 7.08 \times 10^{-10} \left(\frac{\phi\, G_L}{G_D}\right)^{4.56} (A_E)^{-2.36} \qquad \text{(Eq. 8-12)}$$
  $$\phi = \frac{4.85 \times 10^3\, G_B (G_D)^3}{G_T}$$
  - $\theta$: Life of spline gear ($\text{revolutions}$)
  - $G_L$: Spline length ($\text{in}$); $G_D$: Spline diameter ($\text{in}$)
  - $A_E$: Misalignment angle ($\text{radians}$, $A_E > 0$)
  - $G_T$: Torque ($\text{in-lbs}$, $G_T > 0$)
  - $G_B$: Tooth hardness (Brinell) ($\text{lbs/in}^2$). `[VERIFY]` Brinell hardness is commonly reported in $\text{HB}$ ($\text{kgf/mm}^2$); NSWC-11 specifies $\text{lbs/in}^2$ ($\text{psi}$, matching dimensionless $\phi = 4.85\times 10^3 G_B G_D^3 / G_T$).

- **Spline Failure Rate Equation (Eq. 8-13, p. 8-13):**
  $$\lambda_{GS} = \lambda_{GS,B} \cdot C_{GS} \cdot C_{GL} \cdot C_{GT} \cdot C_{GV} \qquad \text{(Eq. 8-13)}$$
  - `[VERIFY]` **UNIT & TYPO NOTES:**
    1. Eq. (8-11) defines $\lambda_{GS}$ in **failures/million revolutions**, whereas Eq. (8-13) multiplies by $C_{GS}, C_{GL}, C_{GT}, C_{GV}$ (whose parent gear model outputs failures/million operating hours) with no stated conversion factor ($\times 60 \cdot \text{RPM}$) between revolutions and operating hours.
    2. Text below Eq. (8-13) on p. 8-13 contains the typo `GGV` instead of `CGV`.
    3. $C_{GA}$ and $C_{GP}$ are omitted from Eq. (8-13) because misalignment $A_E$ and torque $G_T$ are already captured inside $\theta$ (Eq. 8-12).
