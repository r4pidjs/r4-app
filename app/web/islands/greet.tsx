import { useState, type FormEvent } from "react";

import { rpc } from "../rpc.js";

export default function Greet() {
  const [name, setName] = useState("Ada");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const result = await rpc.bff.greet({ name });

    if (result.ok) {
      setMessage(result.data.message);
    } else {
      setMessage(null);
      setError(result.error.message);
    }

    setPending(false);
  }

  return (
    <div className="rpc-demo">
      <form className="rpc-form" onSubmit={onSubmit}>
        <label htmlFor="rpc-name">Name to greet</label>
        <div className="rpc-form__row">
          <input
            autoComplete="off"
            id="rpc-name"
            maxLength={80}
            name="name"
            onChange={event => setName(event.target.value)}
            placeholder="Ada"
            type="text"
            value={name}
          />
          <button className="btn btn--primary" disabled={pending} type="submit">
            {pending ? "Calling…" : "Call bff.greet"}
          </button>
        </div>
        <p className="rpc-form__hint">
          Calls <code>rpc.bff.greet({"{ name }"})</code> → <code>POST /_rpc/bff.greet</code>.
        </p>
      </form>
      <p aria-live="polite" className={"rpc-result" + (error ? " rpc-result--error" : "")} role={error ? "alert" : "status"}>
        {error ? error : message ? message : "Submit a name to call the typed RPC route."}
      </p>
    </div>
  );
}
