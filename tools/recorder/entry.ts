import { createAsciiSweep } from "./canvas-ui/src/lib/AsciiSweep/AsciiSweepVanilla";
import { createAsciiObject } from "./canvas-ui/src/lib/AsciiObject/AsciiObjectVanilla";
import { createWireframeObject } from "./canvas-ui/src/lib/WireframeObject/WireframeObjectVanilla";
import { createGlyphRain } from "./canvas-ui/src/lib/GlyphRain/GlyphRainVanilla";
(window as any).CUI = { createAsciiSweep, createAsciiObject, createWireframeObject, createGlyphRain };
