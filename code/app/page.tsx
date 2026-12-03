"use client";
import { useState, useRef, useEffect } from "react";
import {
  ScanLine,
  Upload,
  PenLine,
  ReceiptText,
  ArrowRight,
  ArrowLeft,
  Plus,
  X,
  ShieldCheck,
  Copy,
  Check,
  Coffee,
  ChevronRight,
  Users,
} from "lucide-react";
import {
  example,
  people,
  parse,
  cents,
  usd,
  calculate,
  distribute,
  type Item,
} from "../lib/bill";
const extras = ["Tax", "Service", "Tip", "Discount"];
const colors = ["#98f5cb", "#ffc590", "#c3b6ff", "#96d7ff", "#f9acc7"];
const blank: Item = { name: "", price: "", owners: [] };
const initial = {
  step: 0,
  rows: [blank],
  names: ["You", "Friend"],
  fees: ["", "", "", ""],
  included: false,
  printed: "",
  source: "Manual",
  confirmed: true,
};
type Draft = typeof initial;
const key = "glassplit-us-v1";
function Avatar({ i, name }: { i: number; name: string }) {
  return (
    <i style={{ background: colors[i % 5] }}>
      {name.trim()[0]?.toUpperCase() || "?"}
    </i>
  );
}
export default function Home() {
  const [d, set] = useState(initial);
  const [ready, init] = useState(false);
  const [photo, image] = useState("");
  const [progress, scan] = useState("");
  const [msg, say] = useState("");
  const [selected, choose] = useState(-1);
  const [owners, pick] = useState<number[]>([]);
  const [copy, showCopy] = useState("");
  const [editing, edit] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const camera = useRef<HTMLInputElement>(null),
    file = useRef<HTMLInputElement>(null);
  const epoch = useRef(0);
  const { step, rows, names, fees, included, printed, source, confirmed } = d;
  function patch(change: Partial<Draft>) {
    set((prev) => ({ ...prev, ...change }));
  }
  useEffect(() => {
    try {
      const s = localStorage.getItem(key);
      if (s) set(JSON.parse(s));
    } catch {}
    init(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        if (step) localStorage.setItem(key, JSON.stringify(d));
        else localStorage.removeItem(key);
      } catch {
        say("Draft storage unavailable on this device.");
      }
  }, [ready, d, step]);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  useEffect(() => {
    if (selected >= 0) dialog.current?.showModal();
  }, [selected]);
  useEffect(() => {
    window.scrollTo(0, 0);
    showCopy("");
    edit(false);
  }, [step]);
  const { totals, total, matrix, adjustments, subtotal, charges, left } =
    calculate(rows, names, fees, included);
  const diff = total - cents(printed);
  const valid =
    rows.length > 0 &&
    rows.every((r) => r.name.trim() && cents(r.price) > 0) &&
    diff === 0 &&
    subtotal > 0 &&
    total >= 0 &&
    confirmed;
  const assigned =
    rows.every((r) => r.owners.length) &&
    names.every((n) => n.trim()) &&
    new Set(names.map((n) => n.trim().toLowerCase())).size === names.length &&
    left === 0 &&
    totals.every((n) => n >= 0) &&
    totals.reduce((a, b) => a + b, 0) === total;
  function changeRow(i: number, x: Partial<Item>) {
    patch({ rows: rows.map((row, j) => (i === j ? { ...row, ...x } : row)) });
  }
  function reset() {
    epoch.current++;
    scan("");
    say("");
    image("");
    set(initial);
  }
  async function upload(f?: File) {
    if (!f) return;
    const id = ++epoch.current;
    say("");
    scan("Loading scanner…");
    const url = URL.createObjectURL(f);
    image(url);
    let worker: import("tesseract.js").Worker | undefined;
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(2, 2200 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const { createWorker, PSM } = await import("tesseract.js");
      const base = location.origin + "/ocr";
      worker = await createWorker(["eng", "hye"], 1, {
        langPath: base,
        corePath: base,
        workerPath: base + "/worker.min.js",
        logger: (p) => {
          if (epoch.current === id && p.status === "recognizing text")
            scan("Reading receipt · " + Math.round(100 * p.progress) + "%");
        },
      });
      if (id !== epoch.current) return;
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
      const { data } = await worker.recognize(canvas);
      if (id !== epoch.current) return;
      const result = parse(data.text);
      if (result.foreign) {
        say("Only USD receipts are supported. Choose another image.");
        image("");
        return;
      }
      set({
        ...initial,
        step: 1,
        source: "Photo",
        confirmed: result.confirmed,
        fees: result.fees,
        printed: result.printed,
        rows: result.rows.length ? result.rows : [blank],
      });
      say(
        !result.rows.length
          ? "No items found. Enter them below."
          : (data.confidence < 80 ? "Low confidence. " : "") +
              "Check names, amounts and missing rows against the photo.",
      );
    } catch {
      if (id === epoch.current) {
        say("Could not read this image. Enter the items or try another photo.");
        set({ ...initial, step: 1, source: "Photo", confirmed: false });
      }
    } finally {
      if (id === epoch.current) scan("");
      await worker?.terminate();
    }
  }
  function applySplit() {
    const row = rows[selected];
    const amounts = distribute(
      cents(row.price),
      names.map((_, i) => Number(owners.includes(i))),
    );
    changeRow(selected, { owners });
    dialog.current?.close();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    requestAnimationFrame(() => {
      const source = document
        .querySelectorAll("section > .dish")
        [selected]?.getBoundingClientRect();
      if (!source) return;
      document.querySelectorAll(".roster > div").forEach((node, k) => {
        if (!amounts[k]) return;
        const target = node.getBoundingClientRect();
        const chip = document.createElement("span");
        chip.textContent = usd(amounts[k]);
        chip.className = "fly";
        chip.style.background = colors[k % 5];
        document.body.appendChild(chip);
        const move = chip.animate(
          [
            {
              left: source.left + source.width / 2 + "px",
              top: source.top + "px",
              opacity: 0,
            },
            { opacity: 1, offset: 0.18 },
            { opacity: 1, offset: 0.8 },
            {
              left: target.left + target.width / 2 + "px",
              top: Math.max(24, target.top + 22) + "px",
              opacity: 0,
            },
          ],
          { duration: 680, easing: "cubic-bezier(.25,.65,.3,1)" },
        );
        move.onfinish = () => chip.remove();
      });
    });
  }
  function breakdown(k: number) {
    return [
      ...rows.map((row, j) => ({ label: row.name, v: matrix[j][k] })),
      ...extras.map((label, j) => ({ label, v: adjustments[j][k] })),
    ].filter((x) => x.v);
  }
  async function share() {
    const text = [
      "Glassplit · " + usd(total),
      ...names.map(
        (n, k) =>
          n +
          " " +
          usd(totals[k]) +
          " — " +
          breakdown(k)
            .map((x) => x.label + " " + usd(x.v))
            .join(", "),
      ),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      say("Summary copied");
    } catch {
      showCopy(text);
    }
  }
  function move(n: number) {
    say("");
    patch({ step: n });
  }
  const paper = step === 0 ? example : rows;
  return (
    <>
      <header>
        <strong>
          <span className="brand">
            <ReceiptText />
          </span>
          Glassplit
        </strong>
        {step ? (
          <button
            className="quiet"
            onClick={() => {
              if (confirm("Clear this bill and start over?")) reset();
            }}
          >
            New bill <Plus />
          </button>
        ) : (
          <small>
            <ShieldCheck /> On-device scanning
          </small>
        )}
      </header>
      <main className={step ? "work" : "home"}>
        <aside>
          {photo ? (
            <div className="photo">
              <img alt="Uploaded receipt" src={photo} />
              {progress && <b />}
            </div>
          ) : (
            <div className="paper">
              <div className="slip">
                <Coffee size={32} />
                <h2>
                  {!step || source === "Demo" ? "NIGHT OWL" : "YOUR BILL"}
                </h2>
                <small>
                  {!step || source === "Demo"
                    ? "OPEN MIC NIGHT  /  TABLE 05"
                    : "ITEMIZED RECEIPT"}{" "}
                  · USD
                </small>
                <hr />
                {paper.map((r, j) => (
                  <div className="line" key={j}>
                    <span>{r.name || "Item"}</span>
                    <b>{usd(cents(r.price))}</b>
                  </div>
                ))}
                {step > 0 &&
                  charges.map((v, j) =>
                    v ? (
                      <div className="line" key={j}>
                        {extras[j]}
                        <b>{usd(v)}</b>
                      </div>
                    ) : null,
                  )}
                <hr />
                <div className="line sum">
                  TOTAL <b>{step ? usd(total) : "$57.00"}</b>
                </div>
                <div className="barcode" />
                <small>THANK YOU</small>
              </div>
              {!step && (
                <div className="tag">
                  {people.map((n, i) => (
                    <Avatar i={i} key={i} name={n} />
                  ))}
                  <b>5 friends</b>
                </div>
              )}
            </div>
          )}
        </aside>
        <section key={step}>
          <input
            hidden
            type="file"
            ref={camera}
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <input
            hidden
            type="file"
            ref={file}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {step > 0 && (
            <div className="line steps">
              <button
                aria-label="Back"
                onClick={() => (step === 1 ? reset() : move(step - 1))}
              >
                <ArrowLeft />
              </button>
              {["Review", "Assign", "Split"].map((v, j) => (
                <span key={v} className={j + 1 === step ? "mint" : ""}>
                  {v}
                </span>
              ))}
            </div>
          )}
          {msg && (
            <p role="status" className="notice">
              {msg}
            </p>
          )}
          {!step && (
            <>
              <h1>
                Split the bill<span>.</span>
              </h1>
              <p>
                Scan the receipt, tap who had what, and see exactly what
                everyone owes.
              </p>
              {progress ? (
                <>
                  <h2 role="status">{progress}</h2>
                  <button onClick={reset}>Cancel</button>
                </>
              ) : (
                <>
                  <button
                    className="primary"
                    onClick={() => camera.current?.click()}
                  >
                    <ScanLine />
                    Scan a receipt
                  </button>
                  <div className="duo">
                    <button onClick={() => file.current?.click()}>
                      <Upload />
                      Upload photo
                    </button>
                    <button onClick={() => set({ ...initial, step: 1 })}>
                      <PenLine />
                      Enter manually
                    </button>
                  </div>
                  <button
                    className="demo"
                    onClick={() =>
                      set({
                        ...initial,
                        step: 1,
                        rows: example,
                        names: people,
                        source: "Demo",
                        printed: "57.00",
                      })
                    }
                  >
                    <Coffee />
                    Try café receipt
                    <ArrowRight />
                  </button>
                </>
              )}
            </>
          )}
          {step === 1 && (
            <>
              <h2>Review receipt</h2>
              {source === "Photo" && (
                <>
                  <button onClick={() => reset()}>Try another photo</button>
                  {!photo && (
                    <label>
                      Reattach photo for reference
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) image(URL.createObjectURL(f));
                        }}
                      />
                    </label>
                  )}
                  <label>
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => patch({ confirmed: e.target.checked })}
                    />{" "}
                    Prices are in USD
                  </label>
                </>
              )}
              {rows.map((r, i) => (
                <div key={i} className="edit">
                  <input
                    aria-label={"Item " + (i + 1)}
                    value={r.name}
                    placeholder="Item"
                    onChange={(e) => changeRow(i, { name: e.target.value })}
                  />
                  <input
                    aria-label={"Price " + (i + 1)}
                    inputMode="decimal"
                    placeholder="0.00"
                    value={r.price}
                    onChange={(e) => changeRow(i, { price: e.target.value })}
                  />
                  <button
                    aria-label={"Remove " + r.name}
                    onClick={() =>
                      patch({ rows: rows.filter((_, j) => j !== i) })
                    }
                  >
                    <X />
                  </button>
                </div>
              ))}
              <button
                className="quiet"
                onClick={() => patch({ rows: [...rows, blank] })}
              >
                <Plus /> Add item
              </button>
              <details open={fees.some(Boolean) || undefined}>
                <summary>Tax, service, tip & discount</summary>
                {extras.map((label, i) => (
                  <label className="line" key={label}>
                    {label}
                    <input
                      inputMode="decimal"
                      value={fees[i]}
                      placeholder="0.00"
                      onChange={(e) =>
                        patch({
                          fees: fees.map((v, j) =>
                            j === i ? e.target.value : v,
                          ),
                        })
                      }
                    />
                  </label>
                ))}
                <label>
                  <input
                    type="checkbox"
                    checked={included}
                    onChange={(e) => patch({ included: e.target.checked })}
                  />{" "}
                  Tax already included
                </label>
              </details>
              <label className="line">
                Printed total ($)
                <input
                  inputMode="decimal"
                  value={printed}
                  onChange={(e) => patch({ printed: e.target.value })}
                  placeholder="0.00"
                />
              </label>
              <div className="dock">
                <div className="line">
                  Items + adjustments <b>{usd(total)}</b>
                </div>
                {!!diff && (
                  <div className="warn">
                    {usd(Math.abs(diff))} {diff > 0 ? "over" : "under"} the bill
                  </div>
                )}
                <button
                  disabled={!valid}
                  className="primary"
                  onClick={() => move(2)}
                >
                  Assign items <ArrowRight />
                </button>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <div className="line">
                <h2>Who had what?</h2>
                <button onClick={() => edit(!editing)}>
                  <Users />
                  {editing ? "Done" : "People"}
                </button>
              </div>
              {editing && (
                <>
                  {names.map((n, i) => (
                    <div key={i} className="edit">
                      <input
                        aria-label={"Name " + (i + 1)}
                        value={n}
                        maxLength={30}
                        onChange={(e) =>
                          patch({
                            names: names.map((v, j) =>
                              i === j ? e.target.value : v,
                            ),
                          })
                        }
                      />
                      <button
                        aria-label={"Remove " + n}
                        disabled={names.length <= 1}
                        onClick={() =>
                          patch({
                            names: names.filter((_, k) => k !== i),
                            rows: rows.map((r) => ({
                              ...r,
                              owners: r.owners
                                .filter((k) => k !== i)
                                .map((k) => (k > i ? k - 1 : k)),
                            })),
                          })
                        }
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                  <button onClick={() => patch({ names: [...names, ""] })}>
                    <Plus />
                    Add person
                  </button>
                </>
              )}
              <div className="roster" aria-live="polite">
                {names.map((n, i) => (
                  <div key={i}>
                    <Avatar name={n} i={i} />
                    {n}
                    <b key={totals[i]}>{usd(totals[i])}</b>
                  </div>
                ))}
              </div>
              {rows.map((r, i) => (
                <button
                  key={i + "-" + r.owners.join()}
                  className={"dish " + (r.owners.length ? "owned" : "")}
                  onClick={() => {
                    choose(i);
                    pick(r.owners);
                  }}
                >
                  <span>
                    {r.name}
                    <small>
                      {r.owners
                        .map((k) => names[k] + " " + usd(matrix[i][k]))
                        .join(" · ") || "Assign"}
                    </small>
                  </span>
                  <b>{usd(cents(r.price))}</b>
                  <ChevronRight />
                </button>
              ))}
              <div className="dock">
                <div className="line">
                  Left to assign <b>{usd(left)}</b>
                </div>
                {!assigned && !left && (
                  <small>
                    Give everyone a unique name and check assignments.
                  </small>
                )}
                <button
                  className="primary"
                  disabled={!assigned}
                  onClick={() => move(3)}
                >
                  See the split <ArrowRight />
                </button>
              </div>
              <dialog ref={dialog} onClose={() => choose(-1)}>
                {selected >= 0 && (
                  <>
                    <div className="line">
                      <h2>{rows[selected].name}</h2>
                      <button
                        aria-label="Close"
                        onClick={() => dialog.current?.close()}
                      >
                        <X />
                      </button>
                    </div>
                    <div className="line">
                      {usd(cents(rows[selected].price))}
                      <button onClick={() => pick(names.map((_, k) => k))}>
                        Everyone
                      </button>
                    </div>
                    {names.map((n, k) => (
                      <button
                        className="dish"
                        key={k}
                        aria-pressed={owners.includes(k)}
                        onClick={() =>
                          pick(
                            owners.includes(k)
                              ? owners.filter((v) => v !== k)
                              : [...owners, k],
                          )
                        }
                      >
                        <Avatar i={k} name={n} />
                        <span>{n}</span>
                        {owners.includes(k) && (
                          <>
                            {usd(
                              distribute(
                                cents(rows[selected].price),
                                names.map((_, i) => Number(owners.includes(i))),
                              )[k],
                            )}
                            <Check />
                          </>
                        )}
                      </button>
                    ))}
                    <button className="primary" onClick={applySplit}>
                      {owners.length ? "Apply split" : "Unassign"}
                    </button>
                  </>
                )}
              </dialog>
            </>
          )}
          {step === 3 && (
            <>
              <h2>Everyone’s share</h2>
              <p>
                Equal split · {usd(Math.floor(total / names.length))}
                {total % names.length
                  ? "–" + usd(Math.ceil(total / names.length))
                  : ""}{" "}
                each
              </p>
              {names.map((n, k) => (
                <details key={k}>
                  <summary>
                    <Avatar i={k} name={n} />
                    {n}
                    <b>{usd(totals[k])}</b>
                  </summary>
                  {breakdown(k).map((x, i) => (
                    <div className="line" key={i}>
                      {x.label}
                      <b>{usd(x.v)}</b>
                    </div>
                  ))}
                </details>
              ))}
              <div className="line sum">
                Combined <b>{usd(totals.reduce((a, b) => a + b, 0))}</b>
              </div>
              <small>
                <Check /> Matches receipt · {usd(total)}
              </small>
              <button className="primary" onClick={share}>
                <Copy /> Copy summary
              </button>
              {copy && (
                <textarea
                  aria-label="Copy manually"
                  readOnly
                  value={copy}
                  onFocus={(e) => e.target.select()}
                />
              )}
              <button className="quiet" onClick={reset}>
                Start a new bill
              </button>
            </>
          )}
        </section>
      </main>
    </>
  );
}
