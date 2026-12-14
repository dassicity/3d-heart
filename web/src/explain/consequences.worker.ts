// Background work for Explain mode: with/without pairs, and solving a provided
// measurement into a setting. Messages carry a `type`; answers echo it.
import { Atlas } from "../geometry/atlas";
import { extractAnnuli } from "../geometry/annulus";
import { EchoMeasurer } from "../geometry/echoMeasure";
import { measureScenario } from "../echo/measureScenario";
import { runPair, type PairRequest } from "./consequences";
import { SETTERS } from "./setters";
import { runSolve, type EchoOf, type SolveRequest } from "./solve";

type Message = { type: "atlas"; url: string } | ({ type: "pair" } & PairRequest) | ({ type: "solve" } & SolveRequest);

/** Where the atlas is, sent by the page before any other message. */
let atlasUrl = "";
let echo: Promise<EchoOf> | null = null;
/** The atlas and echo measurer, loaded the first time a drawn reading is matched. */
function echoMeasurer(): Promise<EchoOf> {
  echo ??= Atlas.load(atlasUrl).then((atlas) => {
    const measurer = new EchoMeasurer(atlas, extractAnnuli(atlas, atlas.shape([], "ED")));
    return (scenario, m) => measureScenario(atlas, measurer, scenario, m);
  });
  return echo;
}

self.onmessage = async (e: MessageEvent<Message>) => {
  const msg = e.data;
  if (msg.type === "atlas") {
    atlasUrl = msg.url;
  } else if (msg.type === "pair") {
    self.postMessage({ type: "pair", ...runPair(msg) });
  } else {
    try {
      const drawn = (id: string) => {
        const setter = SETTERS[id as keyof typeof SETTERS];
        return setter?.kind === "solve" && setter.reading.from === "echo";
      };
      const echoOf = [msg.measurement, ...(msg.check ?? []).map((v) => v.measurement)].some(drawn) ? await echoMeasurer() : undefined;
      self.postMessage({ type: "solve", ...runSolve(msg, echoOf) });
    } catch (err) {
      self.postMessage({ type: "solve-error", key: msg.key, message: err instanceof Error ? err.message : String(err) });
    }
  }
};
