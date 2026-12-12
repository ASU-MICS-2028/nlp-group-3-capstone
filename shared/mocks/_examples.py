from pathlib import Path

EXAMPLES = Path(__file__).resolve().parent.parent / "contracts" / "examples"


def example(name: str) -> str:
    """The JSON text of shared/contracts/examples/<name>.json."""
    return (EXAMPLES / f"{name}.json").read_text()
