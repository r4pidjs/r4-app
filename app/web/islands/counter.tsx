import { useState } from "react";

export type CounterProps = {
  start?: number;
};

export default function Counter({ start = 0 }: CounterProps) {
  const [count, setCount] = useState(start);

  return (
    <div className="counter-demo">
      <div className="counter-demo__display" aria-live="polite">
        <span className="counter-demo__label">count</span>
        <span className="counter-demo__value">{String(count).padStart(2, "0")}</span>
      </div>
      <button
        className="btn btn--primary counter-demo__button"
        onClick={() => setCount(count + 1)}
        type="button"
      >
        Count: {count}
      </button>
      <p className="counter-demo__hint">
        This state lives in React, hydrated only inside this card. Server-rendered HTML shows the
        starting value.
      </p>
    </div>
  );
}
