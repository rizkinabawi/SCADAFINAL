import { Router, type IRouter } from "express";
import {
  CalculateElectroplatingBody,
  CalculateElectroplatingResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const FARADAY_CONSTANT = 96485; // C/mol

const METAL_PROPERTIES: Record<
  string,
  {
    molarMass: number;
    electrons: number;
    density: number;
    maxVoltage: number;
    minConcentration: number;
  }
> = {
  gold: {
    molarMass: 196.97,
    electrons: 3,
    density: 19.32,
    maxVoltage: 6,
    minConcentration: 20,
  },
  silver: {
    molarMass: 107.87,
    electrons: 1,
    density: 10.49,
    maxVoltage: 3,
    minConcentration: 15,
  },
  nickel: {
    molarMass: 58.69,
    electrons: 2,
    density: 8.9,
    maxVoltage: 8,
    minConcentration: 30,
  },
  copper: {
    molarMass: 63.55,
    electrons: 2,
    density: 8.96,
    maxVoltage: 6,
    minConcentration: 20,
  },
  zinc: {
    molarMass: 65.38,
    electrons: 2,
    density: 7.13,
    maxVoltage: 5,
    minConcentration: 25,
  },
};

router.post("/calculate", (req, res) => {
  const parsed = CalculateElectroplatingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error });
    return;
  }

  const { voltage, current, timeSeconds, metalType, concentration } =
    parsed.data;
  const metal = METAL_PROPERTIES[metalType];
  const warnings: string[] = [];

  if (voltage > metal.maxVoltage) {
    warnings.push(
      `Tegangan terlalu tinggi untuk ${metalType}! Tegangan optimal maksimum: ${metal.maxVoltage}V. Overvoltage dapat merusak lapisan.`
    );
  }

  if (concentration < metal.minConcentration) {
    warnings.push(
      `Konsentrasi larutan terlalu rendah untuk ${metalType}. Disarankan minimal ${metal.minConcentration}%.`
    );
  }

  if (current > 10) {
    warnings.push(
      "Arus terlalu tinggi dapat menyebabkan hydrogen evolution dan lapisan yang kasar."
    );
  }

  const concentrationFactor = Math.min(concentration / 100, 1);
  const voltageFactor = Math.min(voltage / metal.maxVoltage, 1.2);
  const baseEfficiency = 85 * concentrationFactor * Math.min(voltageFactor, 1);
  const efficiency = Math.min(baseEfficiency, 95);

  const massDeposited =
    ((metal.molarMass * current * timeSeconds) /
      (metal.electrons * FARADAY_CONSTANT)) *
    (efficiency / 100);

  const SURFACE_AREA_CM2 = 10;
  const volumeCm3 = massDeposited / metal.density;
  const thicknessCm = volumeCm3 / SURFACE_AREA_CM2;
  const thicknessMicrons = thicknessCm * 10000;

  const energyUsedJoules = voltage * current * timeSeconds;

  const result = CalculateElectroplatingResponse.parse({
    massDeposited: Math.round(massDeposited * 10000) / 10000,
    thicknessMicrons: Math.round(thicknessMicrons * 100) / 100,
    efficiency: Math.round(efficiency * 10) / 10,
    warnings,
    energyUsedJoules: Math.round(energyUsedJoules),
  });

  res.json(result);
});

export default router;
