import re
from dataclasses import dataclass, fields

from harness.exceptions import ConfigurationError
from harness.helpers import load_env

CONTEXT_BUDGET = 8000


@dataclass(frozen=True)
class RCAConfig:
    master_model: str = "openai/gpt-oss-120b"
    log_model: str = "openai/gpt-oss-120b"
    research_model: str = "openai/gpt-oss-20b"
    master_max_tool_turns: int = 6
    log_max_tool_turns: int = 6
    research_max_tool_turns: int = 6
    finding_bytes: int = 1200
    memory_size: int = 4
    brokers: str = "localhost:9092"
    topic: str = "app-logs"
    offsets_per_partition: int = 1000

    service_source: str = ""
    service_path: str = ""

    @property
    def source_prompt_suffix(self) -> str:
        if not self.service_source:
            return ""
        hint = f" (path: {self.service_path})" if self.service_path else ""
        return f"\nService source: {self.service_source}{hint}"

    def __post_init__(self) -> None:
        if self.service_source and not re.fullmatch(
            r"[A-Za-z0-9_-]+/(?!\.{1,2}$)[A-Za-z0-9_.-]+", self.service_source
        ):
            raise ConfigurationError("RCA_SERVICE_SOURCE must be a GitHub owner/repo.")
        if self.service_path and (not self.service_source or not self.service_path.isprintable()):
            raise ConfigurationError(
                "RCA_SERVICE_PATH requires a service source and a single line."
            )
        if not 1 <= self.finding_bytes <= 1800:
            raise ConfigurationError("RCA_FINDING_BYTES must be between 1 and 1800.")
        if self.offsets_per_partition < 1:
            raise ConfigurationError("KAFKA_OFFSETS_PER_PARTITION must be positive.")
        if (
            min(
                self.master_max_tool_turns,
                self.log_max_tool_turns,
                self.research_max_tool_turns,
                self.memory_size,
            )
            < 0
        ):
            raise ConfigurationError("RCA tool-turn and memory limits must be nonnegative.")

    @classmethod
    def from_env(cls) -> "RCAConfig":
        kafka = {
            "brokers": "KAFKA_BOOTSTRAP_SERVERS",
            "topic": "KAFKA_LOG_TOPIC",
            "offsets_per_partition": "KAFKA_OFFSETS_PER_PARTITION",
        }
        values = {}
        for field in fields(cls):
            name = kafka.get(field.name, f"RCA_{field.name.upper()}")
            values[field.name] = load_env(name, cast=type(field.default), default=field.default)
        return cls(**values)
