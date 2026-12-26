import {
  mdiBed,
  mdiCar,
  mdiCarElectric,
  mdiCoatRack,
  mdiDesk,
  mdiDoor,
  mdiDoorOpen,
  mdiFlower,
  mdiGarage,
  mdiGarageOpen,
  mdiHanger,
  mdiHelpCircleOutline,
  mdiHomeFloor1,
  mdiLightbulb,
  mdiLightningBolt,
  mdiLock,
  mdiLockOpenVariant,
  mdiMotionSensor,
  mdiShieldHome,
  mdiShower,
  mdiSilverwareForkKnife,
  mdiSofa,
  mdiStairs,
  mdiStove,
  mdiThermometer,
  mdiToilet,
  mdiWashingMachine,
  mdiWindowOpenVariant,
} from "@mdi/js";

const ICON_MAP: Record<string, string> = {
  "mdi:bed": mdiBed,
  "mdi:car": mdiCar,
  "mdi:car-electric": mdiCarElectric,
  "mdi:coat-rack": mdiCoatRack,
  "mdi:desk": mdiDesk,
  "mdi:door": mdiDoor,
  "mdi:door-open": mdiDoorOpen,
  "mdi:flower": mdiFlower,
  "mdi:garage": mdiGarage,
  "mdi:garage-open": mdiGarageOpen,
  "mdi:hanger": mdiHanger,
  "mdi:help-circle-outline": mdiHelpCircleOutline,
  "mdi:home-floor-1": mdiHomeFloor1,
  "mdi:lightbulb": mdiLightbulb,
  "mdi:lightning-bolt": mdiLightningBolt,
  "mdi:lock": mdiLock,
  "mdi:lock-open-variant": mdiLockOpenVariant,
  "mdi:motion-sensor": mdiMotionSensor,
  "mdi:shield-home": mdiShieldHome,
  "mdi:shower": mdiShower,
  "mdi:silverware-fork-knife": mdiSilverwareForkKnife,
  "mdi:sofa": mdiSofa,
  "mdi:stairs": mdiStairs,
  "mdi:stove": mdiStove,
  "mdi:thermometer": mdiThermometer,
  "mdi:toilet": mdiToilet,
  "mdi:washing-machine": mdiWashingMachine,
  "mdi:window-open-variant": mdiWindowOpenVariant,
};

export function resolveIconPath(icon?: string): string | undefined {
  if (!icon) return undefined;
  const trimmed = icon.trim();
  if (trimmed in ICON_MAP) return ICON_MAP[trimmed];
  // Allow passing raw SVG path data starting with M/m
  if (/^[Mm]\s*-?\d/.test(trimmed)) return trimmed;
  return undefined;
}
