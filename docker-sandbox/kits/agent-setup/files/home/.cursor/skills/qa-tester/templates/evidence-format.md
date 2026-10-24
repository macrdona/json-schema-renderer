# Evidence block format

Each test case keeps its original heading and GIVEN/WHEN/THEN lines. Only
the two trailing fields change.

````
**TC-3** (AC 5)
`GIVEN` ...
  `WHEN` ...
  `THEN` ...
**Status:** Pass | Fail | Blocked
**Evidence:**
- Screenshot: ![TC-3 order confirmation](evidence/tc-3-order-confirmation.png)
- Observed vs expected: <one line; REQUIRED for Fail and Blocked, optional for Pass>
- API: `POST /api/orders` -> `201`
  ```json
  { "id": 981, "status": "CONFIRMED", "token": "[REDACTED]" }
  ```
- Logs (`orders-service`, after 14:02:11):
  ```
  14:02:12 INFO  OrderController created order id=981
  ```
- Console/network notes: <errors, warnings or failed calls seen, or omit>
````

Rules:

- Include only the evidence types that apply to the case (screenshot, API,
  logs, console/network); omit the rest rather than writing "n/a".
- Screenshots: saved to `evidence/` next to the document, referenced by
  relative path, named `<tc-id>-<slug>.png`.
- Response bodies: fenced block with the language tag, trimmed to the
  fields that matter (`...` for elided parts), always with status code.
- Log excerpts: fenced block, verbatim lines only, with source and the
  time filter used; no full dumps.
- Redact secrets (Authorization headers, tokens, cookies, session ids,
  passwords, keys) as `[REDACTED]`.
- Fail: the `Observed vs expected` line states both, e.g. "Observed 500
  with `NullPointerException`; expected 201 with order id."
- Blocked: the line states the blocker, e.g. "Staging login requires real
  credentials; none provided."
