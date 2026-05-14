import React from "react";
import { Lightbox } from "../components/Lightbox";

const PINS: Array<[string, string]> = [
  ["TFT DC", "GPIO2"],
  ["TFT CS", "GPIO5"],
  ["TFT CLK", "GPIO18"],
  ["TFT MOSI", "GPIO23"],
  ["TFT RST", "GPIO4"],
  ["TFT LED", "3.3V"],
  ["INMP441 SCK", "GPIO14"],
  ["INMP441 SD", "GPIO32"],
  ["INMP441 WS", "GPIO15"],
  ["INMP441 L/R", "GND"],
  ["DFPlayer RX", "GPIO16 via 1kΩ"],
  ["Push Button", "GPIO12"],
  ["All VCC", "3.3V"],
  ["All GND", "GND"],
  ["Battery+", "TP4056 B+"],
  ["TP4056 OUT+", "ESP32 VIN"],
];

export const TabCircuit: React.FC = () => {
  const imgSrc = `${import.meta.env.BASE_URL}circuit_image.png`;

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-20">
      <div className="space-y-4">
        <Lightbox
          src={imgSrc}
          alt="Rafiq circuit schematic"
          fallbackText="Circuit diagram — circuit_image.png will be added to /public"
        />
        <p className="text-center text-muted-foreground italic">
          Complete wiring schematic — all components and GPIO pin connections
        </p>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden max-w-3xl mx-auto">
        <table className="w-full font-mono text-sm">
          <thead>
            <tr className="bg-secondary/50 text-primary uppercase tracking-wider">
              <th className="p-4 text-left border-b border-border">Component</th>
              <th className="p-4 text-left border-b border-l border-border">
                ESP32 Pin
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {PINS.map(([component, pin], i) => (
              <tr
                key={component}
                className={i % 2 === 0 ? "bg-secondary/10" : ""}
                data-testid={`pin-row-${i}`}
              >
                <td className="p-4 text-foreground">{component}</td>
                <td className="p-4 text-primary border-l border-border/50">
                  {pin}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
