# Which camera offsets may be shared between throws?

The fictional arcade has two locked crop presets, A and B. A recording is divided into takes. Every throw with the same take label uses the same preset even when another take appears in between. Different takes are independent. A list gives all allowed presets for that take. A null entry marks a lost registration record. Stop and request the missing record. An empty list is invalid.

For a proposed total, enumerate every legal assignment of presets to takes. Return SUPPORTED if every assignment agrees, EXCLUDED if none agree and UNRESOLVED if only some agree. Return INCOMPLETE before scoring if any take has a lost record. Report totals in ascending order. The count of assignments has no probabilistic interpretation.

```json
{"kind":"register","centres":{"A":[192,192],"B":[186,196]},"bind":"take","lost":"stop"}
```
