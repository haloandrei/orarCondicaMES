import { useEffect, useRef, useState } from "react";

type JsonValue = unknown;

type TickEvent = number;

type ServerEvent = {
  now: TickEvent;
};

export default function TestApiPanel() {
  const [health, setHealth] = useState<JsonValue | null>(null);
  const [ping, setPing] = useState<JsonValue | null>(null);
  const [echoQ, setEchoQ] = useState("");
  const [echoR, setEchoR] = useState<JsonValue | null>(null);
  const [echoBody, setEchoBody] = useState("");
  const [echoBodyR, setEchoBodyR] = useState<JsonValue | null>(null);
  const [ticks, setTicks] = useState<TickEvent[]>([]);
  const evtRef = useRef<EventSource | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((response) => response.json())
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  const doPing = () => {
    fetch("/api/ping")
      .then((response) => response.json())
      .then(setPing)
      .catch(() => setPing(null));
  };

  const doEchoQuery = () => {
    fetch(`/api/echo?msg=${encodeURIComponent(echoQ)}`)
      .then((response) => response.json())
      .then(setEchoR)
      .catch(() => setEchoR(null));
  };

  const doEchoBody = () => {
    fetch(`/api/echo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ msg: echoBody }),
    })
      .then((response) => response.json())
      .then(setEchoBodyR)
      .catch(() => setEchoBodyR(null));
  };

  const startSSE = () => {
    if (evtRef.current) return;
    const eventSource = new EventSource("/api/time/stream");
    evtRef.current = eventSource;
    eventSource.onmessage = (event) => {
      try {
        const data: ServerEvent = JSON.parse(event.data);
        setTicks((current) => [...current.slice(-9), data.now]);
      } catch (error) {
        console.error("Failed to parse event", error);
      }
    };
  };

  const stopSSE = () => {
    evtRef.current?.close();
    evtRef.current = null;
  };

  return (
    <div className="diagnostics-card">
      <h3>Backend ↔ Frontend Checks</h3>

      <div className="diagnostics-grid">
        <section>
          <h4>Health</h4>
          <pre>{health ? JSON.stringify(health, null, 2) : "—"}</pre>
        </section>

        <section>
          <h4>Ping</h4>
          <div className="button-row">
            <button type="button" onClick={doPing}>
              Ping API
            </button>
          </div>
          <pre>{ping ? JSON.stringify(ping, null, 2) : "—"}</pre>
        </section>

        <section>
          <h4>Echo (GET)</h4>
          <div className="field-row">
            <input
              value={echoQ}
              onChange={(event) => setEchoQ(event.target.value)}
              placeholder="Message"
            />
            <button type="button" onClick={doEchoQuery}>
              Send
            </button>
          </div>
          <pre>{echoR ? JSON.stringify(echoR, null, 2) : "—"}</pre>
        </section>

        <section>
          <h4>Echo (POST)</h4>
          <div className="field-row">
            <input
              value={echoBody}
              onChange={(event) => setEchoBody(event.target.value)}
              placeholder="body.msg"
            />
            <button type="button" onClick={doEchoBody}>
              Send
            </button>
          </div>
          <pre>{echoBodyR ? JSON.stringify(echoBodyR, null, 2) : "—"}</pre>
        </section>

        <section>
          <h4>Time Stream (SSE)</h4>
          <div className="button-row">
            <button type="button" onClick={startSSE}>
              Start
            </button>
            <button type="button" onClick={stopSSE}>
              Stop
            </button>
          </div>
          <pre>{ticks.length ? JSON.stringify(ticks, null, 2) : "—"}</pre>
        </section>
      </div>
    </div>
  );
}
