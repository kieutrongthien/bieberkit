---
'@bieberkit/http': patch
---

The circuit breaker of `http.fetch` takes the next call as its trial when a trial ended in `HTTP_FETCH_BLOCKED`, and closes when the trial ended in `HTTP_FETCH_TOO_LARGE`, because the host answered (WH-04). Before, both left the host refused with `HTTP_FETCH_CIRCUIT_OPEN` until the process was started again.
