"use client";

import { useState } from "react";

// Asks this app's own Route Handler (/call-api) to call the API with the
// user's access token. The browser never sees the token.
export function CallApiButton() {
  const [result, setResult] = useState<string | null>(null);

  const callApi = async () => {
    const res = await fetch("/call-api");
    setResult(JSON.stringify(await res.json(), null, 2));
  };

  return (
    <>
      <button onClick={callApi}>Call API</button>
      {result && <pre>{result}</pre>}
    </>
  );
}
