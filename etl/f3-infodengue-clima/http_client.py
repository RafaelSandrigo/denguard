import json
from typing import Any, Protocol
from urllib.parse import urlencode
from urllib.request import Request, urlopen

TIMEOUT_SECONDS = 30
USER_AGENT = "denguard-etl/1.0"

QueryParams = dict[str, str | int | float]


class HttpClient(Protocol):
    def get_json(self, url: str, params: QueryParams) -> Any: ...


class UrllibHttpClient:
    def get_json(self, url: str, params: QueryParams) -> Any:
        request = Request(f"{url}?{urlencode(params)}", headers={"User-Agent": USER_AGENT})
        with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return json.load(response)
