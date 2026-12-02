"""One synchronous RCA conversation per local UI connection, over JSON lines."""

import json
import sys
from typing import Any

from harness.exceptions import ApplicationException
from .__main__ import session
from .agents import run_turn
from .trace import tracing


def emit(event: dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(event, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main() -> None:
    try:
        with session() as (master, logger), tracing(emit):
            for line in sys.stdin:
                question = json.loads(line)["question"]
                try:
                    emit({"type": "answer", "text": run_turn(master, question)})
                except Exception as exc:
                    logger.log_exception("UI turn failed", exc)
                    master.reset()
                    message = (
                        str(exc) if isinstance(exc, ApplicationException) else type(exc).__name__
                    )
                    emit({"type": "error", "text": f"Turn failed. Conversation reset. {message}"})
    except ApplicationException as exc:
        emit({"type": "error", "text": str(exc)})


if __name__ == "__main__":
    main()
