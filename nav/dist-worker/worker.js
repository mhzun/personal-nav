var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// node_modules/hono/dist/http-exception.js
var HTTPException = class extends Error {
  static {
    __name(this, "HTTPException");
  }
  res;
  status;
  /**
  * Creates an instance of `HTTPException`.
  * @param status - HTTP status code for the exception. Defaults to 500.
  * @param options - Additional options for the exception.
  */
  constructor(status = 500, options) {
    super(options?.message, { cause: options?.cause });
    this.res = options?.res;
    this.status = status;
  }
  /**
  * Returns the response object associated with the exception.
  * If a response object is not provided, a new response is created with the error message and status code.
  * @returns The response object.
  */
  getResponse() {
    if (this.res) return new Response(this.res.body, {
      status: this.status,
      headers: this.res.headers
    });
    return new Response(this.message, { status: this.status });
  }
};

// node_modules/hono/dist/request/constants.js
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();

// node_modules/hono/dist/utils/buffer.js
var bufferToFormData = /* @__PURE__ */ __name((arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
}, "bufferToFormData");

// node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = /* @__PURE__ */ __name((request) => "headers" in request, "isRawRequest");
var parseBody = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
    all,
    dot
  });
  return {};
}, "parseBody");
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData) return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request)) request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData) return convertFormDataToBodyData(formData, options);
  return {};
}
__name(parseFormData, "parseFormData");
function convertFormDataToBodyData(formData, options) {
  const form = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]"))) form[key] = value;
    else handleParsingAllValues(form, key, value);
  });
  if (options.dot) Object.entries(form).forEach(([key, value]) => {
    if (key.includes(".")) {
      handleParsingNestedValues(form, key, value, nestingState);
      delete form[key];
    }
  });
  return form;
}
__name(convertFormDataToBodyData, "convertFormDataToBodyData");
var handleParsingAllValues = /* @__PURE__ */ __name((form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) form[key].push(value);
    else form[key] = [form[key], value];
  } else if (!key.endsWith("[]")) form[key] = value;
  else form[key] = [value];
}, "handleParsingAllValues");
var handleParsingNestedValues = /* @__PURE__ */ __name((form, key, value, state) => {
  if (/(?:^|\.)(?:__proto__|constructor\.prototype)\./.test(key)) return;
  let nestedForm = form;
  const keys = key.split(".", 34);
  if (keys.length > 33) throwNestingLimitExceeded();
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS) throwNestingLimitExceeded();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");
var throwNestingLimitExceeded = /* @__PURE__ */ __name(() => {
  throw new Error("Nesting limit exceeded");
}, "throwNestingLimitExceeded");

// node_modules/hono/dist/utils/url.js
var splitPath = /* @__PURE__ */ __name((path) => {
  const paths = path.split("/");
  if (paths[0] === "") paths.shift();
  return paths;
}, "splitPath");
var splitRoutingPath = /* @__PURE__ */ __name((routePath2) => {
  const { groups, path } = extractGroupsFromPath(routePath2);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, "splitRoutingPath");
var extractGroupsFromPath = /* @__PURE__ */ __name((path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match2, index) => {
    const mark = `@${index}`;
    groups.push([mark, match2]);
    return mark;
  });
  return {
    groups,
    path
  };
}, "extractGroupsFromPath");
var replaceGroupMarks = /* @__PURE__ */ __name((paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
      paths[j] = paths[j].replace(mark, groups[i][1]);
      break;
    }
  }
  return paths;
}, "replaceGroupMarks");
var patternCache = {};
var getPattern = /* @__PURE__ */ __name((label, next) => {
  if (label === "*") return "*";
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2]) patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
        cacheKey,
        match2[1],
        new RegExp(`^${match2[2]}(?=/${next})`)
      ] : [
        label,
        match2[1],
        new RegExp(`^${match2[2]}$`)
      ];
      else patternCache[cacheKey] = [
        label,
        match2[1],
        true
      ];
    }
    return patternCache[cacheKey];
  }
  return null;
}, "getPattern");
var tryDecode = /* @__PURE__ */ __name((str, decoder) => {
  try {
    return decoder(str);
  } catch {
    return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
}, "tryDecode");
var decodeURIWithPreservedPercent = /* @__PURE__ */ __name((value) => decodeURI(value.includes("%25") ? value.replace(/%25/g, "%2525") : value), "decodeURIWithPreservedPercent");
var getPath = /* @__PURE__ */ __name((request) => {
  const url = request.url;
  const start = url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      const decoded = tryDecode(path, decodeURIWithPreservedPercent);
      if (/%(?![0-9A-Fa-f]{2})/.test(path)) {
        const rewritten = new URL("http://localhost");
        rewritten.pathname = decoded.replace(/[\\\t\n\r]/g, encodeURIComponent);
        if (tryDecode(rewritten.pathname, decodeURIWithPreservedPercent) !== decoded) return tryDecode(path.replace(/%(?![0-9A-Fa-f]{2})/g, "%25"), decodeURIWithPreservedPercent);
      }
      return decoded;
    } else if (charCode === 63 || charCode === 35) break;
  }
  return url.slice(start, i);
}, "getPath");
var getPathNoStrict = /* @__PURE__ */ __name((request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, "getPathNoStrict");
var mergePath = /* @__PURE__ */ __name((base, sub, ...rest) => {
  if (rest.length) sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, "mergePath");
var checkOptionalParameter = /* @__PURE__ */ __name((path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (results.length === 0 && basePath === "") results.push("/");
        else results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, "checkOptionalParameter");
var tryDecodeURIComponent = /* @__PURE__ */ __name((str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str, "tryDecodeURIComponent");
var _decodeURI = /* @__PURE__ */ __name((value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
}, "_decodeURI");
var _getQueryParam = /* @__PURE__ */ __name((url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1) url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && !/[%+&=]/.test(key)) {
    const queryIndex = url.indexOf("?", 8);
    let keyIndex2 = queryIndex;
    if (keyIndex2 === -1) return;
    if (!url.startsWith(key, keyIndex2 + 1)) keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex2 > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex2))) break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex2 + key.length + 2;
          const endIndex = url.indexOf("&", valueIndex);
          return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
        }
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded) name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "") continue;
    let value;
    if (valueIndex === -1) value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
      results[name].push(value);
    } else results[name] ??= value;
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam = _getQueryParam;
var getQueryParams = /* @__PURE__ */ __name((url, key) => {
  return _getQueryParam(url, key, true);
}, "getQueryParams");
var decodeURIComponent_ = decodeURIComponent;

// node_modules/hono/dist/request.js
var HonoRequest = class {
  static {
    __name(this, "HonoRequest");
  }
  /**
  * `.raw` can get the raw Request object.
  *
  * @see {@link https://hono.dev/docs/api/request#raw}
  *
  * @example
  * ```ts
  * // For Cloudflare Workers
  * app.post('/', async (c) => {
  *   const metadata = c.req.raw.cf?.hostMetadata?
  *   ...
  * })
  * ```
  */
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
  * `.path` can get the pathname of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#path}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const pathname = c.req.path // `/about/me`
  * })
  * ```
  */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) decoded[key] = tryDecodeURIComponent(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody(this, options);
  }
  #cachedBody = /* @__PURE__ */ __name((key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) return cachedBody;
    for (const anyCachedKey in bodyCache) return bodyCache[anyCachedKey].then((body) => {
      if (anyCachedKey === "json") body = JSON.stringify(body);
      const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
      return new Response(body, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
    });
    return bodyCache[key] = raw2[key]();
  }, "#cachedBody");
  /**
  * `.json()` can parse Request body of type `application/json`
  *
  * @see {@link https://hono.dev/docs/api/request#json}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.json()
  * })
  * ```
  */
  json() {
    return this.#cachedBody("text").then((text) => JSON.parse(text));
  }
  /**
  * `.text()` can parse Request body of type `text/plain`
  *
  * @see {@link https://hono.dev/docs/api/request#text}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.text()
  * })
  * ```
  */
  text() {
    return this.#cachedBody("text");
  }
  /**
  * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
  *
  * @see {@link https://hono.dev/docs/api/request#arraybuffer}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.arrayBuffer()
  * })
  * ```
  */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
  * `.bytes()` parses the request body as a `Uint8Array`.
  *
  * @see {@link https://hono.dev/docs/api/request#bytes}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.bytes()
  * })
  * ```
  */
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  /**
  * Parses the request body as a `Blob`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.blob();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#blob
  */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
  * Parses the request body as `FormData`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.formData();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#formdata
  */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
  * Adds validated data to the request.
  *
  * @param target - The target of the validation.
  * @param data - The validated data to add.
  */
  addValidatedData(target, data2) {
    (this.#validatedData ??= {})[target] = data2;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  /**
  * `.url` can get the request url strings.
  *
  * @see {@link https://hono.dev/docs/api/request#url}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const url = c.req.url // `http://localhost:8787/about/me`
  *   ...
  * })
  * ```
  */
  get url() {
    return this.raw.url;
  }
  /**
  * `.method` can get the method name of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#method}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const method = c.req.method // `GET`
  * })
  * ```
  */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  /**
  * `.matchedRoutes` can return a matched route in the handler
  *
  * @deprecated
  *
  * Use matchedRoutes helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#matchedroutes}
  *
  * @example
  * ```ts
  * app.use('*', async function logger(c, next) {
  *   await next()
  *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
  *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
  *     console.log(
  *       method,
  *       ' ',
  *       path,
  *       ' '.repeat(Math.max(10 - path.length, 0)),
  *       name,
  *       i === c.req.routeIndex ? '<- respond from here' : ''
  *     )
  *   })
  * })
  * ```
  */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
  * `.routePath` can retrieve the path registered within the handler
  *
  * @deprecated
  *
  * Use routePath helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#routepath}
  *
  * @example
  * ```ts
  * app.get('/posts/:id', (c) => {
  *   return c.json({ path: c.req.routePath })
  * })
  * ```
  */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
};

// node_modules/hono/dist/utils/html.js
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = /* @__PURE__ */ __name((value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, "raw");
var resolveCallback = /* @__PURE__ */ __name(async (str, phase, preserveCallbacks, context, buffer) => {
  if (typeof str === "object" && !(str instanceof String)) {
    if (!(str instanceof Promise)) str = str.toString();
    if (str instanceof Promise) str = await str;
  }
  const callbacks = str.callbacks;
  if (!callbacks?.length) return Promise.resolve(str);
  if (buffer) buffer[0] += str;
  else buffer = [str];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context
  }))).then((res) => Promise.all(res.filter(Boolean).map((str2) => resolveCallback(str2, phase, false, context, buffer))).then(() => buffer[0]));
  if (preserveCallbacks) return raw(await resStr, callbacks);
  else return resStr;
}, "resolveCallback");

// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = /* @__PURE__ */ __name((contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, "setDefaultContentType");
var createResponseInstance = /* @__PURE__ */ __name((body, init) => new Response(body, init), "createResponseInstance");
var Context = class {
  static {
    __name(this, "Context");
  }
  #rawRequest;
  #req;
  /**
  * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
  *
  * @see {@link https://hono.dev/docs/api/context#env}
  *
  * @example
  * ```ts
  * // Environment object for Cloudflare Workers
  * app.get('*', async c => {
  *   const counter = c.env.COUNTER
  * })
  * ```
  */
  env = {};
  #var;
  finalized = false;
  /**
  * `.error` can get the error object from the middleware if the Handler throws an error.
  *
  * @see {@link https://hono.dev/docs/api/context#error}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   await next()
  *   if (c.error) {
  *     // do something...
  *   }
  * })
  * ```
  */
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  /**
  * Creates an instance of the Context class.
  *
  * @param req - The Request object.
  * @param options - Optional configuration options for the context.
  */
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  /**
  * `.req` is the instance of {@link HonoRequest}.
  */
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#event}
  * The FetchEvent associated with the current request.
  *
  * @throws Will throw an error if the context does not have a FetchEvent.
  */
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no FetchEvent");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#executionctx}
  * The ExecutionContext associated with the current request.
  *
  * @throws Will throw an error if the context does not have an ExecutionContext.
  */
  get executionCtx() {
    if (this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no ExecutionContext");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#res}
  * The Response object for the current request.
  */
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
  }
  /**
  * Sets the Response object for the current request.
  *
  * @param _res - The Response object to set.
  */
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) _res.headers.append("set-cookie", cookie);
        } else _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
  * `.render()` can create a response within a layout.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   return c.render('Hello!')
  * })
  * ```
  */
  render = /* @__PURE__ */ __name((...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  }, "render");
  /**
  * Sets the layout for the response.
  *
  * @param layout - The layout to set.
  * @returns The layout function.
  */
  setLayout = /* @__PURE__ */ __name((layout) => this.#layout = layout, "setLayout");
  /**
  * Gets the current layout for the response.
  *
  * @returns The current layout function.
  */
  getLayout = /* @__PURE__ */ __name(() => this.#layout, "getLayout");
  /**
  * `.setRenderer()` can set the layout in the custom middleware.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```tsx
  * app.use('*', async (c, next) => {
  *   c.setRenderer((content) => {
  *     return c.html(
  *       <html>
  *         <body>
  *           <p>{content}</p>
  *         </body>
  *       </html>
  *     )
  *   })
  *   await next()
  * })
  * ```
  */
  setRenderer = /* @__PURE__ */ __name((renderer) => {
    this.#renderer = renderer;
  }, "setRenderer");
  /**
  * `.header()` can set headers.
  *
  * @see {@link https://hono.dev/docs/api/context#header}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *
  *   // Append multiple headers using the append option (e.g. Vary)
  *   c.header('Vary', 'Accept-Encoding', { append: true })
  *   c.header('Vary', 'User-Agent', { append: true })
  *
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  header = /* @__PURE__ */ __name((name, value, options) => {
    if (this.finalized && !this.#res.bodyUsed) this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) headers.delete(name);
    else if (options?.append) headers.append(name, value);
    else headers.set(name, value);
  }, "header");
  status = /* @__PURE__ */ __name((status) => {
    this.#status = status;
  }, "status");
  /**
  * `.set()` can set the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   c.set('message', 'Hono is hot!!')
  *   await next()
  * })
  * ```
  */
  set = /* @__PURE__ */ __name((key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  }, "set");
  /**
  * `.get()` can use the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   const message = c.get('message')
  *   return c.text(`The message is "${message}"`)
  * })
  * ```
  */
  get = /* @__PURE__ */ __name((key) => {
    return this.#var ? this.#var.get(key) : void 0;
  }, "get");
  /**
  * `.var` can access the value of a variable.
  *
  * @see {@link https://hono.dev/docs/api/context#var}
  *
  * @example
  * ```ts
  * const result = c.var.client.oneMethod()
  * ```
  */
  get var() {
    if (!this.#var) return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data2, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers();
      for (const [key, value] of new Headers(arg.headers)) if (key === "set-cookie") responseHeaders.append(key, value);
      else responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count = 0;
        for (const k in headers) if (++count > 1 || typeof headers[k] !== "string") {
          responseHeaders = new Headers();
          break;
        }
      }
      if (responseHeaders) for (const k in headers) {
        const v = headers[k];
        if (typeof v === "string") responseHeaders.set(k, v);
        else {
          responseHeaders.delete(k);
          for (const v2 of v) responseHeaders.append(k, v2);
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data2, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  newResponse = /* @__PURE__ */ __name((...args) => this.#newResponse(...args), "newResponse");
  /**
  * `.body()` can return the HTTP response.
  * You can set headers with `.header()` and set HTTP status code with `.status`.
  * This can also be set in `.text()`, `.json()` and so on.
  *
  * @see {@link https://hono.dev/docs/api/context#body}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *   // Set HTTP status code
  *   c.status(201)
  *
  *   // Return the response body
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  body = /* @__PURE__ */ __name((data2, arg, headers) => this.#newResponse(data2, arg, headers), "body");
  /**
  * `.text()` can render text as `Content-Type:text/plain`.
  *
  * @see {@link https://hono.dev/docs/api/context#text}
  *
  * @example
  * ```ts
  * app.get('/say', (c) => {
  *   return c.text('Hello!')
  * })
  * ```
  */
  text = /* @__PURE__ */ __name((text, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
  }, "text");
  /**
  * `.json()` can render JSON as `Content-Type:application/json`.
  *
  * @see {@link https://hono.dev/docs/api/context#json}
  *
  * @example
  * ```ts
  * app.get('/api', (c) => {
  *   return c.json({ message: 'Hello!' })
  * })
  * ```
  */
  json = /* @__PURE__ */ __name((object, arg, headers) => {
    return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
  }, "json");
  html = /* @__PURE__ */ __name((html, arg, headers) => {
    const res = /* @__PURE__ */ __name((html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers)), "res");
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  }, "html");
  /**
  * `.redirect()` can Redirect, default status code is 302.
  *
  * @see {@link https://hono.dev/docs/api/context#redirect}
  *
  * @example
  * ```ts
  * app.get('/redirect', (c) => {
  *   return c.redirect('/')
  * })
  * app.get('/redirect-permanently', (c) => {
  *   return c.redirect('/', 301)
  * })
  * ```
  */
  redirect = /* @__PURE__ */ __name((location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  }, "redirect");
  /**
  * `.notFound()` can return the Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/context#notfound}
  *
  * @example
  * ```ts
  * app.get('/notfound', (c) => {
  *   return c.notFound()
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name(() => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  }, "notFound");
};

// node_modules/hono/dist/compose.js
var compose = /* @__PURE__ */ __name((middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) throw new Error("next() called multiple times");
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context.req.routeIndex = i;
      } else handler = i === middleware.length && next || void 0;
      if (handler) try {
        res = await handler(context, () => dispatch(i + 1));
      } catch (err) {
        if (err instanceof Error && onError) {
          context.error = err;
          res = await onError(err, context);
          isError = true;
        } else throw err;
      }
      else if (context.finalized === false && onNotFound) res = await onNotFound(context);
      if (res && (context.finalized === false || isError)) context.res = res;
      return context;
    }
    __name(dispatch, "dispatch");
  };
}, "compose");

// node_modules/hono/dist/helper/route/index.js
var matchedRoutes = /* @__PURE__ */ __name((c) => c.req[GET_MATCH_RESULT][0].map(([[, route]]) => route), "matchedRoutes");
var routePath = /* @__PURE__ */ __name((c, index) => matchedRoutes(c).at(index ?? c.req.routeIndex)?.path ?? "", "routePath");

// node_modules/hono/dist/router.js
var METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "options",
  "patch",
  "query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
  static {
    __name(this, "UnsupportedPathError");
  }
};

// node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// node_modules/hono/dist/utils/mount.js
var countTrailingSlashes = /* @__PURE__ */ __name((path) => {
  let index = path.length;
  while (index > 0 && path.charCodeAt(index - 1) === 47) index--;
  return path.length - index;
}, "countTrailingSlashes");
var getPathPrefixLength = /* @__PURE__ */ __name((c, pathPrefix, routePath2) => {
  if (!/[:*]/.test(pathPrefix)) return pathPrefix.length;
  const path = c.req.path;
  const matchResult = c.req[GET_MATCH_RESULT];
  const paramNames = /* @__PURE__ */ new Set();
  let length = 0;
  for (const part of splitRoutingPath(pathPrefix)) {
    if (part[0] === ":" && part.endsWith("}?")) throw new Error(`mount(): Optional regular expression parameters are not supported in "${routePath2}".`);
    const pattern = getPattern(part);
    if (pattern && pattern !== "*") {
      const name = pattern[1];
      if (paramNames.has(name)) throw new Error(`mount(): Duplicate path parameter "${name}" in "${routePath2}".`);
      paramNames.add(name);
    }
    if (pattern && pattern !== "*" && pattern[2] !== true) {
      const value = matchResult.length === 2 ? matchResult[1][matchResult[0][c.req.routeIndex][1][pattern[1]]] : matchResult[0][c.req.routeIndex][1][pattern[1]];
      length += value.length + 1;
    } else if (pattern || part.endsWith("*")) {
      const end = path.indexOf("/", length + 1);
      length = end === -1 ? path.length : end;
    } else length += part.length + 1;
  }
  return length;
}, "getPathPrefixLength");
var createMountedRequest = /* @__PURE__ */ __name((c, pathPrefix, routePath2) => {
  if (/[^/]\*$/.test(routePath2)) throw new Error(`mount(): Wildcard must follow "/" in "${routePath2}".`);
  const prefixLength = getPathPrefixLength(c, pathPrefix, routePath2);
  const path = c.req.path.slice(prefixLength) || "/";
  if (prefixLength > c.req.path.length || path[0] !== "/" || /\/(?:\.|%2e){1,2}(?:\/|$)/i.test(path)) throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawUrl = c.req.raw.url;
  if (/^[^/?#]*\/\/[^/?#\\]*[?#\\]/.test(rawUrl)) throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawPathEnd = rawUrl.search(/[?#]/);
  const rawTrailingSlashes = countTrailingSlashes(rawPathEnd === -1 ? rawUrl : rawUrl.slice(0, rawPathEnd));
  if (rawTrailingSlashes > 1 && countTrailingSlashes(c.req.path) === rawTrailingSlashes - 1) throw new HTTPException(400, { message: "Invalid mounted path" });
  const url = new URL(rawUrl);
  url.pathname = path.replace(/[\\\t\n\r]/g, encodeURIComponent);
  if (path.includes("%")) {
    let decoded;
    try {
      decoded = decodeURI(path);
    } catch {
    }
    if (decoded === void 0) {
      if (tryDecode(url.pathname, (value) => decodeURI(value.replace(/%25/g, "%2525"))) !== path) throw new HTTPException(400, { message: "Invalid mounted path" });
    }
  }
  return new Request(url, c.req.raw);
}, "createMountedRequest");

// node_modules/hono/dist/hono-base.js
var notFoundHandler = /* @__PURE__ */ __name((c) => {
  return c.text("404 Not Found", 404);
}, "notFoundHandler");
var errorHandler = /* @__PURE__ */ __name((err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, "errorHandler");
var Hono = class Hono2 {
  static {
    __name(this, "Hono");
  }
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string") this.#path = args1;
        else this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler) => {
          this.#addRoute(methodName, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler of handlers) this.#addRoute(methodName, this.#path, handler);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute("ALL", this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono2({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  /**
  * `.route()` allows grouping other Hono instance in routes.
  *
  * @see {@link https://hono.dev/docs/api/routing#grouping}
  *
  * @param {string} path - base Path
  * @param {Hono} app - other Hono instance
  * @returns {Hono} routed Hono instance
  *
  * @example
  * ```ts
  * const app = new Hono()
  * const app2 = new Hono()
  *
  * app2.get("/user", (c) => c.text("user"))
  * app.route("/api", app2) // GET /api/user
  * ```
  */
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler) handler = r.handler;
      else {
        handler = /* @__PURE__ */ __name(async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res, "handler");
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler, r.basePath);
    });
    return this;
  }
  /**
  * `.basePath()` allows base paths to be specified.
  *
  * @see {@link https://hono.dev/docs/api/routing#base-path}
  *
  * @param {string} path - base Path
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * const api = new Hono().basePath('/api')
  * ```
  */
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
  * `.onError()` handles an error and returns a customized Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#error-handling}
  *
  * @param {ErrorHandler} handler - request Handler for error
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.onError((err, c) => {
  *   console.error(`${err}`)
  *   return c.text('Custom Error Message', 500)
  * })
  * ```
  */
  onError = /* @__PURE__ */ __name((handler) => {
    this.errorHandler = handler;
    return this;
  }, "onError");
  /**
  * `.notFound()` allows you to customize a Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#not-found}
  *
  * @param {NotFoundHandler} handler - request handler for not-found
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.notFound((c) => {
  *   return c.text('Custom 404 Message', 404)
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name((handler) => {
    this.#notFoundHandler = handler;
    return this;
  }, "notFound");
  /**
  * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
  *
  * @deprecated Use `mount()` from `hono/mount` instead. `.mount()` will be removed in v5.
  *
  * @see {@link https://hono.dev/docs/api/hono#mount}
  *
  * @param {string} path - base Path
  * @param {Function} applicationHandler - other Request Handler
  * @param {MountOptions} [options] - options of `.mount()`
  * @returns {Hono} mounted Hono instance
  * @throws {Error} If automatic request rewriting encounters duplicate path parameter names or an optional regular expression parameter.
  * @throws {HTTPException} With status 400 if automatic request rewriting cannot safely preserve the routed path.
  *
  * @example
  * ```ts
  * import { Router as IttyRouter } from 'itty-router'
  * import { Hono } from 'hono'
  * // Create itty-router application
  * const ittyRouter = IttyRouter()
  * // GET /itty-router/hello
  * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
  *
  * const app = new Hono()
  * app.mount('/itty-router', ittyRouter.handle)
  * ```
  *
  * @example
  * ```ts
  * const app = new Hono()
  * // Send the request to another application without modification.
  * app.mount('/app', anotherApp, {
  *   replaceRequest: (req) => req,
  * })
  * ```
  */
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") optionHandler = options;
      else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false) replaceRequest = /* @__PURE__ */ __name((request) => request, "replaceRequest");
        else replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    const defaultReplaceRequest = /* @__PURE__ */ __name((c) => {
      const mountedRoutePath = routePath(c);
      return createMountedRequest(c, mountedRoutePath.replace(/\/?\*$/, ""), mountedRoutePath);
    }, "defaultReplaceRequest");
    const handler = /* @__PURE__ */ __name(async (c, next) => {
      const res = await applicationHandler(replaceRequest ? replaceRequest(c.req.raw) : defaultReplaceRequest(c), ...getOptions(c));
      if (res) return res;
      await next();
    }, "handler");
    this.#addRoute("ALL", mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler, baseRoutePath) {
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler
    };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) return this.errorHandler(err, c);
    throw err;
  }
  #dispatch(request, executionCtx, env, method) {
    if (method === "HEAD") return (async () => new Response(null, await this.#dispatch(request, executionCtx, env, "GET")))();
    const path = this.getPath(request, { env });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized) throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  /**
  * `.fetch()` will be entry point of your app.
  *
  * @see {@link https://hono.dev/docs/api/hono#fetch}
  *
  * @param {Request} request - request Object of request
  * @param {Env} env - env Object
  * @param {ExecutionContext} executionCtx - context of execution
  * @returns {Response | Promise<Response>} response of request
  *
  */
  fetch = /* @__PURE__ */ __name((request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  }, "fetch");
  /**
  * `.request()` is a useful method for testing.
  * You can pass a URL or pathname to send a GET request.
  * app will return a Response object.
  * ```ts
  * test('GET /hello is ok', async () => {
  *   const res = await app.request('/hello')
  *   expect(res.status).toBe(200)
  * })
  * ```
  * @see https://hono.dev/docs/api/hono#request
  */
  request = /* @__PURE__ */ __name((input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  }, "request");
  /**
  * `.fire()` automatically adds a global fetch event listener.
  * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
  * @deprecated
  * Use `fire` from `hono/service-worker` instead.
  * ```ts
  * import { Hono } from 'hono'
  * import { fire } from 'hono/service-worker'
  *
  * const app = new Hono()
  * // ...
  * fire(app)
  * ```
  * @see https://hono.dev/docs/api/hono#fire
  * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
  * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
  */
  fire = /* @__PURE__ */ __name(() => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  }, "fire");
};

// node_modules/hono/dist/router/utils.js
var createNullObject = /* @__PURE__ */ __name(() => /* @__PURE__ */ Object.create(null), "createNullObject");

// node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = /* @__PURE__ */ __name(((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch) return staticMatch;
    const match3 = path2.match(matcher[0]);
    if (!match3) return [[], emptyParam];
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  }), "match");
  this.match = match2;
  return match2(method, path);
}
__name(match, "match");

// node_modules/hono/dist/router/reg-exp-router/node.js
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = "[^]*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/[^]*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1) return 1;
  if (a === "[^]*" || a === "(?:|/[^]*)") return b === "[^]*" ? -1 : 1;
  else if (b === "[^]*" || b === "(?:|/[^]*)") return -1;
  if (a === "[^/]+") return 1;
  else if (b === "[^/]+") return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
__name(compareKey, "compareKey");
var Node = class Node2 {
  static {
    __name(this, "Node");
  }
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index, paramMap, context, keys) {
    let node = this;
    for (let i = 0, len = tokens.length; i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ONLY_WILDCARD_REG_EXP_STR
      ] : [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (new RegExp(regexpStr).test("")) throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr)) throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr)) throw PATH_ERROR;
        }
        keys.push(regexpStr);
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== "[^]*" && regexpStr !== "(?:|/[^]*)") {
            for (const k in node.#children) if ((regexpStr.length > 1 || k.length > 1) && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node2();
        }
        if (name !== "") {
          nextNode.#varIndex ??= context.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        keys.push(token);
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children) if (k.length > 1 && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          nextNode = node.#children[token] = new Node2();
        }
      }
      node = nextNode;
    }
    if (node.#index !== void 0) throw PATH_ERROR;
    node.#index = index;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1) strList.unshift(`#${this.#index}`);
    if (strList.length === 0) return "";
    if (strList.length === 1) return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
};

// node_modules/hono/dist/router/reg-exp-router/trie.js
var Trie = class {
  static {
    __name(this, "Trie");
  }
  #context = { varIndex: 0 };
  #root = new Node();
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    const keys = [];
    if (isStatic) {
      this.#root.insert(path.split(""), -1, [], this.#context, keys);
      this.paths[path] = [
        -1,
        [],
        keys
      ];
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0; ; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./gs) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) if (tokens[j].indexOf(mark) !== -1) {
        tokens[j] = tokens[j].replace(mark, groups[i][1]);
        break;
      }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, keys);
    this.paths[path] = [
      this.#index++,
      paramAssoc,
      keys
    ];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") return [
      /^$/,
      [],
      []
    ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
};

// node_modules/hono/dist/router/reg-exp-router/router.js
function endsWithWildcard(keys) {
  const tail = keys[keys.length - 1];
  return tail === "[^]*" || tail === "(?:|/[^]*)";
}
__name(endsWithWildcard, "endsWithWildcard");
function covers(wildcard, target) {
  const last = wildcard.length - 1;
  for (let i = 0; i < last; i++) if (wildcard[i] !== target[i]) return false;
  return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
__name(covers, "covers");
var RegExpRouter = class {
  static {
    __name(this, "RegExpRouter");
  }
  name = "RegExpRouter";
  #handlers;
  #tries;
  constructor() {
    this.#handlers = { ["ALL"]: [] };
    this.#tries = { ["ALL"]: new Trie() };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler) {
    const handlers = this.#handlers;
    if (!handlers) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    const tries = this.#tries;
    if (!handlers[method]) {
      tries[method] = new Trie();
      handlers[method] = [...handlers["ALL"]];
      for (const p in tries["ALL"].paths) this.#insertPath(method, p);
    }
    if (path === "/*") path = "*";
    const methods = method === "ALL" ? Object.keys(handlers) : [method];
    const paths = checkOptionalParameter(path) || [path];
    for (const path2 of paths) for (const m of methods) {
      if (!tries[m].paths[path2]) this.#insertPath(m, path2);
      handlers[m].push([handler, path2]);
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#handlers)) matchers[method] = this.#buildMatcher(method);
    this.#handlers = this.#tries = void 0;
    return matchers;
  }
  #buildMatcher(method) {
    const handlers = this.#handlers[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    const own = createNullObject();
    const entries = handlers.map(([h, p], i) => {
      (own[p] ??= []).push(i);
      return [h, trie.paths[p][1].reduceRight((map, [key, varIndex]) => {
        map[key] = paramReplacementMap[varIndex];
        return map;
      }, createNullObject())];
    });
    const wildcards = Object.keys(own).filter((p) => endsWithWildcard(trie.paths[p][2]));
    for (const path in trie.paths) {
      const [index, , keys] = trie.paths[path];
      const indexes = [...own[path]];
      for (const p of wildcards) if (p !== path && covers(trie.paths[p][2], keys)) indexes.push(...own[p]);
      const data2 = indexes.sort((a, b) => a - b).map((i) => entries[i]);
      if (index === -1) {
        const last = Math.max(-1, ...data2.flatMap(([, map]) => Object.values(map)));
        staticMap[path] = [data2, last === -1 ? emptyParam : path.match(regexp).slice(0, last + 1)];
      } else handlerData[index] = data2;
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
};

// node_modules/hono/dist/router/smart-router/router.js
var SmartRouter = class {
  static {
    __name(this, "SmartRouter");
  }
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.#routes) throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) router.add(...routes[i2]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
};

// node_modules/hono/dist/router/trie-router/node.js
var emptyParams = createNullObject();
var order = 0;
var Node3 = class Node4 {
  static {
    __name(this, "Node");
  }
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set();
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (nextP === void 0 && p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node4();
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam) possibleKeys.add(pattern[1]);
    }
    curNode.#methods.push({ [method]: {
      handler,
      possibleKeys: [...possibleKeys],
      score: ++order
    } });
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
          const key = handlerSet.possibleKeys[i2];
          handlerSet.params[key] = params?.[key] && !i2 ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern === "*") {
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true) continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              if (!Object.hasOwn(params, name)) params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            if (!Object.hasOwn(params, name)) params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1]) handlerSets.sort((a, b) => {
      return a.score - b.score;
    });
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
};

// node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
  static {
    __name(this, "TrieRouter");
  }
  name = "TrieRouter";
  #node = new Node3();
  add(method, path, handler) {
    for (const result of checkOptionalParameter(path) || [path]) this.#node.insert(method, result, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};

// node_modules/hono/dist/hono.js
var Hono3 = class extends Hono {
  static {
    __name(this, "Hono");
  }
  /**
  * Creates an instance of the Hono class.
  *
  * @param options - Optional configuration options for the Hono instance.
  */
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
  }
};

// public/bookmarks.json
var bookmarks_default = {
  sites: [
    { name: "\u6211\u7684\u535A\u5BA2", url: "https://home.mhzun.top", icon: "/sites/home.jpg", desc: "\u8BB0\u5F55\u4E0E\u5206\u4EAB" },
    { name: "\u6211\u7684\u7F51\u76D8", url: "https://pan.mhzun.top", icon: "/sites/pan.svg", desc: "\u6587\u4EF6\u5B58\u50A8" },
    { name: "\u6211\u7684\u7A0B\u5E8F", url: "https://git.mhzun.top", icon: "/sites/git.png", desc: "\u4EE3\u7801\u4ED3\u5E93" },
    { name: "\u591A\u4EBA\u7F16\u8F91\u5E73\u53F0", url: "https://work.mhzun.top", icon: "/sites/work.svg", desc: "\u534F\u540C\u529E\u516C" }
  ],
  bookmarks: [
    { name: "\u767E\u5EA6", url: "https://www.baidu.com", icon: "/icons/baidu.png", desc: "\u56FD\u5185\u641C\u7D22" },
    { name: "GitHub", url: "https://github.com", icon: "/icons/github.png", desc: "\u4EE3\u7801\u6258\u7BA1" },
    { name: "B\u7AD9", url: "https://www.bilibili.com", icon: "/icons/bilibili.png", desc: "\u89C6\u9891\u5F39\u5E55" },
    { name: "\u77E5\u4E4E", url: "https://www.zhihu.com", icon: "/icons/zhihu.png", desc: "\u95EE\u7B54\u793E\u533A" },
    { name: "\u5FAE\u535A", url: "https://weibo.com", icon: "/icons/weibo.png", desc: "\u793E\u4EA4\u5A92\u4F53" },
    { name: "\u90AE\u7BB1", url: "https://mail.qq.com", icon: "/icons/mail.png", desc: "QQ \u90AE\u7BB1" },
    { name: "\u7F51\u76D8", url: "https://pan.baidu.com", icon: "/icons/pan.ico", desc: "\u6587\u4EF6\u5B58\u50A8" },
    { name: "\u7FFB\u8BD1", url: "https://translate.google.com", icon: "/icons/translate.svg", desc: "\u5728\u7EBF\u7FFB\u8BD1" },
    { name: "MDN", url: "https://developer.mozilla.org/zh-CN/", icon: "/icons/github.png", desc: "\u5F00\u53D1\u6587\u6863" },
    { name: "V2EX", url: "https://www.v2ex.com", icon: "/icons/zhihu.png", desc: "\u521B\u610F\u793E\u533A" },
    { name: "\u8BED\u96C0", url: "https://www.yuque.com", icon: "/icons/mail.png", desc: "\u6587\u6863\u77E5\u8BC6\u5E93" },
    { name: "\u4E91\u8BA1\u7B97", url: "https://dash.cloudflare.com", icon: "/icons/translate.svg", desc: "CF \u63A7\u5236\u53F0" },
    { name: "\u817E\u8BAF\u7F51", url: "https://www.qq.com", icon: "", desc: "\u65B0\u95FB\u8D44\u8BAF" },
    { name: "\u6DD8\u5B9D", url: "https://www.taobao.com", icon: "", desc: "\u8D2D\u7269" },
    { name: "\u4EAC\u4E1C", url: "https://www.jd.com", icon: "", desc: "\u8D2D\u7269" },
    { name: "\u6398\u91D1", url: "https://juejin.cn", icon: "", desc: "\u5F00\u53D1\u8005\u793E\u533A" },
    { name: "\u5C11\u6570\u6D3E", url: "https://sspai.com", icon: "", desc: "\u54C1\u8D28\u751F\u6D3B" },
    { name: "\u7F51\u6613\u4E91\u97F3\u4E50", url: "https://music.163.com", icon: "", desc: "\u97F3\u4E50" },
    { name: "12306", url: "https://www.12306.cn", icon: "", desc: "\u94C1\u8DEF\u8D2D\u7968" },
    { name: "\u8C46\u74E3", url: "https://www.douban.com", icon: "", desc: "\u4E66\u5F71\u97F3" },
    { name: "\u963F\u91CC\u4E91", url: "https://www.aliyun.com", icon: "", desc: "\u4E91\u670D\u52A1" },
    { name: "\u817E\u8BAF\u4E91", url: "https://cloud.tencent.com", icon: "", desc: "\u4E91\u670D\u52A1" },
    { name: "\u98DE\u4E66", url: "https://www.feishu.cn", icon: "", desc: "\u534F\u540C\u529E\u516C" },
    { name: "\u6296\u97F3", url: "https://www.douyin.com", icon: "", desc: "\u77ED\u89C6\u9891" },
    { name: "CSDN", url: "https://www.csdn.net", icon: "", desc: "\u6280\u672F\u535A\u5BA2" },
    { name: "\u83DC\u9E1F\u6559\u7A0B", url: "https://www.runoob.com", icon: "", desc: "\u7F16\u7A0B\u6559\u7A0B" },
    { name: "QQ\u97F3\u4E50", url: "https://y.qq.com", icon: "", desc: "\u97F3\u4E50" },
    { name: "\u817E\u8BAF\u89C6\u9891", url: "https://v.qq.com", icon: "", desc: "\u89C6\u9891" }
  ]
};

// public/site-info.json
var site_info_default = {
  pageTitle: "\u6B22\u8FCE\u8BBF\u95EE Mohuanzun \u7684\u4E3B\u9875",
  welcomeHome: "\u6B22\u8FCE\u8BBF\u95EE Mohuanzun \u7684\u4E3B\u9875",
  welcomeHomeEn: "WELCOME TO MY HOMEPAGE",
  welcomeSearch: "\u6B22\u8FCE\u56DE\u6765\uFF0C\u641C\u7D22\u4E9B\u4EC0\u4E48",
  welcomeSearchEn: "WELCOME BACK, WHAT ARE YOU SEARCHING FOR",
  switchToSearch: "\u70B9\u51FB\u6B64\u5904\u5207\u6362\u6210\u9996\u9875\u6A21\u5F0F",
  switchToHome: "\u70B9\u51FB\u6B64\u5904\u8FD4\u56DE\u4E2A\u4EBA\u4E3B\u9875"
};

// public/personal.json
var personal_default = {
  title: "\u5173\u4E8E\u6211",
  lines: [
    "\u8FD9\u91CC\u662F\u4E2A\u4EBA\u9875\u7684\u4E2D\u95F4\u5185\u5BB9\u533A\u3002",
    "\u7F16\u8F91 public/personal.json \u91CC\u7684 title \u548C lines\uFF0C\u5C31\u80FD\u6362\u6210\u4F60\u81EA\u5DF1\u7684\u5185\u5BB9\uFF0C\u4E0D\u7528\u6539\u4EE3\u7801\u3002"
  ]
};

// src/app.ts
var data = bookmarks_default;
var info = site_info_default;
var personal = personal_default;
function iconOf(s) {
  if (s.icon) return s.icon;
  const ch = (s.name || "?").charAt(0);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#64748b"/><text x="32" y="43" font-size="30" text-anchor="middle" fill="#ffffff" font-family="sans-serif">' + ch + "</text></svg>";
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
__name(iconOf, "iconOf");
function host(url) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
__name(host, "host");
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
__name(esc, "esc");
function card(s) {
  const icon = iconOf(s);
  return `<a class="nav-card" href="${esc(s.url)}" target="_blank" rel="noopener" style="--mark-url: url('${icon}')">
    <div class="nav-card-head">
      <img class="nav-card-icon" src="${icon}" alt="">
      <div class="nav-card-heading">
        <div class="nav-card-title">${esc(s.name)}</div>
        <div class="nav-card-tag">${esc(s.desc)}</div>
      </div>
    </div>
    <div class="nav-card-body"><div class="nav-card-url">${esc(host(s.url))}</div></div>
  </a>`;
}
__name(card, "card");
var siteCards = data.sites.map(card).join("");
var bookmarkCards = data.bookmarks.map(card).join("");
var searchData = JSON.stringify([...data.sites, ...data.bookmarks]);
var uiText = JSON.stringify({
  switchToSearch: info.switchToSearch,
  switchToHome: info.switchToHome,
  welcomeHome: info.welcomeHome,
  welcomeHomeEn: info.welcomeHomeEn,
  welcomeSearch: info.welcomeSearch,
  welcomeSearchEn: info.welcomeSearchEn
});
var app = new Hono3();
app.get("/", (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="zh-CN" data-folio-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(info.pageTitle)}</title>
  <link rel="stylesheet" href="/folio.css">
  <style>
    /* \u8D34\u5408\u58C1\u7EB8\u7684\u51B7\u7070\u84DD\u5F3A\u8C03\u8272\uFF0C\u6362\u80CC\u666F\u65F6\u7531\u6D4F\u89C8\u5668\u53D6\u8272\u8986\u76D6 */
    :root { --nav-accent: linear-gradient(135deg, #7c8a9c, #475569); --nav-accent-solid: #64748b; --nav-accent-text: #fff; }
    [data-folio-theme="dark"] { --nav-accent: linear-gradient(135deg, #94a3b8, #64748b); --nav-accent-solid: #94a3b8; }

    body.f-body { background: url('/bg.webp') center center / cover no-repeat fixed; }
    #customBg {
      position: fixed; inset: 0; z-index: -1;
      background-size: cover; background-position: center; background-repeat: no-repeat;
      display: none;
    }
    .f-app { background: transparent; }
    .f-app::before {
      content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 0;
      background: rgba(248, 250, 252, .55);
    }
    [data-folio-theme="dark"] .f-app::before { background: rgba(15, 20, 30, .62); }
    .f-main { position: relative; z-index: 1; padding: 56px 0 60px; overflow-y: auto; }

    /* \u6B22\u8FCE\u8BED\uFF1A\u51B7\u7070\u84DD\uFF0C\u8D34\u5408\u58C1\u7EB8 */
    .welcome {
      text-align: center; margin: 4px 4px 30px;
      font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
      font-size: clamp(26px, 5vw, 40px); font-weight: 700; letter-spacing: 1px; color: #475569;
    }
    .welcome small {
      display: block; margin-top: 10px; font-size: 14px; font-weight: 400;
      letter-spacing: 3px; color: #7c8a9c;
    }
    [data-folio-theme="dark"] .welcome { color: #cbd5e1; }
    [data-folio-theme="dark"] .welcome small { color: #94a3b8; }

    /* \u6A21\u5F0F\u5207\u6362\u6309\u94AE */
    .mode-btn {
      display: block; margin: 0 auto 30px; padding: 9px 20px;
      border: 1px solid var(--f-border); border-radius: 11px;
      background: var(--f-surface); color: var(--f-text-2);
      font-size: 13px; font-family: inherit; cursor: pointer;
      box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
      transition: transform .25s cubic-bezier(.4,0,.2,1), border-color .25s, color .25s, box-shadow .25s;
    }
    .mode-btn:hover { transform: translateY(-2px); border-color: var(--nav-accent-solid); color: var(--f-text); box-shadow: var(--f-shadow-hover); }
    .mode-btn:active { transform: scale(.96); }

    /* \u6A21\u5F0F\uFF1A
       \u4E2A\u4EBA\u9875\uFF08mode-home\uFF09\uFF1A\u6B22\u8FCE\u8BED + \u6211\u7684\u7F51\u7AD9 + \u4E2D\u95F4\u5185\u5BB9 + \u6211\u7684\u4E66\u7B7E\uFF0C\u65E0\u641C\u7D22\u6846
       \u9996\u9875\u6A21\u5F0F\uFF08mode-search\uFF09\uFF1A\u6B22\u8FCE\u8BED + \u641C\u7D22\u6846 + \u6211\u7684\u7F51\u7AD9 + \u6211\u7684\u4E66\u7B7E\uFF0C\u4E24\u4E2A\u533A\u5757\u90FD\u5728 */
    body.mode-home .searchbar { display: none; }
    body.mode-search .personal-zone { display: none; }
    body.mode-search .searchbar { margin-bottom: 16px; }
    /* \u9996\u9875\u6A21\u5F0F\u7684\u8FD4\u56DE\u6309\u94AE\u79FB\u8FDB\u53F3\u4E0B\u89D2\u60AC\u6D6E\u7EC4\uFF0C\u9875\u9762\u4E2D\u95F4\u4E0D\u518D\u663E\u793A */
    body.mode-search .mode-btn { display: none; }

    /* \u4E2A\u4EBA\u9875\u4E2D\u95F4\u5185\u5BB9\u533A */
    .personal-zone { margin: 6px 14px 30px; }
    .personal-zone .zone-title { font-size: 17px; font-weight: 600; color: var(--f-text); margin-bottom: 12px; }
    .personal-zone .zone-card {
      padding: 20px 22px;
      border: 1.5px solid var(--f-border); border-radius: 14px;
      background: var(--f-surface); box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
    }
    .personal-zone .zone-card p { margin: 0 0 8px; font-size: 14px; line-height: 1.7; color: var(--f-text-2); }
    .personal-zone .zone-card p:last-child { margin-bottom: 0; }

    /* \u641C\u7D22\u6846 */
    /* \u62AC\u9AD8\u5C42\u7EA7\uFF1A\u641C\u7D22\u6846\u6574\u5757\u8981\u76D6\u5728\u4E0B\u9762\u7684\u7F51\u7AD9\u680F\u4E4B\u4E0A\uFF0C\u5426\u5219\u5C55\u5F00\u7684\u4E0B\u62C9\u4F1A\u88AB\u5361\u7247\u6321\u4F4F */
    .searchbar { position: relative; z-index: 10; max-width: 680px; margin: 0 auto 34px; padding: 0 14px; }
    .search-row {
      display: flex; align-items: center; gap: 8px;
      padding: 8px 8px 8px 16px;
      border: 1.5px solid var(--f-border); border-radius: 16px;
      background: var(--f-surface); box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
      transition: border-color .3s ease, box-shadow .3s ease, transform .3s cubic-bezier(.4,0,.2,1);
    }
    .search-row:hover { transform: translateY(-2px); box-shadow: var(--f-shadow-hover); }
    .search-row:focus-within {
      border-color: var(--nav-accent-solid);
      box-shadow: 0 0 0 4px var(--f-brand-ring), var(--f-shadow-hover);
      transform: translateY(-2px);
    }
    .search-icon {
      width: 20px; height: 20px; flex: 0 0 auto; color: var(--f-text-3);
      transition: color .3s ease, transform .3s ease;
    }
    .search-row:focus-within .search-icon { color: var(--nav-accent-solid); transform: scale(1.12); }
    .search-input {
      flex: 1 1 auto; min-width: 0; border: 0; outline: 0; background: transparent;
      color: var(--f-text); font-size: 14px; font-family: inherit;
    }
    .search-input::placeholder { color: var(--f-text-3); transition: color .3s; }
    .search-input:focus::placeholder { color: var(--f-text-2); }

    /* \u81EA\u5B9A\u4E49\u641C\u7D22\u5F15\u64CE\u4E0B\u62C9 */
    .engine-picker { position: relative; flex: 0 0 auto; }
    .engine-trigger {
      display: flex; align-items: center; gap: 6px;
      min-width: 74px; justify-content: space-between;
      border: 1px solid var(--f-border); border-radius: 9px;
      background: var(--f-bg); color: var(--f-text-2);
      font-size: 13px; font-family: inherit; padding: 7px 9px;
      cursor: pointer; outline: 0;
      transition: transform .25s cubic-bezier(.4,0,.2,1), border-color .25s, color .25s, box-shadow .25s;
    }
    .engine-trigger:hover { transform: translateY(-2px); border-color: var(--nav-accent-solid); color: var(--f-text); box-shadow: 0 6px 14px -8px var(--nav-accent-solid); }
    .engine-arrow { width: 12px; height: 12px; transition: transform .28s cubic-bezier(.4,0,.2,1); }
    .engine-picker.open .engine-arrow { transform: rotate(180deg); }
    .engine-menu {
      position: absolute; right: 0; top: calc(100% + 10px);
      min-width: 122px; padding: 6px;
      border: 1px solid var(--f-border); border-radius: 13px;
      background: var(--f-surface-solid); box-shadow: var(--f-shadow-hover);
      opacity: 0; transform: translateY(-10px) scale(.95); transform-origin: top right; pointer-events: none;
      transition: opacity .22s ease, transform .28s cubic-bezier(.16,1,.3,1); z-index: 25;
    }
    .engine-picker.open .engine-menu { opacity: 1; transform: none; pointer-events: auto; }
    .engine-option {
      display: flex; align-items: center; gap: 9px;
      padding: 9px 10px; border-radius: 9px;
      font-size: 13px; color: var(--f-text); cursor: pointer;
      transition: background .2s, transform .2s;
      animation: engineIn .3s ease backwards;
    }
    .engine-option::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--f-text-3); flex: 0 0 auto; transition: background .2s, box-shadow .2s; }
    .engine-option:hover { background: var(--f-brand-tint); transform: translateX(3px); }
    .engine-option.selected { color: var(--nav-accent-solid); font-weight: 600; }
    .engine-option.selected::before { background: var(--nav-accent-solid); box-shadow: 0 0 0 3px var(--f-brand-ring); }
    @keyframes engineIn { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: none; } }

    .search-btn {
      flex: 0 0 auto; border: 0; border-radius: 11px; padding: 9px 18px;
      background: var(--nav-accent); color: var(--nav-accent-text);
      font-size: 13px; font-weight: 500; font-family: inherit; cursor: pointer;
      background-size: 200% 100%;
      transition: background-position .4s ease, transform .2s ease, box-shadow .3s ease, filter .3s ease;
    }
    .search-btn:hover { background-position: 100% 0; transform: translateY(-1px); filter: brightness(1.08); box-shadow: 0 6px 16px -6px var(--nav-accent-solid); }
    .search-btn:active { transform: scale(.96); }

    .suggest {
      display: none; position: absolute; left: 14px; right: 14px;
      top: calc(100% + 8px); z-index: 20;
      overflow: hidden; padding: 6px;
      border: 1px solid var(--f-border); border-radius: 14px;
      background: var(--f-surface-solid); box-shadow: var(--f-shadow-hover);
      opacity: 0; transform: translateY(-8px);
      transition: opacity .22s ease, transform .22s ease;
    }
    .suggest.show { opacity: 1; transform: translateY(0); }
    .sug-item {
      display: flex; align-items: center; gap: 10px;
      padding: 7px 10px; border-radius: 9px;
      color: var(--f-text); cursor: pointer;
      animation: sugIn .3s ease backwards; transition: background .2s;
    }
    @keyframes sugIn { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: none; } }
    .sug-item:hover, .sug-item.active { background: var(--f-brand-tint); }
    .sug-icon { width: 22px; height: 22px; object-fit: contain; flex: 0 0 auto; border-radius: 6px; }
    .sug-name { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sug-desc { margin-left: auto; font-size: 12px; color: var(--f-text-3); flex: 0 0 auto; }
    .sug-badge { margin-left: auto; font-size: 11px; padding: 2px 7px; border-radius: 6px; background: var(--f-brand-tint); color: var(--nav-accent-solid); flex: 0 0 auto; }

    .section-title { font-size: 17px; font-weight: 600; margin: 4px 14px 12px; color: var(--f-text); }
    .f-list {
      display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
      align-content: start; height: auto; overflow: visible; gap: 16px; padding: 12px 14px 28px;
    }
    /* \u4E66\u7B7E\uFF1A\u5DE6\u53F3\u5404\u7559 40px\uFF0C\u9996\u5C3E\u5361\u7247\u4E0D\u8D34\u8FB9\u88C1\u5207\uFF0C\u4E5F\u4E0D\u50CF\u6574\u5217\u5360\u4F4D\u90A3\u4E48\u7A7A */
    .bookmark-strip {
      display: grid; grid-auto-flow: column; grid-template-rows: repeat(2, auto);
      grid-auto-columns: clamp(180px, calc((100vw - 120px) / 4.6), 250px);
      gap: 14px; overflow-x: auto; overscroll-behavior-x: contain;
      padding: 12px 40px 14px; scrollbar-width: none; cursor: grab; user-select: none;
    }
    .bookmark-strip:active { cursor: grabbing; }
    .bookmark-strip::-webkit-scrollbar { display: none; }
    .bookmark-strip .nav-card { min-height: 92px; padding: 13px; }

    .nav-card {
      --mark-url: none; position: relative; overflow: hidden;
      display: flex; flex-direction: column; justify-content: center; gap: 12px;
      padding: 16px; min-height: 112px; text-decoration: none;
      border: 1.5px solid var(--f-border); border-radius: 14px; background: var(--f-surface);
      box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
      transition: transform .3s cubic-bezier(.4,0,.2,1), box-shadow .3s cubic-bezier(.4,0,.2,1);
    }
    .nav-card:hover { transform: translateY(-4px) scale(1.02); box-shadow: var(--f-shadow-hover); }
    .nav-card::after {
      content: ""; position: absolute; bottom: -14px; right: -6px; width: 96px; height: 76px;
      background-image: var(--mark-url);
      background-repeat: no-repeat; background-position: center; background-size: contain;
      filter: blur(4px) saturate(1.2); opacity: .22; transform: rotate(10deg); border-radius: 12px;
      pointer-events: none; z-index: 1;
    }
    .nav-card-head, .nav-card-body { position: relative; z-index: 2; }
    .nav-card-head { display: flex; align-items: center; gap: 12px; }
    .nav-card-icon { width: 40px; height: 40px; object-fit: contain; flex: 0 0 auto; }
    .nav-card-title { font-size: 16px; font-weight: 600; color: var(--f-text); }
    .nav-card-tag { font-size: 12px; color: var(--f-text-3); margin-top: 2px; }
    .nav-card-url { font-size: 13px; color: var(--f-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* \u53F3\u4E0B\u89D2\u60AC\u6D6E\u6309\u94AE\uFF1A\u4E3B\u9898\u6309\u94AE\u56FA\u5B9A\u5728\u53F3\u4E0B\u89D2\uFF0C\u7F16\u8F91\u6309\u94AE\u6D6E\u5728\u5B83\u6B63\u4E0A\u65B9 */
    .fab-group { position: fixed; right: 22px; bottom: 22px; z-index: 30; }
    .fab {
      display: flex; align-items: center; justify-content: center;
      width: 46px; height: 46px;
      border: 1px solid var(--f-border); border-radius: 14px;
      background: var(--f-surface); color: var(--f-text); font-size: 19px;
      box-shadow: var(--f-shadow-card);
      -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
      cursor: pointer;
      transition: transform .25s cubic-bezier(.4,0,.2,1), box-shadow .25s, background .25s;
    }
    .fab:hover { transform: translateY(-3px) scale(1.06) rotate(-6deg); box-shadow: var(--f-shadow-hover); }
    .fab:active { transform: scale(.94); }
    .fab-edit {
      position: absolute; right: 0; bottom: 56px;
      opacity: 0; transform: translateY(10px) scale(.9); pointer-events: none;
      transition: opacity .25s ease, transform .25s cubic-bezier(.4,0,.2,1), box-shadow .25s, background .25s;
    }
    .fab-edit.show { opacity: 1; transform: none; pointer-events: auto; }
    .fab-edit.show:hover { transform: translateY(-3px) scale(1.06) rotate(-6deg); box-shadow: var(--f-shadow-hover); }
    /* \u8FD4\u56DE\u4E2A\u4EBA\u4E3B\u9875\u6309\u94AE\uFF1A\u53EA\u5728\u9996\u9875\u6A21\u5F0F\u751F\u6548\uFF0C\u85CF\u5728\u4E3B\u9898\u6309\u94AE\u4E0A\u65B9\u7B2C\u4E8C\u683C */
    .fab-home {
      position: absolute; right: 0; bottom: 110px;
      opacity: 0; transform: translateY(10px) scale(.9); pointer-events: none;
      transition: opacity .25s ease, transform .25s cubic-bezier(.4,0,.2,1), box-shadow .25s, background .25s;
    }
    body.mode-home .fab-home { display: none; }
    .fab-home.show { opacity: 1; transform: none; pointer-events: auto; }
    .fab-home.show:hover { transform: translateY(-3px) scale(1.06) rotate(-6deg); box-shadow: var(--f-shadow-hover); }

    /* \u80CC\u666F\u7F16\u8F91\u5F39\u7A97 */
    .bg-modal {
      display: none; position: fixed; inset: 0; z-index: 50;
      align-items: center; justify-content: center;
      background: rgba(0,0,0,.35); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
    }
    .bg-modal.show { display: flex; animation: fadeIn .2s ease; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .bg-panel {
      width: min(420px, 90vw); padding: 24px; border-radius: 18px;
      background: var(--f-surface-solid); box-shadow: 0 24px 60px rgba(0,0,0,.25);
      animation: panelIn .3s cubic-bezier(.16,1,.3,1);
    }
    @keyframes panelIn { from { opacity: 0; transform: translateY(16px) scale(.97); } to { opacity: 1; transform: none; } }
    .bg-panel h3 { margin: 0 0 6px; font-size: 17px; color: var(--f-text); }
    .bg-panel p { margin: 0 0 18px; font-size: 12px; color: var(--f-text-3); line-height: 1.6; }
    .bg-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .bg-btn {
      border: 0; border-radius: 10px; padding: 10px 16px;
      font-size: 13px; font-family: inherit; cursor: pointer; transition: transform .2s, filter .2s;
    }
    .bg-btn:hover { transform: translateY(-1px); filter: brightness(1.05); }
    .bg-btn.primary { background: var(--nav-accent); color: var(--nav-accent-text); }
    .bg-btn.ghost { background: var(--f-bg); color: var(--f-text-2); border: 1px solid var(--f-border); }
    .bg-close { float: right; border: 0; background: none; color: var(--f-text-3); font-size: 20px; cursor: pointer; line-height: 1; }
    .bg-close:hover { color: var(--f-text); }

    @media (max-width: 1200px) {
      .f-list { grid-template-columns: repeat(2, 1fr); }
      .bookmark-strip { grid-auto-columns: clamp(180px, 34vw, 260px); }
    }
    @media (max-width: 768px) {
      .f-list { grid-template-columns: repeat(2, 1fr); }
      .bookmark-strip { grid-auto-columns: clamp(170px, 44vw, 240px); }
    }
    @media (max-width: 600px) {
      .f-main { padding: 36px 0 48px; }
      .f-list { gap: 12px; padding: 12px 10px 24px; }
      .bookmark-strip { gap: 10px; padding: 12px 20px 14px; grid-template-rows: repeat(2, auto); grid-auto-columns: 68vw; }
      .nav-card { min-height: 88px; padding: 13px; }
      .searchbar { padding: 0 10px; }
      .search-btn { padding: 9px 13px; }
      .fab-group { right: 14px; bottom: 14px; }
    }
  </style>
</head>
<body class="f-body mode-home">
  <div id="customBg"></div>
  <div class="f-app">
    <main class="f-main">
      <div class="welcome" id="welcome"><span id="welcomeText">${esc(info.welcomeHome)}</span><small id="welcomeEn">${esc(info.welcomeHomeEn)}</small></div>

      <div class="searchbar">
        <div class="search-row">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>
          <input class="search-input" id="searchInput" type="text" placeholder="\u641C\u7D22\u4E9B\u4EC0\u4E48\u2026" autocomplete="off">
          <div class="engine-picker" id="enginePicker">
            <button type="button" class="engine-trigger" id="engineTrigger">
              <span id="engineLabel">\u767E\u5EA6</span>
              <svg class="engine-arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.5 6 8.5 10 4.5"/></svg>
            </button>
            <div class="engine-menu" id="engineMenu">
              <div class="engine-option" data-val="baidu" style="animation-delay:30ms">\u767E\u5EA6</div>
              <div class="engine-option" data-val="google" style="animation-delay:60ms">Google</div>
              <div class="engine-option" data-val="bing" style="animation-delay:90ms">Bing</div>
              <div class="engine-option" data-val="sogou" style="animation-delay:120ms">\u641C\u72D7</div>
            </div>
          </div>
          <button class="search-btn" id="searchBtn">\u641C\u7D22</button>
        </div>
        <div class="suggest" id="suggest"></div>
      </div>

      <button class="mode-btn" id="modeBtn">${esc(info.switchToSearch)}</button>

      <div class="section-title">\u{1F310} \u6211\u7684\u7F51\u7AD9</div>
      <div class="f-list">${siteCards}</div>

      <div class="personal-zone">
        <div class="zone-title">${esc(personal.title)}</div>
        <div class="zone-card">${personal.lines.map((line) => `<p>${esc(line)}</p>`).join("")}</div>
      </div>

      <div class="section-title">\u{1F516} \u6211\u7684\u4E66\u7B7E</div>
      <div class="bookmark-strip" id="bookmarkStrip">${bookmarkCards}</div>
    </main>
  </div>

  <div class="fab-group">
    <button class="fab fab-home" id="homeBtn" title="\u8FD4\u56DE\u4E2A\u4EBA\u4E3B\u9875">\u{1F3E0}</button>
    <button class="fab fab-edit" id="editBgBtn" title="\u81EA\u5B9A\u4E49\u80CC\u666F">\u{1F3A8}</button>
    <button class="fab" id="themeBtn" title="\u5207\u6362\u4E3B\u9898">\u{1F319}</button>
  </div>

  <div class="bg-modal" id="bgModal">
    <div class="bg-panel">
      <button class="bg-close" id="bgClose" title="\u5173\u95ED">\xD7</button>
      <h3>\u81EA\u5B9A\u4E49\u80CC\u666F</h3>
      <p>\u56FE\u7247\u53EA\u4FDD\u5B58\u5728\u5F53\u524D\u6D4F\u89C8\u5668\u672C\u5730\uFF0C\u4E0D\u4F1A\u4E0A\u4F20\u5230\u670D\u52A1\u5668\u3002\u6E05\u9664\u6D4F\u89C8\u5668\u6570\u636E\u4F1A\u4E00\u5E76\u5220\u9664\u3002</p>
      <div class="bg-actions">
        <button class="bg-btn primary" id="pickBgBtn">\u9009\u62E9\u56FE\u7247</button>
        <button class="bg-btn ghost" id="resetBgBtn">\u6062\u590D\u9ED8\u8BA4</button>
      </div>
      <input type="file" id="bgFile" accept="image/*" hidden>
    </div>
  </div>

  <script src="/folio.js"><\/script>
  <script>
    Folio.theme.init();
    var themeBtn = document.getElementById('themeBtn');
    function syncTheme() {
      var dark = Folio.theme.get() === 'dark';
      themeBtn.textContent = dark ? '\u2600\uFE0F' : '\u{1F319}';
      themeBtn.title = dark ? '\u5207\u6362\u5230\u6D45\u8272' : '\u5207\u6362\u5230\u6DF1\u8272';
    }
    themeBtn.addEventListener('click', function () {
      Folio.theme.set(Folio.theme.get() === 'dark' ? 'light' : 'dark');
      syncTheme();
    });
    syncTheme();

    /* \u53F3\u4E0B\u89D2\uFF1A\u9F20\u6807\u5728\u4E3B\u9898\u6309\u94AE\u6216\u7F16\u8F91\u6309\u94AE\u4E0A\u5C31\u9732\u51FA\u7F16\u8F91\u6309\u94AE\uFF0C\u4E24\u4E2A\u90FD\u79BB\u5F00\u624D\u6536\u8D77 */
    var editBtn = document.getElementById('editBgBtn');
    var homeBtn = document.getElementById('homeBtn');
    var fabTimer = null;
    function showEdit() {
      clearTimeout(fabTimer);
      editBtn.classList.add('show');
      homeBtn.classList.add('show');
    }
    function hideEditLater() {
      clearTimeout(fabTimer);
      fabTimer = setTimeout(function () {
        if (!editBtn.matches(':hover') && !homeBtn.matches(':hover') && !themeBtn.matches(':hover')) {
          editBtn.classList.remove('show');
          homeBtn.classList.remove('show');
        }
      }, 180);
    }
    themeBtn.addEventListener('mouseenter', showEdit);
    themeBtn.addEventListener('mouseleave', hideEditLater);
    editBtn.addEventListener('mouseenter', showEdit);
    editBtn.addEventListener('mouseleave', hideEditLater);
    homeBtn.addEventListener('mouseenter', showEdit);
    homeBtn.addEventListener('mouseleave', hideEditLater);

    /* ===== \u80CC\u666F\uFF1A\u672C\u5730\u7F13\u5B58 + \u4ECE\u56FE\u7247\u53D6\u4E3B\u9898\u8272\u7ED9\u641C\u7D22\u6309\u94AE\u7528 ===== */
    var BG_KEY = 'mhzun_nav_bg';
    var customBg = document.getElementById('customBg');
    var rootStyle = document.documentElement.style;
    var DEFAULT_BG = '/bg.webp';

    function accentFromImage(src) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas');
          c.width = 12; c.height = 12;
          var ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, 12, 12);
          var d = ctx.getImageData(0, 0, 12, 12).data;
          var r = 0, g = 0, b = 0, n = 0;
          for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
          r = r / n; g = g / n; b = b / n;
          var lum = 0.299 * r + 0.587 * g + 0.114 * b;
          function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
          if (lum > 128) { var k = 128 / Math.max(lum, 1); r *= k; g *= k; b *= k; }
          var solid = 'rgb(' + clamp(r) + ',' + clamp(g) + ',' + clamp(b) + ')';
          var light = 'rgb(' + clamp(r + 34) + ',' + clamp(g + 34) + ',' + clamp(b + 34) + ')';
          rootStyle.setProperty('--nav-accent', 'linear-gradient(135deg,' + light + ',' + solid + ')');
          rootStyle.setProperty('--nav-accent-solid', solid);
          rootStyle.setProperty('--nav-accent-text', '#fff');
        } catch (e) {}
      };
      img.src = src;
    }
    function resetAccent() {
      rootStyle.removeProperty('--nav-accent');
      rootStyle.removeProperty('--nav-accent-solid');
      rootStyle.removeProperty('--nav-accent-text');
      accentFromImage(DEFAULT_BG);
    }
    resetAccent();

    function applyBg(dataUrl) {
      if (dataUrl) {
        customBg.style.backgroundImage = 'url("' + dataUrl + '")';
        customBg.style.display = 'block';
      } else {
        customBg.style.backgroundImage = '';
        customBg.style.display = 'none';
      }
    }
    try {
      var savedBg = localStorage.getItem(BG_KEY);
      if (savedBg) { applyBg(savedBg); accentFromImage(savedBg); }
    } catch (e) {}

    var bgModal = document.getElementById('bgModal');
    editBtn.addEventListener('click', function () { bgModal.classList.add('show'); });
    document.getElementById('bgClose').addEventListener('click', function () { bgModal.classList.remove('show'); });
    bgModal.addEventListener('click', function (e) { if (e.target === bgModal) bgModal.classList.remove('show'); });
    document.getElementById('pickBgBtn').addEventListener('click', function () { document.getElementById('bgFile').click(); });
    document.getElementById('bgFile').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          var maxW = 1600;
          var scale = Math.min(1, maxW / img.width);
          var canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          var dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          try { localStorage.setItem(BG_KEY, dataUrl); } catch (err) {}
          applyBg(dataUrl);
          accentFromImage(dataUrl);
          bgModal.classList.remove('show');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });
    document.getElementById('resetBgBtn').addEventListener('click', function () {
      try { localStorage.removeItem(BG_KEY); } catch (e) {}
      applyBg(null);
      resetAccent();
      bgModal.classList.remove('show');
    });

    /* ===== \u6A21\u5F0F\u5207\u6362\uFF1A\u4E2A\u4EBA\u4E3B\u9875 <-> \u641C\u7D22\u9996\u9875\uFF0C\u8BB0\u4F4F\u9009\u62E9 ===== */
    var UI_TEXT = ${uiText};
    var MODE_KEY = 'mhzun_nav_mode';
    var modeBtn = document.getElementById('modeBtn');
    var welcomeText = document.getElementById('welcomeText');
    var welcomeEn = document.getElementById('welcomeEn');
    function applyMode(mode) {
      var searchMode = mode === 'search';
      document.body.classList.toggle('mode-search', searchMode);
      document.body.classList.toggle('mode-home', !searchMode);
      modeBtn.textContent = searchMode ? UI_TEXT.switchToHome : UI_TEXT.switchToSearch;
      /* \u6B22\u8FCE\u8BED\u8DDF\u7740\u6A21\u5F0F\u8D70\uFF1A\u4E2A\u4EBA\u9875\u7528\u4E3B\u9875\u8BED\uFF0C\u9996\u9875\u6A21\u5F0F\u7528\u641C\u7D22\u8BED */
      welcomeText.textContent = searchMode ? UI_TEXT.welcomeSearch : UI_TEXT.welcomeHome;
      welcomeEn.textContent = searchMode ? UI_TEXT.welcomeSearchEn : UI_TEXT.welcomeHomeEn;
      /* \u6D4F\u89C8\u5668\u6807\u7B7E\u6807\u9898\u4E5F\u8DDF\u7740\u6A21\u5F0F\u8D70 */
      document.title = searchMode ? UI_TEXT.welcomeSearch : UI_TEXT.welcomeHome;
    }
    var savedMode = 'home';
    try { var m = localStorage.getItem(MODE_KEY); if (m === 'search' || m === 'home') savedMode = m; } catch (e) {}
    applyMode(savedMode);
    /* \u8FDB\u9996\u9875\u6A21\u5F0F\uFF1A\u4E2A\u4EBA\u9875\u90A3\u4E2A\u6309\u94AE\u4ECD\u53EF\u70B9\uFF1B\u8FD4\u56DE\u4E2A\u4EBA\u4E3B\u9875\uFF1A\u53F3\u4E0B\u89D2 \u{1F3E0} */
    function goMode(next) {
      try { localStorage.setItem(MODE_KEY, next); } catch (e) {}
      applyMode(next);
      if (next === 'search') document.getElementById('searchInput').focus();
    }
    modeBtn.addEventListener('click', function () {
      if (!document.body.classList.contains('mode-search')) goMode('search');
    });
    homeBtn.addEventListener('click', function () { goMode('home'); });

    /* ===== \u4E66\u7B7E\u6570\u636E\uFF1A\u670D\u52A1\u7AEF\u4ECE bookmarks.json \u8BFB\u597D\u540E\u6CE8\u5165\uFF0C\u672C\u5730\u76F4\u63A5\u8054\u60F3 ===== */
    var DATA = ${searchData};
    var ENGINES = {
      baidu: { name: '\u767E\u5EA6', url: 'https://www.baidu.com/s?wd=' },
      google: { name: 'Google', url: 'https://www.google.com/search?q=' },
      bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
      sogou: { name: '\u641C\u72D7', url: 'https://www.sogou.com/web?query=' }
    };

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function host(url) { return url.replace(/^https?:\\/\\//, '').replace(/\\/$/, ''); }

    var ICON_HISTORY = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>');
    var ICON_SEARCH = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>');
    var ICON_CLEAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>');

    /* \u641C\u7D22\u5F15\u64CE\u9009\u62E9\uFF1A\u5237\u65B0\u540E\u4FDD\u7559 */
    var ENGINE_KEY = 'mhzun_nav_engine';
    var currentEngine = 'baidu';
    var enginePicker = document.getElementById('enginePicker');
    var engineTrigger = document.getElementById('engineTrigger');
    var engineMenu = document.getElementById('engineMenu');
    var engineLabel = document.getElementById('engineLabel');
    function selectEngine(val) {
      currentEngine = val;
      engineLabel.textContent = ENGINES[val].name;
      var opts = engineMenu.querySelectorAll('.engine-option');
      for (var i = 0; i < opts.length; i++) opts[i].classList.toggle('selected', opts[i].getAttribute('data-val') === val);
      enginePicker.classList.remove('open');
      try { localStorage.setItem(ENGINE_KEY, val); } catch (e) {}
      if (document.getElementById('searchInput').value.trim()) renderSuggest();
    }
    try {
      var savedEngine = localStorage.getItem(ENGINE_KEY);
      if (savedEngine && ENGINES[savedEngine]) currentEngine = savedEngine;
    } catch (e) {}
    selectEngine(currentEngine);
    engineTrigger.addEventListener('click', function (e) {
      e.stopPropagation();
      enginePicker.classList.toggle('open');
    });
    engineMenu.addEventListener('click', function (e) {
      var opt = e.target.closest('.engine-option');
      if (opt) selectEngine(opt.getAttribute('data-val'));
    });
    document.addEventListener('click', function (e) {
      if (!enginePicker.contains(e.target)) enginePicker.classList.remove('open');
    });

    /* \u641C\u7D22\u5386\u53F2\uFF1A\u6700\u591A\u5341\u6761\uFF0C\u53EF\u6E05\u7A7A */
    var HISTORY_KEY = 'mhzun_nav_history';
    function getHistory() {
      try { var h = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); return h && h.length ? h.slice(0, 10) : []; } catch (e) { return []; }
    }
    function addHistory(word) {
      word = (word || '').trim();
      if (!word) return;
      var h = getHistory().filter(function (x) { return x !== word; });
      h.unshift(word);
      if (h.length > 10) h = h.slice(0, 10);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(h)); } catch (e) {}
    }
    function clearHistory() {
      try { localStorage.removeItem(HISTORY_KEY); } catch (e) {}
      showHistoryOrBlank();
    }

    var input = document.getElementById('searchInput');
    var sug = document.getElementById('suggest');
    var searchBtn = document.getElementById('searchBtn');
    var active = -1;
    var sugSeq = 0;

    function doSearch(word) {
      var q = (word || input.value).trim();
      if (!q) return;
      addHistory(q);
      window.open(ENGINES[currentEngine].url + encodeURIComponent(q), '_blank');
      hideSuggest();
    }
    function hideSuggest() {
      sug.classList.remove('show');
      setTimeout(function () { if (!sug.classList.contains('show')) sug.style.display = 'none'; }, 220);
    }

    /* \u8054\u7F51\u5019\u9009\uFF1A\u6D4F\u89C8\u5668\u76F4\u8FDE\u767E\u5EA6\u5EFA\u8BAE\u63A5\u53E3(JSONP)\uFF0C\u4E0D\u7ECF\u8FC7\u81EA\u5DF1\u7684\u670D\u52A1\u5668 */
    function webSuggest(q, done) {
      var cb = '__navSug' + (++sugSeq);
      var s = document.createElement('script');
      var settled = false;
      var timer = setTimeout(function () { finish([]); }, 1500);
      function finish(list) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (s.parentNode) s.parentNode.removeChild(s);
        done(list || []);
      }
      window[cb] = function (data) { finish(data && data.s ? data.s : []); };
      s.onerror = function () { finish([]); };
      s.src = 'https://suggestion.baidu.com/su?wd=' + encodeURIComponent(q) + '&cb=' + cb;
      document.head.appendChild(s);
    }

    function buildItems(q) {
      var low = q.toLowerCase();
      var bookHits = DATA.filter(function (x) {
        return (x.name + ' ' + x.desc + ' ' + x.url).toLowerCase().indexOf(low) >= 0;
      }).slice(0, 4).map(function (x) {
        return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
      });
      webSuggest(q, function (webHits) {
        webHits = (webHits || []).slice(0, 6).filter(function (w) { return w && w.trim(); });
        var items;
        if (webHits.length) {
          items = bookHits.concat(webHits.map(function (w) {
            return { kind: 'web', name: w, icon: ICON_SEARCH, badge: '\u641C\u7D22', target: w };
          }));
        } else {
          items = DATA.filter(function (x) {
            return (x.name + ' ' + x.desc + ' ' + x.url).toLowerCase().indexOf(low) >= 0;
          }).slice(0, 10).map(function (x) {
            return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
          });
        }
        if (!items.length) {
          items = [{ kind: 'web', name: '\u4F7F\u7528' + ENGINES[currentEngine].name + '\u641C\u7D22\u300C' + q + '\u300D', icon: ICON_SEARCH, badge: '\u641C\u7D22', target: q }];
        }
        paintSuggest(items);
      });
    }

    function paintSuggest(items) {
      active = -1;
      var html = '';
      items.forEach(function (x, i) {
        var right = x.badge
          ? '<span class="sug-badge">' + x.badge + '</span>'
          : '<span class="sug-desc">' + esc(x.desc || '') + '</span>';
        html += '<div class="sug-item" data-i="' + i + '" style="animation-delay:' + (i * 25) + 'ms" data-kind="' + x.kind + '" data-target="' + esc(x.target) + '">' +
          '<img class="sug-icon" src="' + x.icon + '" alt=""><span class="sug-name">' + esc(x.name) + '</span>' + right + '</div>';
      });
      sug.innerHTML = html;
      sug.style.display = 'block';
      requestAnimationFrame(function () { sug.classList.add('show'); });
      var rows = sug.querySelectorAll('.sug-item');
      for (var i = 0; i < rows.length; i++) {
        rows[i].addEventListener('click', function () {
          var kind = this.getAttribute('data-kind');
          var target = this.getAttribute('data-target');
          if (kind === 'clear') { clearHistory(); return; }
          if (kind === 'book') window.open(target, '_blank');
          else doSearch(target);
          hideSuggest();
        });
      }
    }

    function renderSuggest() {
      var q = input.value.trim();
      if (!q) { showHistoryOrBlank(); return; }
      buildItems(q);
    }

    /* \u70B9\u8F93\u5165\u6846\u5148\u7ED9\u5386\u53F2\uFF08\u6700\u591A\u5341\u6761 + \u6E05\u7A7A\u9879\uFF09\uFF0C\u6CA1\u5386\u53F2\u5C31\u7ED9\u5E38\u7528\u4E66\u7B7E */
    function showHistoryOrBlank() {
      var h = getHistory();
      var items;
      if (h.length) {
        items = h.map(function (w) {
          return { kind: 'web', name: w, icon: ICON_HISTORY, badge: '\u5386\u53F2', target: w };
        });
        items.push({ kind: 'clear', name: '\u6E05\u7A7A\u641C\u7D22\u5386\u53F2', icon: ICON_CLEAR, badge: '', target: '' });
      } else {
        items = DATA.slice(0, 10).map(function (x) {
          return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
        });
      }
      paintSuggest(items);
    }

    input.addEventListener('focus', function () { renderSuggest(); });
    input.addEventListener('input', renderSuggest);
    input.addEventListener('keydown', function (e) {
      var items = sug.querySelectorAll('.sug-item');
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!items.length) return;
        e.preventDefault();
        active = e.key === 'ArrowDown' ? (active + 1) % items.length : (active - 1 + items.length) % items.length;
        for (var i = 0; i < items.length; i++) items[i].classList.toggle('active', i === active);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (active >= 0 && items[active]) items[active].click();
        else doSearch();
      } else if (e.key === 'Escape') {
        hideSuggest();
      }
    });
    searchBtn.addEventListener('click', function () { doSearch(); });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.searchbar')) hideSuggest();
    });

    /* ===== \u4E66\u7B7E\u6A2A\u5411\uFF1A\u6EDA\u8F6E\u4E00\u6B21\u7FFB\u4E00\u5217\uFF0C\u677E\u624B\u5BF9\u9F50\u5230\u5217\uFF0C\u4E0D\u6765\u56DE\u8DF3 ===== */
    var strip = document.getElementById('bookmarkStrip');
    function colStep() {
      var card = strip.querySelector('.nav-card');
      if (!card) return 220;
      var gap = parseFloat(getComputedStyle(strip).columnGap) || 14;
      return card.getBoundingClientRect().width + gap;
    }
    function limit(v) { return Math.max(0, Math.min(v, strip.scrollWidth - strip.clientWidth)); }
    var wheelLock = false;
    strip.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      if (wheelLock) return;
      wheelLock = true;
      setTimeout(function () { wheelLock = false; }, 300);
      var step = colStep();
      var dir = e.deltaY > 0 ? 1 : -1;
      var cur = Math.round(strip.scrollLeft / step);
      strip.scrollTo({ left: limit((cur + dir) * step), behavior: 'smooth' });
    }, { passive: false });
    strip.addEventListener('dragstart', function (e) { e.preventDefault(); });
    var dragging = false, moved = false, startX = 0, startScroll = 0;
    strip.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; moved = false;
      startX = e.clientX; startScroll = strip.scrollLeft;
      try { strip.setPointerCapture(e.pointerId); } catch (err) {}
    });
    strip.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      strip.scrollLeft = startScroll - dx;
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      try { strip.releasePointerCapture(e.pointerId); } catch (err) {}
      var step = colStep();
      strip.scrollTo({ left: limit(Math.round(strip.scrollLeft / step) * step), behavior: 'smooth' });
    }
    strip.addEventListener('pointerup', endDrag);
    strip.addEventListener('pointercancel', endDrag);
    strip.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
  <\/script>
</body>
</html>`);
});
var app_default = app;

// src/worker.ts
var worker_default = app_default;
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
