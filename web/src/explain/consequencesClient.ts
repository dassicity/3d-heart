/**
 * Talks to the Explain worker: with/without pairs (cached, the latest answer
 * wins) and solves of a provided measurement (one at a time, as promises).
 */
import { changes, type Change, type PairRequest, type PairResult } from "./consequences";
import type { SolveRequest, SolveResponse } from "./solve";

const KEEP = 24;

type Reply = ({ type: "pair" } & PairResult) | ({ type: "solve" } & SolveResponse) | { type: "solve-error"; key: string; message: string };

export class ConsequencesClient {
  private readonly worker = new Worker(new URL("./consequences.worker.ts", import.meta.url), { type: "module" });
  private readonly cache = new Map<string, PairResult>();
  private latest = "";
  private listener: ((key: string, result: Change[]) => void) | null = null;
  private readonly solves = new Map<string, { resolve: (r: SolveResponse) => void; reject: (e: Error) => void }>();

  constructor() {
    // Sent as a full address: a relative one would be read from the worker's own folder.
    this.worker.postMessage({ type: "atlas", url: new URL(`${import.meta.env.BASE_URL}atlas`, document.baseURI).href });
    this.worker.onmessage = (e: MessageEvent<Reply>) => {
      const msg = e.data;
      if (msg.type === "pair") {
        this.cache.set(msg.key, msg);
        if (this.cache.size > KEEP) this.cache.delete(this.cache.keys().next().value!);
        if (msg.key === this.latest) this.listener?.(msg.key, changes(msg.before, msg.after));
      } else {
        const waiting = this.solves.get(msg.key);
        this.solves.delete(msg.key);
        if (msg.type === "solve") waiting?.resolve(msg);
        else waiting?.reject(new Error(msg.message));
      }
    };
  }

  onResult(listener: (key: string, result: Change[]) => void): void {
    this.listener = listener;
  }

  /** The cached answer, or null after sending the request (the answer arrives through onResult). */
  request(req: PairRequest): Change[] | null {
    this.latest = req.key;
    const hit = this.cache.get(req.key);
    if (hit) return changes(hit.before, hit.after);
    this.worker.postMessage({ type: "pair", ...req });
    return null;
  }

  /** The raw pair, if cached (for reading one measure's before and after). */
  cached(key: string): PairResult | undefined {
    return this.cache.get(key);
  }

  /** Ask for a pair without making it the one whose answer is announced. */
  prefetch(req: PairRequest): void {
    if (!this.cache.has(req.key)) this.worker.postMessage({ type: "pair", ...req });
  }

  solve(req: SolveRequest): Promise<SolveResponse> {
    return new Promise((resolve, reject) => {
      this.solves.set(req.key, { resolve, reject });
      this.worker.postMessage({ type: "solve", ...req });
    });
  }
}
