import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpClient, HttpClientError, NetworkError } from "./http-client";

function json(status: number, body: unknown = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

let fetchMock: ReturnType<typeof vi.fn>;
let client: HttpClient;

function clearCsrfCookie(): void {
  document.cookie = "XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
}

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  client = new HttpClient();
  // Most tests are not about CSRF: the server has already set the cookie
  document.cookie = "XSRF-TOKEN=test-token; path=/";
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  clearCsrfCookie();
});

describe("повторы запросов", () => {
  it("4xx не повторяется: ошибка ребёнка/клиента не превращается в 3 запроса", async () => {
    fetchMock.mockResolvedValue(json(400, { message: "bad" }));

    await expect(client.get("/x", { cache: false })).rejects.toBeInstanceOf(HttpClientError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("5xx на GET повторяется с паузами 1 с и 2 с, третья попытка успешна", async () => {
    vi.useFakeTimers();
    fetchMock
      .mockResolvedValueOnce(json(500))
      .mockResolvedValueOnce(json(503))
      .mockResolvedValueOnce(json(200, { ok: true }));

    const result = client.get<{ ok: boolean }>("/x", { cache: false });
    await vi.advanceTimersByTimeAsync(999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(2000);

    await expect(result).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("после 3 неудач — ошибка, а не бесконечное ожидание", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(json(500));

    const result = client.get("/x", { cache: false });
    const assertion = expect(result).rejects.toThrow(/500/);
    await vi.advanceTimersByTimeAsync(3000);
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("retries: 0 всё равно отправляет один запрос", async () => {
    fetchMock.mockResolvedValue(json(200, {}));
    await client.post("/x", {}, { retries: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("сеть пропала — понятная ошибка Network error", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(client.get("/x", { cache: false, retries: 1 })).rejects.toThrow(/Network error/);
  });

  it("Safari пишет «Load failed» вместо «Failed to fetch» — это тоже NetworkError", async () => {
    fetchMock.mockRejectedValue(new TypeError("Load failed"));
    await expect(client.get("/x", { cache: false, retries: 1 })).rejects.toBeInstanceOf(NetworkError);
  });

  it("таймаут 10 с по умолчанию — ошибка timeout", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    }));

    const result = client.get("/x", { cache: false, retries: 1 });
    const assertion = expect(result).rejects.toThrow(/timeout after 10000ms/);
    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;
  });
});

describe("кэш", () => {
  it("cache: false — два запроса вопроса дают два обращения к серверу (регресс «один и тот же вопрос»)", async () => {
    fetchMock.mockResolvedValueOnce(json(200, { q: 1 })).mockResolvedValueOnce(json(200, { q: 2 }));

    expect(await client.get("/questions/next?childId=1", { cache: false })).toEqual({ q: 1 });
    expect(await client.get("/questions/next?childId=1", { cache: false })).toEqual({ q: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("GET по умолчанию кэшируется, POST — никогда", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(json(200, { ok: true })));

    await client.get("/animals");
    await client.get("/animals");
    await client.post("/games/answer", { a: 1 });
    await client.post("/games/answer", { a: 1 });

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("тело и заголовки", () => {
  it("POST отправляет JSON", async () => {
    fetchMock.mockResolvedValue(json(200, {}));
    await client.post("/games/answer", { answer: "слон" });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ answer: "слон" }));
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("POST несёт CSRF-токен из cookie XSRF-TOKEN в заголовке X-XSRF-TOKEN (иначе бэкенд отвечает 403; было BUG_004)", async () => {
    document.cookie = "XSRF-TOKEN=abc123; path=/";
    fetchMock.mockResolvedValue(json(200, {}));

    await client.post("/games/answer", { answer: "слон" });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["X-XSRF-TOKEN"]).toBe("abc123");
  });
});

describe("CSRF и cookie сессии (auth Ф1)", () => {
  function headersOf(call: number): Record<string, string> {
    const [, init] = fetchMock.mock.calls[call] as [string, RequestInit];
    return init.headers as Record<string, string>;
  }

  it("у GET нет заголовка X-XSRF-TOKEN", async () => {
    fetchMock.mockResolvedValue(json(200, {}));
    await client.get("/animals", { cache: false });
    expect(headersOf(0)["X-XSRF-TOKEN"]).toBeUndefined();
  });

  it.each(["post", "put", "patch", "delete"] as const)("%s несёт X-XSRF-TOKEN", async (method) => {
    fetchMock.mockResolvedValue(json(200, {}));
    await (method === "delete" ? client.delete("/x") : client[method]("/x", {}));
    expect(headersOf(0)["X-XSRF-TOKEN"]).toBe("test-token");
  });

  it("все запросы идут с credentials: include (cookie сессии)", async () => {
    // A Response body can be read once, so every call gets its own
    fetchMock.mockImplementation(() => Promise.resolve(json(200, {})));
    await client.get("/animals", { cache: false });
    await client.post("/x", {});
    for (const [, init] of fetchMock.mock.calls as [string, RequestInit][]) {
      expect(init.credentials).toBe("include");
    }
  });

  it("нет cookie — перед POST идёт GET /auth/me (его 401 не мешает), и токен уходит в POST", async () => {
    clearCsrfCookie();
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith("/auth/me")) {
        document.cookie = "XSRF-TOKEN=fresh; path=/";
        return Promise.resolve(json(401, { code: "NOT_LOGGED_IN" }));
      }
      return Promise.resolve(json(200, { ok: true }));
    });

    await expect(client.post("/games/answer", { a: 1 })).resolves.toEqual({ ok: true });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/auth\/me$/);
    expect(headersOf(1)["X-XSRF-TOKEN"]).toBe("fresh");
  });

  it("два POST подряд без cookie делают один общий GET /auth/me", async () => {
    clearCsrfCookie();
    fetchMock.mockImplementation((url: string) => {
      if (url.endsWith("/auth/me")) document.cookie = "XSRF-TOKEN=fresh; path=/";
      return Promise.resolve(json(200, {}));
    });

    await Promise.all([client.post("/a", {}), client.post("/b", {})]);

    const urls = fetchMock.mock.calls.map(([url]) => url as string);
    expect(urls.filter((url) => url.endsWith("/auth/me"))).toHaveLength(1);
  });
});

describe("ответы сервера (auth Ф1)", () => {
  it("code из тела ошибки попадает в HttpClientError", async () => {
    fetchMock.mockResolvedValue(json(409, { status: 409, code: "EMAIL_TAKEN", message: "exists" }));

    const error = await client.post("/auth/register", {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpClientError);
    expect((error as HttpClientError).code).toBe("EMAIL_TAKEN");
    expect((error as HttpClientError).status).toBe(409);
  });

  it("ошибка без code (например 502 от прокси) — code пустой", async () => {
    fetchMock.mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 502 }));

    const error = await client.get("/x", { cache: false, retries: 1 }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpClientError);
    expect((error as HttpClientError).code).toBeUndefined();
  });

  it("204 без тела не ломает клиент", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(client.post("/auth/logout")).resolves.toBeUndefined();
  });

  it("пустое тело при 200 тоже не ломает клиент", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 200 }));
    await expect(client.delete("/children/1")).resolves.toBeUndefined();
  });
});

describe("повторы только для GET (auth Ф1)", () => {
  it("POST не повторяется при 500", async () => {
    fetchMock.mockResolvedValue(json(500));
    await expect(client.post("/games/answer", {})).rejects.toBeInstanceOf(HttpClientError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("POST не повторяется при обрыве сети", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(client.post("/games/answer", {})).rejects.toBeInstanceOf(NetworkError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("PUT, PATCH и DELETE тоже не повторяются", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(json(503)));
    await expect(client.put("/x", {})).rejects.toBeInstanceOf(HttpClientError);
    await expect(client.patch("/x", {})).rejects.toBeInstanceOf(HttpClientError);
    await expect(client.delete("/x")).rejects.toBeInstanceOf(HttpClientError);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("кэш и вход/выход (auth Ф1)", () => {
  it.each(["/auth/me", "/children", "/children/1/stars", "/progress/1?period=week"])(
    "%s не кэшируется: после смены родителя нельзя показать чужие данные",
    async (endpoint) => {
      fetchMock.mockImplementation(() => Promise.resolve(json(200, { ok: true })));
      await client.get(endpoint);
      await client.get(endpoint);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    },
  );

  it("clearCache() сбрасывает закэшированные GET", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(json(200, { ok: true })));
    await client.get("/animals");
    client.clearCache();
    await client.get("/animals");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("403 без code: протухший или потерянный CSRF-токен (auth, тестировщик)", () => {
  /** What Spring's CSRF filter answers: no "code" field */
  const csrfRefusal = () => json(403, { timestamp: "2026-12-01T09:00:00", status: 403, error: "Forbidden", message: "Forbidden" });

  /** A server that refuses the first change request, hands out a fresh token on GET /auth/me, then accepts */
  function serverWithStaleToken(options: { setsCookie?: boolean; refusals?: number } = {}) {
    const { setsCookie = true, refusals = 1 } = options;
    let refused = 0;
    fetchMock.mockImplementation((url: string, init: RequestInit) => {
      if (url.endsWith("/auth/me")) {
        if (setsCookie) document.cookie = "XSRF-TOKEN=fresh; path=/";
        return Promise.resolve(json(401, { code: "NOT_LOGGED_IN" }));
      }
      if (init.method !== "GET" && refused < refusals) {
        refused++;
        return Promise.resolve(csrfRefusal());
      }
      return Promise.resolve(json(200, { ok: true }));
    });
  }

  const calls = () => fetchMock.mock.calls.map(([url, init]) => `${(init as RequestInit).method} ${(url as string).replace(/^.*\/api/, "")}`);
  const tokenOfCall = (index: number) =>
    ((fetchMock.mock.calls[index][1] as RequestInit).headers as Record<string, string>)["X-XSRF-TOKEN"];

  it("токен берётся заново (GET /auth/me) и запрос уходит ещё раз, один раз, уже с новым токеном", async () => {
    serverWithStaleToken();

    await expect(client.post("/games/answer", { answer: "слон" })).resolves.toEqual({ ok: true });

    expect(calls()).toEqual(["POST /games/answer", "GET /auth/me", "POST /games/answer"]);
    expect(tokenOfCall(0)).toBe("test-token");
    expect(tokenOfCall(2)).toBe("fresh");
  });

  it("повтор несёт то же тело запроса", async () => {
    serverWithStaleToken();

    await client.post("/games/answer", { answer: "слон" });

    const bodies = fetchMock.mock.calls.filter(([, init]) => (init as RequestInit).method === "POST").map(([, init]) => (init as RequestInit).body);
    expect(bodies).toEqual([JSON.stringify({ answer: "слон" }), JSON.stringify({ answer: "слон" })]);
  });

  it.each(["post", "put", "patch", "delete"] as const)("%s тоже восстанавливается", async (method) => {
    serverWithStaleToken();

    await (method === "delete" ? client.delete("/x") : client[method]("/x", {}));

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(tokenOfCall(2)).toBe("fresh");
  });

  it("второй 403 подряд — ошибка, не цикл: ровно один повтор", async () => {
    serverWithStaleToken({ refusals: 2 });

    const error = await client.post("/x", {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpClientError);
    expect((error as HttpClientError).status).toBe(403);
    expect(calls()).toEqual(["POST /x", "GET /auth/me", "POST /x"]);
  });

  it("403 с кодом (наш отказ, например неверный пароль) не повторяется", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(json(403, { status: 403, code: "SOMETHING_FORBIDDEN" })));

    const error = await client.post("/x", {}).catch((e: unknown) => e);

    expect((error as HttpClientError).code).toBe("SOMETHING_FORBIDDEN");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("GET с 403 не трогает токен и не повторяется", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(csrfRefusal()));

    await expect(client.get("/x", { cache: false })).rejects.toBeInstanceOf(HttpClientError);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("другие ошибки (400, 409, 500) токен не обновляют", async () => {
    for (const status of [400, 409, 500]) {
      fetchMock.mockReset().mockImplementation(() => Promise.resolve(json(status, {})));
      await expect(client.post("/x", {})).rejects.toBeInstanceOf(HttpClientError);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  });

  it("новый токен не пришёл (cookie заблокированы) — повтора нет, пользователь видит исходную ошибку", async () => {
    serverWithStaleToken({ setsCookie: false });

    const error = await client.post("/x", {}).catch((e: unknown) => e);

    expect((error as HttpClientError).status).toBe(403);
    expect(calls()).toEqual(["POST /x", "GET /auth/me"]);
  });

  it("нет связи при обновлении токена — тоже исходная ошибка, без падения", async () => {
    fetchMock.mockImplementation((url: string) =>
      url.endsWith("/auth/me") ? Promise.reject(new TypeError("Failed to fetch")) : Promise.resolve(csrfRefusal()),
    );

    const error = await client.post("/x", {}).catch((e: unknown) => e);

    expect((error as HttpClientError).status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
