import {
  LuBot,
  LuBrainCircuit,
  LuChartColumn,
  LuCodeXml,
  LuFileText,
  LuImage,
  LuLightbulb,
  LuPalette,
  LuShield,
  LuSmartphone,
  LuSparkles,
  LuTrophy,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import type { EventIconName } from "./data";

export const eventIcons: Record<EventIconName, IconType> = {
  paper: LuFileText,
  champ: LuCodeXml,
  expo: LuSmartphone,
  mind: LuBrainCircuit,
  innovation: LuSparkles,
  pitch: LuLightbulb,
  quiz: LuTrophy,
  poster: LuImage,
  design: LuPalette,
  ai: LuBot,
  data: LuChartColumn,
  cyber: LuShield,
};
