/* my-nav · 单文件 Worker · build 2026-12-13T08:54:53.422Z */

// node_modules/hono/dist/http-exception.js
var HTTPException = class extends Error {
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
var bufferToFormData = (arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
};

// node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = (request) => "headers" in request;
var parseBody = async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
    all,
    dot
  });
  return {};
};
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
var handleParsingAllValues = (form, key, value) => {
  if (form[key] !== void 0) {
    if (Array.isArray(form[key])) form[key].push(value);
    else form[key] = [form[key], value];
  } else if (!key.endsWith("[]")) form[key] = value;
  else form[key] = [value];
};
var handleParsingNestedValues = (form, key, value, state) => {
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
};
var throwNestingLimitExceeded = () => {
  throw new Error("Nesting limit exceeded");
};

// node_modules/hono/dist/utils/url.js
var splitPath = (path) => {
  const paths = path.split("/");
  if (paths[0] === "") paths.shift();
  return paths;
};
var splitRoutingPath = (routePath2) => {
  const { groups, path } = extractGroupsFromPath(routePath2);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
};
var extractGroupsFromPath = (path) => {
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
};
var replaceGroupMarks = (paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
      paths[j] = paths[j].replace(mark, groups[i][1]);
      break;
    }
  }
  return paths;
};
var patternCache = {};
var getPattern = (label, next) => {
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
};
var tryDecode = (str, decoder) => {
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
};
var decodeURIWithPreservedPercent = (value) => decodeURI(value.includes("%25") ? value.replace(/%25/g, "%2525") : value);
var getPath = (request) => {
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
};
var getPathNoStrict = (request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
};
var mergePath = (base, sub, ...rest) => {
  if (rest.length) sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
};
var checkOptionalParameter = (path) => {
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
};
var tryDecodeURIComponent = (str) => str.indexOf("%") !== -1 ? tryDecode(str, decodeURIComponent_) : str;
var _decodeURI = (value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
};
var _getQueryParam = (url, key, multiple) => {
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
};
var getQueryParam = _getQueryParam;
var getQueryParams = (url, key) => {
  return _getQueryParam(url, key, true);
};
var decodeURIComponent_ = decodeURIComponent;

// node_modules/hono/dist/request.js
var HonoRequest = class {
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
  #cachedBody = (key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) return cachedBody;
    for (const anyCachedKey in bodyCache) return bodyCache[anyCachedKey].then((body) => {
      if (anyCachedKey === "json") body = JSON.stringify(body);
      const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
      return new Response(body, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
    });
    return bodyCache[key] = raw2[key]();
  };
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
var raw = (value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
};
var resolveCallback = async (str, phase, preserveCallbacks, context, buffer) => {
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
};

// node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = (contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
};
var createResponseInstance = (body, init) => new Response(body, init);
var Context = class {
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
  render = (...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  };
  /**
  * Sets the layout for the response.
  *
  * @param layout - The layout to set.
  * @returns The layout function.
  */
  setLayout = (layout) => this.#layout = layout;
  /**
  * Gets the current layout for the response.
  *
  * @returns The current layout function.
  */
  getLayout = () => this.#layout;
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
  setRenderer = (renderer) => {
    this.#renderer = renderer;
  };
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
  header = (name, value, options) => {
    if (this.finalized && !this.#res.bodyUsed) this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) headers.delete(name);
    else if (options?.append) headers.append(name, value);
    else headers.set(name, value);
  };
  status = (status) => {
    this.#status = status;
  };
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
  set = (key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  };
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
  get = (key) => {
    return this.#var ? this.#var.get(key) : void 0;
  };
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
  newResponse = (...args) => this.#newResponse(...args);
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
  body = (data2, arg, headers) => this.#newResponse(data2, arg, headers);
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
  text = (text, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
  };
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
  json = (object, arg, headers) => {
    return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
  };
  html = (html, arg, headers) => {
    const res = (html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers));
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  };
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
  redirect = (location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  };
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
  notFound = () => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  };
};

// node_modules/hono/dist/compose.js
var compose = (middleware, onError, onNotFound) => {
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
  };
};

// node_modules/hono/dist/helper/route/index.js
var matchedRoutes = (c) => c.req[GET_MATCH_RESULT][0].map(([[, route]]) => route);
var routePath = (c, index) => matchedRoutes(c).at(index ?? c.req.routeIndex)?.path ?? "";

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
};

// node_modules/hono/dist/utils/constants.js
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// node_modules/hono/dist/utils/mount.js
var countTrailingSlashes = (path) => {
  let index = path.length;
  while (index > 0 && path.charCodeAt(index - 1) === 47) index--;
  return path.length - index;
};
var getPathPrefixLength = (c, pathPrefix, routePath2) => {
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
};
var createMountedRequest = (c, pathPrefix, routePath2) => {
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
};

// node_modules/hono/dist/hono-base.js
var notFoundHandler = (c) => {
  return c.text("404 Not Found", 404);
};
var errorHandler = (err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
};
var Hono = class Hono2 {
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
        handler = async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res;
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
  onError = (handler) => {
    this.errorHandler = handler;
    return this;
  };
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
  notFound = (handler) => {
    this.#notFoundHandler = handler;
    return this;
  };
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
        if (options.replaceRequest === false) replaceRequest = (request) => request;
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
    const defaultReplaceRequest = (c) => {
      const mountedRoutePath = routePath(c);
      return createMountedRequest(c, mountedRoutePath.replace(/\/?\*$/, ""), mountedRoutePath);
    };
    const handler = async (c, next) => {
      const res = await applicationHandler(replaceRequest ? replaceRequest(c.req.raw) : defaultReplaceRequest(c), ...getOptions(c));
      if (res) return res;
      await next();
    };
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
  fetch = (request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  };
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
  request = (input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  };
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
  fire = () => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  };
};

// node_modules/hono/dist/router/utils.js
var createNullObject = () => /* @__PURE__ */ Object.create(null);

// node_modules/hono/dist/router/reg-exp-router/matcher.js
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = ((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch) return staticMatch;
    const match3 = path2.match(matcher[0]);
    if (!match3) return [[], emptyParam];
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  });
  this.match = match2;
  return match2(method, path);
}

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
var Node = class Node2 {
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
function covers(wildcard, target) {
  const last = wildcard.length - 1;
  for (let i = 0; i < last; i++) if (wildcard[i] !== target[i]) return false;
  return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
var RegExpRouter = class {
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
    { name: "\u6211\u7684\u7F51\u76D8", url: "https://pan.mhzun.top/@s/Share", icon: "/sites/pan.svg", desc: "\u6587\u4EF6\u5B58\u50A8" },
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
  pageTitle: "Mohuanzun \xB7 \u4E2A\u4EBA\u4E3B\u9875",
  welcomeHome: "\u6B22\u8FCE\u8BBF\u95EE Mohuanzun \u7684\u4E3B\u9875",
  welcomeHomeEn: "WELCOME TO MY HOMEPAGE",
  welcomeSearch: "\u641C\u7D22\u4E9B\u4EC0\u4E48\u2026",
  welcomeSearchEn: "WELCOME BACK, WHAT ARE YOU SEARCHING FOR",
  switchToSearch: "\u5207\u6362\u5230\u641C\u7D22\u9996\u9875",
  switchToHome: "\u8FD4\u56DE\u4E2A\u4EBA\u4E3B\u9875",
  heroName: "Mohuanzun",
  eyebrow: "MOHUANZUN \xB7 PERSONAL SPACE",
  tagline: "\u8FD9\u91CC\u6C47\u603B\u4E86 Mohuanzun \u5E38\u7528\u7684\u7F51\u7AD9\u3001\u4E66\u7B7E\u4E0E\u641C\u7D22\u5165\u53E3\uFF0C\u6B22\u8FCE\u968F\u624B\u901B\u901B\u3002",
  navLabel: "\u4E2A\u4EBA\u4E3B\u9875",
  searchLabel: "\u641C\u7D22\u9996\u9875"
};

// public/personal.json
var personal_default = {
  title: "\u5173\u4E8E\u6211",
  lines: [
    "\u4F60\u597D\uFF0C\u6211\u662F Mohuanzun\u3002\u6B22\u8FCE\u6765\u5230\u6211\u7684\u4E2A\u4EBA\u4E3B\u9875\u3002",
    "\u8FD9\u91CC\u6536\u96C6\u4E86\u5E38\u7528\u7684\u7F51\u7AD9\u3001\u5DE5\u5177\u4E0E\u4E66\u7B7E\uFF0C\u5E0C\u671B\u4E5F\u80FD\u7ED9\u4F60\u7684\u65E5\u5E38\u4E0A\u7F51\u7701\u51E0\u6B65\u3002"
  ],
  badge: "\u6301\u7EED\u6574\u7406\u4E2D"
};

// src/app.ts
var data = bookmarks_default;
var info = site_info_default;
var personal = personal_default;
var heroName = info.heroName || "Mohuanzun";
var eyebrow = info.eyebrow || "PERSONAL SPACE";
var tagline = info.tagline || "\u5E38\u7528\u7AD9\u70B9\u3001\u4E66\u7B7E\u4E0E\u641C\u7D22\u5165\u53E3\uFF0C\u90FD\u653E\u5728\u8FD9\u4E00\u4E2A\u9875\u9762\u91CC\u3002";
var navLabel = info.navLabel || "\u4E2A\u4EBA\u4E3B\u9875";
var searchLabel = info.searchLabel || "\u641C\u7D22\u9996\u9875";
function iconOf(s) {
  if (s.icon) return s.icon;
  const ch = (s.name || "?").charAt(0);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#64748b"/><text x="32" y="43" font-size="30" text-anchor="middle" fill="#ffffff" font-family="sans-serif">' + ch + "</text></svg>";
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
function host(url) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}
var ARROW = '<svg class="nav-card-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
var ICON_HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/></svg>';
var ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>';
var ICON_PALETTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h6a3 3 0 0 0 3-3A6 6 0 0 0 12 3z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>';
var ICON_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m6-7-7 7 7 7"/></svg>';
var ICON_CHEVRON_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>';
var ICON_CHEVRON_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';
var FAVICON = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#9fb0c4"/><stop offset="1" stop-color="#4c5f78"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><path d="M18 20h28v6H18zm0 12h20v6H18zm0 12h24v6H18z" fill="#fff" opacity=".92"/></svg>'
);
function card(s) {
  const icon = iconOf(s);
  return `<a class="nav-card" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" style="--mark-url: url('${icon}')">
    <div class="nav-card-head">
      <img class="nav-card-icon" src="${icon}" alt="" loading="lazy">
      <div>
        <div class="nav-card-title">${esc(s.name)}</div>
        <div class="nav-card-desc">${esc(s.desc)}</div>
      </div>
    </div>
    <div class="nav-card-foot">
      <span class="nav-card-url">${esc(host(s.url))}</span>
      ${ARROW}
    </div>
  </a>`;
}
var siteCards = data.sites.map(card).join("");
var bookmarkCards = data.bookmarks.map(card).join("");
var personalLines = personal.lines.map((line) => `<p class="profile-line">${esc(line)}</p>`).join("");
var clientData = jsonForScript({
  ui: {
    pageTitle: info.pageTitle,
    welcomeHome: info.welcomeHome,
    welcomeHomeEn: info.welcomeHomeEn,
    welcomeSearch: info.welcomeSearch,
    welcomeSearchEn: info.welcomeSearchEn,
    switchToSearch: info.switchToSearch,
    switchToHome: info.switchToHome,
    heroName,
    eyebrow,
    tagline,
    navLabel,
    searchLabel
  },
  personal: { title: personal.title, lines: personal.lines, badge: personal.badge || "" },
  sites: data.sites,
  bookmarks: data.bookmarks
});
var app = new Hono3();
app.get("/", (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="zh-CN" data-folio-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${esc(tagline)}">
  <meta name="theme-color" content="#64748b">
  <title>${esc(info.pageTitle)}</title>
  <link rel="icon" type="image/svg+xml" href="${FAVICON}">
  <link rel="preload" as="image" href="/bg.webp">
  <link rel="stylesheet" href="/folio.css">
  <link rel="stylesheet" href="/nav.css">
</head>
<body class="f-body nav-page mode-home">
  <div id="customBg"></div>

  <div class="f-app">
    <main class="f-main">
      <div class="nav-shell">

        <header class="hero">
          <div class="hero-main">
            <span class="eyebrow">${esc(eyebrow)}</span>
            <h1 class="greeting"><span id="greetingPrefix">\u4F60\u597D</span>\uFF0C<span class="accent">\u6B22\u8FCE\u6765\u8BBF</span></h1>
            <p class="tagline">${esc(tagline)}</p>
            <div class="hero-meta">
              <span id="today"></span>
              <span class="dot"></span>
              <span id="clock">--:--:--</span>
            </div>
          </div>
          <div class="glance" aria-label="\u7AD9\u70B9\u6982\u89C8">
            <div class="glance-item"><div class="glance-num">${data.sites.length}</div><div class="glance-label">\u5E38\u7528\u7AD9\u70B9</div></div>
            <div class="glance-item"><div class="glance-num">${data.bookmarks.length}</div><div class="glance-label">\u6536\u85CF\u4E66\u7B7E</div></div>
          </div>
        </header>

        <nav class="modebar" aria-label="\u9875\u9762\u6A21\u5F0F">
          <div class="segmented" role="tablist">
            <button type="button" id="tabHome" role="tab" aria-selected="true" title="${esc(info.switchToHome)}">${ICON_HOME}<span>${esc(navLabel)}</span></button>
            <button type="button" id="tabSearch" role="tab" aria-selected="false" title="${esc(info.switchToSearch)}">${ICON_SEARCH}<span>${esc(searchLabel)}</span></button>
          </div>
        </nav>

        <section class="searchbar" aria-label="\u7F51\u9875\u641C\u7D22">
          <div class="search-row">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>
            <input class="search-input" id="searchInput" type="search" placeholder="${esc(info.welcomeSearch)}" autocomplete="off" aria-label="\u641C\u7D22\u5173\u952E\u8BCD">
            <span class="search-hint">/</span>
            <div class="engine-picker" id="enginePicker">
              <button type="button" class="engine-trigger" id="engineTrigger" aria-label="\u9009\u62E9\u641C\u7D22\u5F15\u64CE">
                <span id="engineLabel">\u767E\u5EA6</span>
                <svg class="engine-arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.5 6 8.5 10 4.5"/></svg>
              </button>
              <div class="engine-menu" id="engineMenu" role="listbox">
                <div class="engine-option" data-val="baidu" role="option">\u767E\u5EA6</div>
                <div class="engine-option" data-val="google" role="option">Google</div>
                <div class="engine-option" data-val="bing" role="option">Bing</div>
                <div class="engine-option" data-val="sogou" role="option">\u641C\u72D7</div>
              </div>
            </div>
            <button class="search-btn" id="searchBtn" type="button">\u641C\u7D22</button>
          </div>
          <div class="suggest" id="suggest" role="listbox"></div>
        </section>

        <section class="section" aria-labelledby="sitesTitle">
          <div class="section-head">
            <div>
              <div class="section-kicker">MY SITES</div>
              <h2 class="section-title" id="sitesTitle">\u6211\u7684\u7F51\u7AD9</h2>
            </div>
            <span class="section-count">${data.sites.length} \u4E2A\u7AD9\u70B9</span>
          </div>
          <div class="sites-grid">${siteCards}</div>
        </section>

        <section class="section profile-zone" aria-labelledby="profileHeading">
          <div class="section-head">
            <div>
              <div class="section-kicker">ABOUT ME</div>
              <h2 class="section-title" id="profileHeading">${esc(personal.title)}</h2>
            </div>
          </div>
          <div class="profile-card">
            <div class="profile-avatar" id="profileAvatar">${esc(heroName.charAt(0).toUpperCase())}</div>
            <div class="profile-body">
              <div class="profile-title" id="profileTitle">${esc(personal.title)}</div>
              ${personalLines}
              ${personal.badge ? `<span class="profile-tag">${esc(personal.badge)}</span>` : ""}
            </div>
          </div>
        </section>

        <section class="section" aria-labelledby="bookmarksTitle">
          <div class="section-head">
            <div>
              <div class="section-kicker">BOOKMARKS</div>
              <h2 class="section-title" id="bookmarksTitle">\u6211\u7684\u4E66\u7B7E</h2>
            </div>
            <span class="section-count">${data.bookmarks.length} \u4E2A\u4E66\u7B7E \xB7 \u6EDA\u8F6E\u6216\u62D6\u52A8\u6D4F\u89C8</span>
            <div class="strip-actions">
              <button type="button" class="strip-btn" id="stripPrev" aria-label="\u5411\u5DE6\u6D4F\u89C8\u4E66\u7B7E">${ICON_CHEVRON_L}</button>
              <button type="button" class="strip-btn" id="stripNext" aria-label="\u5411\u53F3\u6D4F\u89C8\u4E66\u7B7E">${ICON_CHEVRON_R}</button>
            </div>
          </div>
          <div class="bookmark-strip" id="bookmarkStrip">${bookmarkCards}</div>
        </section>

        <footer class="nav-footer">
          <span>\xA9 <span id="year"></span> ${esc(heroName)} \xB7 Built with Cloudflare Workers</span>
          <span>\u6309 <kbd>/</kbd> \u6216 <kbd>Ctrl</kbd>+<kbd>K</kbd> \u5FEB\u901F\u641C\u7D22</span>
        </footer>

      </div>
    </main>
  </div>

  <div class="fab-group">
    <button class="fab fab-home" id="homeBtn" type="button" title="\u8FD4\u56DE\u4E2A\u4EBA\u4E3B\u9875" aria-label="\u8FD4\u56DE\u4E2A\u4EBA\u4E3B\u9875">${ICON_BACK}</button>
    <button class="fab" id="editBgBtn" type="button" title="\u81EA\u5B9A\u4E49\u80CC\u666F" aria-label="\u81EA\u5B9A\u4E49\u80CC\u666F">${ICON_PALETTE}</button>
    <button class="fab" id="themeBtn" type="button" title="\u5207\u6362\u4E3B\u9898" aria-label="\u5207\u6362\u4E3B\u9898"></button>
  </div>

  <div class="bg-modal" id="bgModal" role="dialog" aria-modal="true" aria-labelledby="bgTitle">
    <div class="bg-panel">
      <button class="bg-close" id="bgClose" type="button" title="\u5173\u95ED" aria-label="\u5173\u95ED">\xD7</button>
      <h3 id="bgTitle">\u81EA\u5B9A\u4E49\u80CC\u666F</h3>
      <p>\u56FE\u7247\u53EA\u4FDD\u5B58\u5728\u5F53\u524D\u6D4F\u89C8\u5668\u672C\u5730\uFF0C\u4E0D\u4F1A\u4E0A\u4F20\u5230\u670D\u52A1\u5668\u3002\u6E05\u9664\u6D4F\u89C8\u5668\u6570\u636E\u4F1A\u4E00\u5E76\u5220\u9664\u3002</p>
      <div class="bg-actions">
        <button class="bg-btn primary" id="pickBgBtn" type="button">\u9009\u62E9\u56FE\u7247</button>
        <button class="bg-btn ghost" id="resetBgBtn" type="button">\u6062\u590D\u9ED8\u8BA4</button>
      </div>
      <input type="file" id="bgFile" accept="image/*" hidden>
    </div>
  </div>

  <script id="nav-data" type="application/json">${clientData}</script>
  <script src="/folio.js"></script>
  <script src="/nav.js"></script>
</body>
</html>`);
});
var app_default = app;

// .build/assets.generated.js
var ASSETS = { "/bg.webp": { "t": "image/webp", "e": '"b712c9d78d0bfa44"', "b64": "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" }, "/bookmarks.json": { "t": "application/json; charset=utf-8", "e": '"2dce45e60efd2f8f"', "b": '{\n  "sites": [\n    { "name": "\u6211\u7684\u535A\u5BA2", "url": "https://home.mhzun.top", "icon": "/sites/home.jpg", "desc": "\u8BB0\u5F55\u4E0E\u5206\u4EAB" },\n    { "name": "\u6211\u7684\u7F51\u76D8", "url": "https://pan.mhzun.top/@s/Share", "icon": "/sites/pan.svg", "desc": "\u6587\u4EF6\u5B58\u50A8" },\n    { "name": "\u6211\u7684\u7A0B\u5E8F", "url": "https://git.mhzun.top", "icon": "/sites/git.png", "desc": "\u4EE3\u7801\u4ED3\u5E93" },\n    { "name": "\u591A\u4EBA\u7F16\u8F91\u5E73\u53F0", "url": "https://work.mhzun.top", "icon": "/sites/work.svg", "desc": "\u534F\u540C\u529E\u516C" }\n  ],\n  "bookmarks": [\n    { "name": "\u767E\u5EA6", "url": "https://www.baidu.com", "icon": "/icons/baidu.png", "desc": "\u56FD\u5185\u641C\u7D22" },\n    { "name": "GitHub", "url": "https://github.com", "icon": "/icons/github.png", "desc": "\u4EE3\u7801\u6258\u7BA1" },\n    { "name": "B\u7AD9", "url": "https://www.bilibili.com", "icon": "/icons/bilibili.png", "desc": "\u89C6\u9891\u5F39\u5E55" },\n    { "name": "\u77E5\u4E4E", "url": "https://www.zhihu.com", "icon": "/icons/zhihu.png", "desc": "\u95EE\u7B54\u793E\u533A" },\n    { "name": "\u5FAE\u535A", "url": "https://weibo.com", "icon": "/icons/weibo.png", "desc": "\u793E\u4EA4\u5A92\u4F53" },\n    { "name": "\u90AE\u7BB1", "url": "https://mail.qq.com", "icon": "/icons/mail.png", "desc": "QQ \u90AE\u7BB1" },\n    { "name": "\u7F51\u76D8", "url": "https://pan.baidu.com", "icon": "/icons/pan.ico", "desc": "\u6587\u4EF6\u5B58\u50A8" },\n    { "name": "\u7FFB\u8BD1", "url": "https://translate.google.com", "icon": "/icons/translate.svg", "desc": "\u5728\u7EBF\u7FFB\u8BD1" },\n    { "name": "MDN", "url": "https://developer.mozilla.org/zh-CN/", "icon": "/icons/github.png", "desc": "\u5F00\u53D1\u6587\u6863" },\n    { "name": "V2EX", "url": "https://www.v2ex.com", "icon": "/icons/zhihu.png", "desc": "\u521B\u610F\u793E\u533A" },\n    { "name": "\u8BED\u96C0", "url": "https://www.yuque.com", "icon": "/icons/mail.png", "desc": "\u6587\u6863\u77E5\u8BC6\u5E93" },\n    { "name": "\u4E91\u8BA1\u7B97", "url": "https://dash.cloudflare.com", "icon": "/icons/translate.svg", "desc": "CF \u63A7\u5236\u53F0" },\n    { "name": "\u817E\u8BAF\u7F51", "url": "https://www.qq.com", "icon": "", "desc": "\u65B0\u95FB\u8D44\u8BAF" },\n    { "name": "\u6DD8\u5B9D", "url": "https://www.taobao.com", "icon": "", "desc": "\u8D2D\u7269" },\n    { "name": "\u4EAC\u4E1C", "url": "https://www.jd.com", "icon": "", "desc": "\u8D2D\u7269" },\n    { "name": "\u6398\u91D1", "url": "https://juejin.cn", "icon": "", "desc": "\u5F00\u53D1\u8005\u793E\u533A" },\n    { "name": "\u5C11\u6570\u6D3E", "url": "https://sspai.com", "icon": "", "desc": "\u54C1\u8D28\u751F\u6D3B" },\n    { "name": "\u7F51\u6613\u4E91\u97F3\u4E50", "url": "https://music.163.com", "icon": "", "desc": "\u97F3\u4E50" },\n    { "name": "12306", "url": "https://www.12306.cn", "icon": "", "desc": "\u94C1\u8DEF\u8D2D\u7968" },\n    { "name": "\u8C46\u74E3", "url": "https://www.douban.com", "icon": "", "desc": "\u4E66\u5F71\u97F3" },\n    { "name": "\u963F\u91CC\u4E91", "url": "https://www.aliyun.com", "icon": "", "desc": "\u4E91\u670D\u52A1" },\n    { "name": "\u817E\u8BAF\u4E91", "url": "https://cloud.tencent.com", "icon": "", "desc": "\u4E91\u670D\u52A1" },\n    { "name": "\u98DE\u4E66", "url": "https://www.feishu.cn", "icon": "", "desc": "\u534F\u540C\u529E\u516C" },\n    { "name": "\u6296\u97F3", "url": "https://www.douyin.com", "icon": "", "desc": "\u77ED\u89C6\u9891" },\n    { "name": "CSDN", "url": "https://www.csdn.net", "icon": "", "desc": "\u6280\u672F\u535A\u5BA2" },\n    { "name": "\u83DC\u9E1F\u6559\u7A0B", "url": "https://www.runoob.com", "icon": "", "desc": "\u7F16\u7A0B\u6559\u7A0B" },\n    { "name": "QQ\u97F3\u4E50", "url": "https://y.qq.com", "icon": "", "desc": "\u97F3\u4E50" },\n    { "name": "\u817E\u8BAF\u89C6\u9891", "url": "https://v.qq.com", "icon": "", "desc": "\u89C6\u9891" }\n  ]\n}\n' }, "/folio.css": { "t": "text/css; charset=utf-8", "e": '"2adcc19f825a285f"', "b": '/* ==========================================================================\n   FolioUI \xB7 \u5361\u7247\u5F0F\u754C\u9762\u5957\u4EF6\n   --------------------------------------------------------------------------\n   \u7EAF CSS\uFF0C\u96F6\u4F9D\u8D56\uFF0C\u96F6\u6784\u5EFA\u3002\u7ED9 WinForms/WebView2\u3001Electron\u3001Tauri \u6216\u666E\u901A\u7F51\u9875\n   \u90FD\u80FD\u7528\u3002\u6240\u6709\u7EC4\u4EF6\u4EE5 f- \u524D\u7F00\u547D\u540D\uFF0C\u907F\u514D\u4E0E\u5BBF\u4E3B\u9875\u9762\u6837\u5F0F\u51B2\u7A81\u3002\n\n   \u7528\u6CD5\uFF1A  <link rel="stylesheet" href="folio.css">\n   \u4E3B\u9898\uFF1A  <html data-folio-theme="light">\uFF08\u9ED8\u8BA4\uFF09 / "dark"\n   ========================================================================== */\n\n/* ---------- 1. \u8BBE\u8BA1\u4EE4\u724C ---------- */\n:root {\n  color-scheme: light;\n\n  /* \u5E95\u8272\u4E0E\u8868\u9762 */\n  --f-bg: #f8fafc;\n  --f-surface: rgba(255, 255, 255, .95);\n  --f-surface-solid: #ffffff;\n  --f-surface-sunken: #f1f4f8;\n\n  /* \u6587\u5B57 */\n  --f-text: #1f2937;\n  --f-text-2: #666;\n  --f-text-3: #9aa3af;\n\n  /* \u7EBF\u6761 */\n  --f-border: #e5e7eb;\n  --f-border-soft: #eef1f5;\n\n  /* \u8F93\u5165 */\n  --f-input-bg: #f3f4f6;\n\n  /* \u54C1\u724C\u8272\uFF08\u963F\u91CC\u4E91\u6A59\uFF0C\u53EF\u6574\u5957\u66FF\u6362\uFF09 */\n  --f-brand-1: #faab41;\n  --f-brand-2: #f6821f;\n  --f-brand: #f6821f;\n  --f-brand-grad: linear-gradient(135deg, var(--f-brand-1) 0%, var(--f-brand-2) 100%);\n  --f-brand-tint: rgba(250, 171, 65, .14);\n  --f-brand-ring: rgba(250, 171, 65, .1);\n\n  /* \u8BED\u4E49\u8272 */\n  --f-success: #1f9d48;\n  --f-success-tint: rgba(52, 199, 89, .12);\n  --f-success-bar: linear-gradient(180deg, #34c759, #22a347);\n  --f-warn: #d97d16;\n  --f-warn-tint: rgba(246, 130, 31, .14);\n  --f-danger: #dc2626;\n  --f-danger-tint: rgba(220, 38, 38, .1);\n  --f-info: #2563eb;\n  --f-info-tint: rgba(37, 99, 235, .1);\n\n  /* \u5F62\u72B6 */\n  --f-radius-card: 16px;\n  --f-radius-ctl: 12px;\n  --f-radius-sm: 8px;\n\n  /* \u9634\u5F71 */\n  --f-shadow-card: 4px 4px 8px -3px rgba(0, 0, 0, .12);\n  --f-shadow-hover: 0 10px 24px -8px rgba(0, 0, 0, .2);\n  --f-shadow-pop: 0 18px 48px -16px rgba(0, 0, 0, .32);\n\n  /* \u52A8\u6548 */\n  --f-ease: cubic-bezier(.22, 1, .36, 1);\n  --f-dur: 220ms;\n  --f-dur-slow: 340ms;\n\n  /* \u6392\u7248 */\n  --f-font: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", Roboto, sans-serif;\n  --f-size-sm: 11px;\n  --f-size: 13px;\n  --f-size-lg: 15px;\n}\n\n/* \u6DF1\u8272\u4E3B\u9898\uFF1A\u53EA\u8986\u76D6\u9700\u8981\u53D8\u7684\u4EE4\u724C\uFF0C\u5176\u4F59\u7EE7\u627F */\n[data-folio-theme="dark"] {\n  color-scheme: dark;\n\n  --f-bg: #0b0f17;\n  --f-surface: rgba(22, 31, 45, .96);\n  --f-surface-solid: #161f2d;\n  --f-surface-sunken: #1c2637;\n\n  --f-text: #e8edf7;\n  --f-text-2: #9ba6b8;\n  --f-text-3: #6f7b8f;\n\n  --f-border: #2b3648;\n  --f-border-soft: #222d3d;\n  --f-input-bg: #1b2534;\n\n  --f-success: #4ade80;\n  --f-success-tint: rgba(74, 222, 128, .14);\n  --f-success-bar: linear-gradient(180deg, #4ade80, #22c55e);\n  --f-warn: #fbbf24;\n  --f-warn-tint: rgba(251, 191, 36, .14);\n  --f-danger: #f87171;\n  --f-danger-tint: rgba(248, 113, 113, .14);\n  --f-info: #60a5fa;\n  --f-info-tint: rgba(96, 165, 250, .14);\n\n  --f-shadow-card: 0 2px 10px -3px rgba(0, 0, 0, .55);\n  --f-shadow-hover: 0 12px 26px -10px rgba(0, 0, 0, .7);\n  --f-shadow-pop: 0 22px 52px -18px rgba(0, 0, 0, .8);\n}\n\n/* ---------- 2. \u57FA\u7840 ---------- */\n* { box-sizing: border-box; }\n\n[hidden] { display: none !important; }\n\nhtml, body { height: 100%; margin: 0; }\n\n.f-body,\nbody.f-body {\n  font-family: var(--f-font);\n  font-size: var(--f-size);\n  color: var(--f-text);\n  background: var(--f-bg);\n  -webkit-font-smoothing: antialiased;\n  user-select: none;\n  overflow: hidden;\n}\n\n/* \u5E94\u7528\u9AA8\u67B6\uFF1A\u9876\uFF08\u62D6\u52A8\u6761 + \u5DE5\u5177\u533A\uFF09/ \u4E2D\uFF08\u6EDA\u52A8\uFF09/ \u5E95\uFF08\u56FA\u5B9A\u680F\uFF09 */\n.f-app {\n  height: 100%;\n  display: flex;\n  flex-direction: column;\n  background: var(--f-bg);\n}\n\n/* \u65E0\u8FB9\u6846\u7A97\u53E3\u7684\u62D6\u52A8\u533A\uFF08\u914D\u5408 window.drag \u6D88\u606F\uFF0C\u89C1\u6587\u6863\uFF09 */\n.f-dragbar {\n  height: 10px;\n  flex: 0 0 auto;\n  cursor: grab;\n  position: relative;\n}\n.f-dragbar::after {\n  content: "";\n  position: absolute;\n  left: 50%;\n  top: 4px;\n  width: 34px;\n  height: 3px;\n  margin-left: -17px;\n  border-radius: 2px;\n  background: #d8dee7;\n  transition: background .2s;\n}\n.f-dragbar:hover::after { background: #c2cbd8; }\n.f-dragbar:active { cursor: grabbing; }\n\n[data-folio-theme="dark"] .f-dragbar::after { background: #33415a; }\n[data-folio-theme="dark"] .f-dragbar:hover::after { background: #44557a; }\n\n/* \u9876\u90E8\u5DE5\u5177\u533A\uFF08\u653E\u641C\u7D22\u3001\u5207\u6362\u3001\u64CD\u4F5C\u6309\u94AE\uFF09 */\n.f-toolbar {\n  flex: 0 0 auto;\n  padding: 2px 14px 10px;\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n\n/* ---------- 3. \u641C\u7D22\u6846 ---------- */\n.f-search {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  height: 40px;\n  padding: 0 12px;\n  background: var(--f-input-bg);\n  border: 1.5px solid var(--f-border);\n  border-radius: var(--f-radius-ctl);\n  transition: border-color .25s, box-shadow .25s, background .25s;\n}\n\n.f-search:focus-within {\n  background: var(--f-surface-solid);\n  border-color: var(--f-brand-1);\n  box-shadow: 0 0 0 3px var(--f-brand-ring);\n}\n\n.f-search__icon {\n  width: 16px;\n  height: 16px;\n  flex: 0 0 auto;\n  color: var(--f-text-3);\n  transition: color .2s;\n}\n.f-search:focus-within .f-search__icon { color: var(--f-brand-2); }\n\n.f-search__input {\n  flex: 1;\n  min-width: 0;\n  border: 0;\n  outline: 0;\n  background: transparent;\n  font-family: inherit;\n  font-size: var(--f-size);\n  color: var(--f-text);\n}\n.f-search__input::placeholder { color: #a9b1bd; }\n\n[data-folio-theme="dark"] .f-search__input::placeholder { color: #5d6b80; }\n\n.f-search__clear {\n  border: 0;\n  background: #d9dfe8;\n  color: #fff;\n  width: 18px;\n  height: 18px;\n  border-radius: 50%;\n  font-size: 10px;\n  line-height: 1;\n  cursor: pointer;\n  padding: 0;\n  transition: background .2s;\n}\n.f-search__clear:hover { background: #c3cbd6; }\n\n/* ---------- 4. \u6EDA\u52A8\u5217\u8868 ---------- */\n.f-main {\n  flex: 1 1 auto;\n  min-height: 0;\n  position: relative;\n  padding: 0 14px;\n}\n\n.f-list {\n  height: 100%;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  padding: 2px 4px 20px 0;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  scrollbar-width: thin;\n  scrollbar-color: #d5dce6 transparent;\n}\n\n[data-folio-theme="dark"] .f-list { scrollbar-color: #33415a transparent; }\n\n.f-list::-webkit-scrollbar { width: 8px; }\n.f-list::-webkit-scrollbar-track { background: transparent; }\n.f-list::-webkit-scrollbar-thumb {\n  background: #d5dce6;\n  border-radius: 8px;\n  border: 2px solid transparent;\n  background-clip: content-box;\n}\n.f-list::-webkit-scrollbar-thumb:hover { background: #bcc6d4; background-clip: content-box; }\n\n[data-folio-theme="dark"] .f-list::-webkit-scrollbar-thumb { background: #33415a; }\n[data-folio-theme="dark"] .f-list::-webkit-scrollbar-thumb:hover { background: #44557a; }\n\n/* ---------- 5. \u5361\u7247 ---------- */\n.f-card {\n  position: relative;\n  flex: 0 0 auto;\n  background: var(--f-surface);\n  -webkit-backdrop-filter: blur(20px);\n  backdrop-filter: blur(20px);\n  border-radius: var(--f-radius-card);\n  box-shadow: var(--f-shadow-card);\n  padding: 12px 14px 12px 16px;\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  overflow: hidden;\n  transition: box-shadow var(--f-dur) var(--f-ease), transform var(--f-dur) var(--f-ease);\n}\n\n/* \u53EF\u70B9\u51FB / \u53EF\u60AC\u505C\u7684\u5361\u7247 */\n.f-card--hover {\n  cursor: pointer;\n}\n.f-card--hover:hover {\n  box-shadow: var(--f-shadow-hover);\n  transform: translateY(-2px);\n}\n.f-card--hover:active {\n  transform: translateY(0) scale(.995);\n  box-shadow: var(--f-shadow-card);\n}\n\n/* \u5DE6\u4FA7\u5F3A\u8C03\u6761\uFF08\u8868\u793A"\u6709\u4F18\u60E0 / \u5DF2\u9009\u4E2D / \u6709\u65B0\u5185\u5BB9"\u7B49\uFF09 */\n.f-card--accent::before {\n  content: "";\n  position: absolute;\n  left: 0;\n  top: 14px;\n  bottom: 14px;\n  width: 3px;\n  border-radius: 0 3px 3px 0;\n  background: var(--f-success-bar);\n}\n\n/* \u5361\u7247\u5165\u573A\u52A8\u753B\uFF08\u5217\u8868\u9996\u5C4F\u7528\uFF0C--i \u505A\u9519\u5CF0\uFF09 */\n.f-card--enter {\n  animation: f-card-in var(--f-dur-slow) var(--f-ease) backwards;\n  animation-delay: calc(var(--i, 0) * 18ms);\n}\n@keyframes f-card-in {\n  from { opacity: 0; transform: translateY(10px) scale(.985); }\n}\n\n.f-card__main { flex: 1 1 auto; min-width: 0; }\n\n.f-card__title {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.f-card__name {\n  font-size: 13.5px;\n  font-weight: 650;\n  color: var(--f-text);\n  letter-spacing: .1px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  flex: 0 1 auto;\n  min-width: 0;\n}\n\n.f-card__meta {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  margin-top: 5px;\n  min-width: 0;\n}\n\n.f-card__desc {\n  font-size: 11.5px;\n  color: var(--f-text-2);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.f-card__side {\n  flex: 0 0 auto;\n  text-align: right;\n  min-width: 96px;\n}\n\n/* \u5361\u7247\u53F3\u4FA7\u7684"\u4E3B\u6570\u503C"\uFF08\u4EF7\u683C\u3001\u65F6\u957F\u3001\u5927\u5C0F\u2026\u2026\uFF09 */\n.f-value {\n  font-size: 12px;\n  font-weight: 650;\n  color: var(--f-text);\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n.f-value--success { color: var(--f-success); }\n.f-value--warn { color: var(--f-warn); }\n.f-value--danger { color: var(--f-danger); }\n.f-value--muted { color: var(--f-text-3); font-weight: 500; }\n\n.f-unit {\n  display: block;\n  font-size: 10px;\n  font-weight: 500;\n  color: var(--f-text-3);\n  margin-top: 3px;\n}\n.f-unit--warn { color: var(--f-warn); font-weight: 700; }\n.f-unit--success { color: var(--f-success); font-weight: 700; }\n\n/* \u661F\u6807 / \u7F6E\u9876\u6807\u8BB0 */\n.f-star {\n  color: #f5a623;\n  font-size: 12px;\n  flex: 0 0 auto;\n  line-height: 1;\n}\n\n/* \u5C0F\u6807\u7B7E\uFF08\u4E0A\u4E0B\u6587\u957F\u5EA6\u8FD9\u7C7B\u4E2D\u6027\u4FE1\u606F\uFF09 */\n.f-chip {\n  font-size: 11px;\n  font-weight: 600;\n  color: #8f98a6;\n  background: var(--f-surface-sunken);\n  border-radius: 6px;\n  padding: 1px 6px;\n  flex: 0 0 auto;\n  white-space: nowrap;\n}\n\n[data-folio-theme="dark"] .f-chip { color: #9ba6b8; }\n\n/* ---------- 6. \u5FBD\u7AE0 ---------- */\n.f-badge {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  height: 20px;\n  padding: 0 7px;\n  border-radius: 7px;\n  font-size: 11px;\n  font-weight: 700;\n  letter-spacing: .2px;\n  flex: 0 0 auto;\n  white-space: nowrap;\n}\n\n.f-badge--success { background: var(--f-success-tint); color: var(--f-success); }\n.f-badge--warn { background: var(--f-warn-tint); color: var(--f-warn); }\n.f-badge--danger { background: var(--f-danger-tint); color: var(--f-danger); }\n.f-badge--info { background: var(--f-info-tint); color: var(--f-info); }\n.f-badge--neutral { background: var(--f-surface-sunken); color: var(--f-text-2); }\n\n/* ---------- 7. \u6309\u94AE ---------- */\n.f-btn {\n  position: relative;\n  overflow: hidden;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  height: 38px;\n  padding: 0 16px;\n  border: 0;\n  border-radius: var(--f-radius-ctl);\n  background: var(--f-input-bg);\n  color: var(--f-text-2);\n  font-family: inherit;\n  font-size: var(--f-size);\n  font-weight: 600;\n  letter-spacing: .3px;\n  cursor: pointer;\n  transition: transform .3s var(--f-ease), box-shadow .3s, background .3s, color .3s;\n  white-space: nowrap;\n}\n\n.f-btn:hover {\n  background: #e9edf3;\n  color: var(--f-text);\n  transform: translateY(-2px);\n  box-shadow: 0 6px 16px -4px rgba(0, 0, 0, .16);\n}\n.f-btn:active { transform: translateY(0); box-shadow: none; }\n.f-btn:disabled { opacity: .5; cursor: not-allowed; transform: none; box-shadow: none; }\n\n[data-folio-theme="dark"] .f-btn:hover { background: #24303f; }\n\n/* \u4E3B\u6309\u94AE\uFF1A\u6A59\u8272\u6E10\u53D8 + \u60AC\u505C\u5149\u6CFD\u626B\u8FC7 */\n.f-btn--primary {\n  background: var(--f-brand-grad);\n  color: #fff;\n  box-shadow: 0 4px 15px rgba(255, 226, 96, .18);\n}\n.f-btn--primary:hover {\n  box-shadow: 0 6px 25px rgba(255, 226, 96, .3);\n  color: #fff;\n}\n.f-btn--primary::after {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: -100%;\n  width: 100%;\n  height: 100%;\n  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .35), transparent);\n  transition: left .5s;\n}\n.f-btn--primary:hover::after { left: 100%; }\n\n/* \u5371\u9669\u6309\u94AE */\n.f-btn--danger {\n  background: linear-gradient(135deg, #ef4444, #dc2626);\n  color: #fff;\n}\n.f-btn--danger:hover { color: #fff; box-shadow: 0 6px 20px -6px rgba(239, 68, 68, .5); }\n\n/* \u5E7D\u7075\u6309\u94AE\uFF08\u65E0\u5E95\u8272\uFF0C\u53EA\u6709\u8FB9\u6846\uFF09 */\n.f-btn--ghost {\n  background: transparent;\n  border: 1.5px solid var(--f-border);\n}\n.f-btn--ghost:hover { background: var(--f-surface); }\n\n/* \u56FE\u6807\u6309\u94AE\uFF08\u6B63\u65B9\u5F62\uFF09 */\n.f-btn--icon {\n  width: 38px;\n  height: 38px;\n  padding: 0;\n}\n.f-btn--icon svg { width: 18px; height: 18px; }\n\n/* \u6FC0\u6D3B\u6001\uFF08\u5982"\u56FA\u5B9A"\uFF09 */\n.f-btn.is-active {\n  background: var(--f-brand-grad);\n  color: #fff;\n  box-shadow: 0 4px 15px rgba(255, 226, 96, .18);\n}\n.f-btn.is-active::after {\n  content: "";\n  position: absolute;\n  top: 0;\n  left: -100%;\n  width: 100%;\n  height: 100%;\n  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .35), transparent);\n  transition: left .5s;\n}\n.f-btn.is-active:hover::after { left: 100%; }\n\n/* \u65CB\u8F6C\uFF08\u5237\u65B0\u4E2D\uFF09 */\n.f-btn.is-spinning svg { animation: f-spin .8s linear infinite; }\n\n/* \u5C3A\u5BF8 */\n.f-btn--sm { height: 30px; padding: 0 12px; font-size: 12px; border-radius: var(--f-radius-sm); }\n.f-btn--block { width: 100%; }\n\n/* ---------- 8. \u8868\u5355 ---------- */\n.f-field {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n}\n\n.f-label {\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--f-text-2);\n  letter-spacing: .2px;\n}\n\n.f-input,\n.f-select {\n  width: 100%;\n  height: 38px;\n  padding: 0 12px;\n  font-family: inherit;\n  font-size: var(--f-size);\n  color: var(--f-text);\n  background: var(--f-input-bg);\n  border: 1.5px solid var(--f-border);\n  border-radius: var(--f-radius-ctl);\n  outline: none;\n  transition: border-color .25s, box-shadow .25s, background .25s;\n}\n\n.f-input::placeholder { color: #a9b1bd; }\n[data-folio-theme="dark"] .f-input::placeholder { color: #5d6b80; }\n\n.f-input:focus,\n.f-select:focus {\n  background: var(--f-surface-solid);\n  border-color: var(--f-brand-1);\n  box-shadow: 0 0 0 3px var(--f-brand-ring);\n}\n\n.f-input:disabled,\n.f-select:disabled { opacity: .55; cursor: not-allowed; }\n\n.f-select {\n  appearance: none;\n  padding-right: 32px;\n  background-image:\n    linear-gradient(45deg, transparent 50%, var(--f-text-3) 50%),\n    linear-gradient(135deg, var(--f-text-3) 50%, transparent 50%);\n  background-position: calc(100% - 16px) 50%, calc(100% - 11px) 50%;\n  background-size: 5px 5px, 5px 5px;\n  background-repeat: no-repeat;\n}\n.f-select option { background: var(--f-surface-solid); color: var(--f-text); }\n\n.f-hint {\n  margin: 0;\n  font-size: 11.5px;\n  line-height: 1.5;\n  color: var(--f-text-3);\n}\n\n/* \u5F00\u5173 */\n.f-switch {\n  position: relative;\n  display: inline-block;\n  width: 42px;\n  height: 24px;\n  flex: 0 0 auto;\n  cursor: pointer;\n}\n.f-switch input { position: absolute; opacity: 0; width: 0; height: 0; }\n\n.f-switch__track {\n  display: block;\n  width: 100%;\n  height: 100%;\n  border-radius: 999px;\n  background: #cfd8e3;\n  transition: background .22s;\n  position: relative;\n}\n[data-folio-theme="dark"] .f-switch__track { background: #33415a; }\n\n.f-switch__track::after {\n  content: "";\n  position: absolute;\n  top: 3px;\n  left: 3px;\n  width: 18px;\n  height: 18px;\n  border-radius: 50%;\n  background: #fff;\n  box-shadow: 0 2px 6px rgba(0, 0, 0, .3);\n  transition: transform .22s var(--f-ease);\n}\n\n.f-switch input:checked + .f-switch__track { background: var(--f-brand-grad); }\n.f-switch input:checked + .f-switch__track::after { transform: translateX(18px); }\n\n.f-switch-row {\n  display: flex;\n  align-items: flex-start;\n  gap: 12px;\n  padding: 10px 0;\n}\n\n/* \u5206\u6BB5\u63A7\u5236\uFF08\u4E3B\u9898\u5207\u6362\u8FD9\u7C7B\uFF09 */\n.f-segmented {\n  display: inline-flex;\n  padding: 3px;\n  gap: 2px;\n  background: var(--f-input-bg);\n  border-radius: var(--f-radius-ctl);\n}\n.f-segmented button {\n  border: 0;\n  background: transparent;\n  color: var(--f-text-2);\n  font-family: inherit;\n  font-size: 12px;\n  font-weight: 600;\n  padding: 6px 12px;\n  border-radius: 9px;\n  cursor: pointer;\n  transition: background .2s, color .2s;\n}\n.f-segmented button.is-active {\n  background: var(--f-surface-solid);\n  color: var(--f-text);\n  box-shadow: 0 1px 4px rgba(0, 0, 0, .1);\n}\n\n/* ---------- 9. \u5E95\u90E8\u56FA\u5B9A\u680F ---------- */\n.f-footer {\n  flex: 0 0 auto;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 12px 14px 14px;\n  background: var(--f-surface);\n  -webkit-backdrop-filter: blur(18px);\n  backdrop-filter: blur(18px);\n  border-top: 1px solid var(--f-border-soft);\n}\n\n.f-stat {\n  flex: 0 0 auto;\n  padding: 4px 16px 6px;\n  font-size: var(--f-size-sm);\n  color: var(--f-text-3);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.f-stat.is-warn { color: var(--f-warn); }\n\n/* \u5927\u6570\u5B57\uFF08\u4F59\u989D\u3001\u603B\u8BA1\uFF09 */\n.f-amount {\n  font-size: 26px;\n  font-weight: 800;\n  letter-spacing: -.6px;\n  color: var(--f-text);\n  font-variant-numeric: tabular-nums;\n  line-height: 1.1;\n}\n\n.f-amount-row {\n  display: flex;\n  align-items: baseline;\n  gap: 6px;\n}\n\n.f-tag {\n  font-size: 10.5px;\n  font-weight: 700;\n  color: #b96a00;\n  background: var(--f-brand-tint);\n  border-radius: 6px;\n  padding: 1px 5px;\n  white-space: nowrap;\n}\n\n[data-folio-theme="dark"] .f-tag { color: var(--f-brand-1); }\n\n.f-detail {\n  margin-top: 3px;\n  font-size: var(--f-size-sm);\n  color: var(--f-text-3);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.f-detail.is-warn { color: var(--f-warn); }\n.f-detail.is-danger { color: var(--f-danger); }\n\n.f-actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex: 0 0 auto;\n}\n\n/* ---------- 10. \u7A7A\u6001 / \u52A0\u8F7D ---------- */\n.f-empty {\n  position: absolute;\n  inset: 0;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 12px;\n  color: var(--f-text-3);\n  font-size: 12.5px;\n}\n\n.f-spinner {\n  width: 26px;\n  height: 26px;\n  border-radius: 50%;\n  border: 2.5px solid var(--f-border);\n  border-top-color: var(--f-brand-2);\n  animation: f-spin .8s linear infinite;\n}\n\n@keyframes f-spin { to { transform: rotate(360deg); } }\n\n/* ---------- 11. Toast ---------- */\n.f-toast-wrap {\n  position: fixed;\n  left: 50%;\n  bottom: 96px;\n  transform: translateX(-50%);\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 8px;\n  pointer-events: none;\n  z-index: 60;\n}\n\n.f-toast {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  max-width: 320px;\n  padding: 9px 14px;\n  border-radius: 11px;\n  background: rgba(31, 41, 55, .94);\n  color: #fff;\n  font-size: 12px;\n  box-shadow: 0 10px 26px -8px rgba(0, 0, 0, .4);\n  animation: f-toast-in .28s var(--f-ease);\n}\n\n.f-toast.is-out { animation: f-toast-out .22s ease forwards; }\n\n@keyframes f-toast-in {\n  from { opacity: 0; transform: translateY(10px) scale(.96); }\n}\n@keyframes f-toast-out {\n  to { opacity: 0; transform: translateY(8px) scale(.97); }\n}\n\n.f-toast__dot {\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: #34c759;\n  flex: 0 0 auto;\n}\n.f-toast--warn .f-toast__dot { background: #f5a623; }\n.f-toast--danger .f-toast__dot { background: #ff453a; }\n.f-toast--info .f-toast__dot { background: #4f8bff; }\n\n/* ---------- 12. \u6A21\u6001 ---------- */\n.f-modal-mask {\n  position: fixed;\n  inset: 0;\n  z-index: 80;\n  display: grid;\n  place-items: center;\n  padding: 20px;\n  background: rgba(15, 23, 42, .38);\n  -webkit-backdrop-filter: blur(3px);\n  backdrop-filter: blur(3px);\n  animation: f-fade .18s ease;\n}\n\n@keyframes f-fade { from { opacity: 0; } }\n\n.f-modal {\n  width: min(460px, 100%);\n  max-height: 86vh;\n  display: flex;\n  flex-direction: column;\n  background: var(--f-surface-solid);\n  border-radius: 18px;\n  box-shadow: var(--f-shadow-pop);\n  overflow: hidden;\n  animation: f-pop .24s var(--f-ease);\n}\n\n@keyframes f-pop {\n  from { opacity: 0; transform: scale(.94) translateY(8px); }\n}\n\n.f-modal__head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 16px 18px;\n  border-bottom: 1px solid var(--f-border-soft);\n}\n\n.f-modal__title {\n  margin: 0;\n  font-size: var(--f-size-lg);\n  font-weight: 700;\n  color: var(--f-text);\n}\n\n.f-modal__body {\n  padding: 18px;\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  overflow: auto;\n}\n\n.f-modal__foot {\n  display: flex;\n  justify-content: flex-end;\n  gap: 10px;\n  padding: 14px 18px;\n  border-top: 1px solid var(--f-border-soft);\n  background: var(--f-bg);\n}\n\n/* ---------- 13. \u8FDB\u5EA6\u6761 ---------- */\n.f-progress { display: block; }\n\n.f-progress__meta {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 8px;\n  font-size: var(--f-size-sm);\n  color: var(--f-text-2);\n}\n.f-progress__label { font-weight: 600; color: var(--f-text); }\n.f-progress__value { color: var(--f-text-2); font-variant-numeric: tabular-nums; }\n\n.f-progress__track {\n  position: relative;\n  height: var(--f-progress-h, 8px);\n  background: var(--f-surface-sunken);\n  border-radius: 999px;\n  box-shadow: inset 0 1px 2px rgba(0, 0, 0, .06);\n  overflow: hidden;\n}\n\n.f-progress__fill {\n  position: absolute;\n  inset: 0 auto 0 0;\n  width: var(--f-progress-value, 0%);\n  background: var(--f-progress-fill, var(--f-brand-grad));\n  border-radius: inherit;\n  transition: width var(--f-dur-slow) cubic-bezier(.34, 1.56, .64, 1);\n}\n\n/* \u989C\u8272\u53D8\u4F53\uFF1A\u53EA\u6539\u4E00\u4E2A\u53D8\u91CF */\n.f-progress--success { --f-progress-fill: linear-gradient(90deg, #34c759, #22a347); }\n.f-progress--info    { --f-progress-fill: linear-gradient(90deg, #60a5fa, #2563eb); }\n.f-progress--warn    { --f-progress-fill: linear-gradient(90deg, #fbbf24, #f59e0b); }\n.f-progress--danger  { --f-progress-fill: linear-gradient(90deg, #f87171, #dc2626); }\n\n/* \u659C\u7EB9\u6D41\u52A8 */\n.f-progress--striped .f-progress__fill::after {\n  content: "";\n  position: absolute;\n  inset: 0;\n  background-image: linear-gradient(115deg,\n    rgba(255, 255, 255, .26) 25%, transparent 25%,\n    transparent 50%, rgba(255, 255, 255, .26) 50%,\n    rgba(255, 255, 255, .26) 75%, transparent 75%);\n  background-size: 16px 16px;\n  animation: f-progress-stripes 1s linear infinite;\n}\n@keyframes f-progress-stripes { to { background-position: 16px 0; } }\n\n/* \u4E0D\u786E\u5B9A\u8FDB\u5EA6\uFF1A\u4E0D\u77E5\u9053\u8FD8\u5269\u591A\u4E45\u65F6\u6765\u56DE\u6ED1\u52A8 */\n.f-progress--indeterminate .f-progress__fill {\n  width: 38%;\n  animation: f-progress-sweep 1.25s var(--f-ease) infinite;\n}\n@keyframes f-progress-sweep {\n  from { left: -40%; }\n  to   { left: 100%; }\n}\n\n/* \u5206\u6BB5\u914D\u989D\u6761\uFF1A\u8F68\u9053\u66F4\u539A\uFF0C\u5404\u6BB5\u9996\u5C3E\u76F8\u63A5\uFF08--f-seg-from / --f-seg-w\uFF09 */\n.f-progress--seg { --f-progress-h: 28px; }\n\n.f-progress--seg .f-progress__track {\n  background: linear-gradient(90deg, #9ca3af, #6b7280);\n  border-radius: 14px;\n  box-shadow: inset 0 2px 4px rgba(0, 0, 0, .06);\n}\n.f-progress--seg .f-progress__fill { display: none; }\n\n.f-progress__seg {\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  left: var(--f-seg-from, 0%);\n  width: var(--f-seg-w, 0%);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  overflow: hidden;\n  color: #fff;\n  font-size: 11px;\n  font-weight: 700;\n  transition: width var(--f-dur-slow) cubic-bezier(.34, 1.56, .64, 1),\n              left  var(--f-dur-slow) cubic-bezier(.34, 1.56, .64, 1);\n}\n\n.f-progress__seg--green {\n  background: linear-gradient(90deg, #10b981, #059669);\n  box-shadow: 0 0 12px rgba(16, 185, 129, .5);\n  justify-content: flex-end;\n  padding-right: 10px;\n  opacity: .92;\n}\n.f-progress__seg--blue {\n  background: linear-gradient(90deg, #3b82f6, #1d4ed8);\n  box-shadow: 0 0 12px rgba(59, 130, 246, .5);\n  opacity: .88;\n}\n.f-progress__seg--amber {\n  background: linear-gradient(90deg, #f59e0b, #d97706);\n  box-shadow: 0 0 12px rgba(245, 158, 11, .5);\n  opacity: .9;\n}\n.f-progress__seg--violet {\n  background: linear-gradient(90deg, #a78bfa, #7c3aed);\n  box-shadow: 0 0 12px rgba(167, 139, 250, .5);\n  opacity: .9;\n}\n\n.f-progress__center {\n  position: absolute;\n  inset: 0;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 0 12px;\n  color: #fff;\n  font-size: 13px;\n  font-weight: 700;\n  text-shadow: 0 1px 2px rgba(0, 0, 0, .5);\n  pointer-events: none;\n  /* \u7A84\u6761\u91CC\u6587\u5B57\u8FC7\u957F\u65F6\u4F18\u96C5\u622A\u65AD\uFF0C\u4E0D\u6491\u7834\u5706\u89D2 */\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n/* \u7D27\u51D1\u6A21\u5F0F\uFF08\u7A84\u5C4F / \u5361\u7247\u5185\uFF09 */\n.f-progress--compact { --f-progress-h: 6px; }\n.f-progress--seg.f-progress--compact { --f-progress-h: 22px; }\n.f-progress--seg.f-progress--compact .f-progress__center { font-size: 11px; }\n\n/* \u6DF1\u8272\u4E3B\u9898 */\n[data-folio-theme="dark"] .f-progress__track {\n  background: #1c2637;\n  box-shadow: inset 0 1px 2px rgba(0, 0, 0, .4);\n}\n[data-folio-theme="dark"] .f-progress--seg .f-progress__track {\n  background: linear-gradient(90deg, #111827, #0f172a);\n}\n\n/* ---------- 14. \u5DE5\u5177\u7C7B ---------- */\n.f-row { display: flex; align-items: center; gap: 8px; }\n.f-col { display: flex; flex-direction: column; gap: 10px; }\n.f-grow { flex: 1 1 auto; min-width: 0; }\n.f-muted { color: var(--f-text-3); }\n.f-strong { font-weight: 700; }\n.f-num { font-variant-numeric: tabular-nums; }\n.f-divider { height: 1px; background: var(--f-border-soft); margin: 8px 0; }\n.f-scroll-x { overflow-x: auto; }\n\n/* \u6F14\u793A\u9875\u4E13\u7528\uFF08\u4E0D\u5C5E\u4E8E\u7EC4\u4EF6\u5E93\uFF0C\u53EF\u5220\uFF09 */\n.f-demo {\n  padding: 18px 16px 40px;\n  overflow-y: auto;\n  height: 100%;\n  display: flex;\n  flex-direction: column;\n  gap: 22px;\n}\n.f-demo__section { display: flex; flex-direction: column; gap: 10px; }\n.f-demo__title {\n  margin: 0;\n  font-size: 12px;\n  font-weight: 700;\n  letter-spacing: .6px;\n  text-transform: uppercase;\n  color: var(--f-text-3);\n}\n.f-demo__row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }' }, "/folio.js": { "t": "text/javascript; charset=utf-8", "e": '"5d6e57f21d9b635c"', "b": `/* ==========================================================================
   FolioUI \xB7 \u524D\u7AEF\u57FA\u5E93\uFF08\u53EF\u9009\uFF09
   --------------------------------------------------------------------------
   \u63D0\u4F9B RPC\u3001Toast\u3001\u6A21\u6001\u3001\u4E3B\u9898\u3001\u683C\u5F0F\u5316\u3001\u901A\u7528\u589E\u91CF\u5217\u8868\uFF08\u542B FLIP \u52A8\u753B\uFF09\u3002
   \u975E\u5FC5\u9700\u2014\u2014\u4F60\u53EF\u4EE5\u53EA\u5F15\u5165 folio.css \u81EA\u5DF1\u5199\u4EA4\u4E92\u3002

   \u7528\u6CD5\uFF1A  <script src="folio.js"></script>  \u2192 window.Folio
   ========================================================================== */
(() => {
  'use strict';

  const doc = document;

  /* ---------- \u5BBF\u4E3B\u901A\u4FE1 ---------- */
  const webview2 = window.chrome && window.chrome.webview;

  const pending = new Map();
  let seq = 0;

  if (webview2) {
    webview2.addEventListener('message', (e) => {
      const msg = e.data;
      if (!msg) return;

      // \u670D\u52A1\u7AEF\u4E3B\u52A8\u63A8\u9001\uFF1A{ type: "state" | "event", data, name }
      if (msg.type && typeof msg.id !== 'number') {
        if (msg.type === 'state') Folio._stateListeners.forEach((fn) => fn(msg.data));
        if (msg.type === 'event') Folio._eventListeners.forEach((fn) => fn(msg.name, msg.data));
        return;
      }

      if (typeof msg.id !== 'number') return;
      const task = pending.get(msg.id);
      if (!task) return;
      pending.delete(msg.id);
      msg.ok ? task.resolve(msg.data) : task.reject(new Error(msg.error || '\u672A\u77E5\u9519\u8BEF'));
    });
  }

  /**
   * \u8C03\u7528\u5BBF\u4E3B\u3002\u9ED8\u8BA4\u652F\u6301 WebView2\uFF1B\u5176\u5B83\u5BBF\u4E3B\uFF08Electron / Tauri / HTTP\uFF09
   * \u901A\u8FC7 Folio.transport = async (type, data) => result \u8986\u76D6\u3002
   */
  async function rpc(type, data = null, timeout = 30000) {
    if (Folio.transport) return Folio.transport(type, data);
    if (!webview2) throw new Error('\u5F53\u524D\u73AF\u5883\u6CA1\u6709\u5BBF\u4E3B\u6865\uFF0C\u8BF7\u8BBE\u7F6E Folio.transport');

    const id = ++seq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('\u8C03\u7528\u8D85\u65F6\uFF1A' + type));
      }, timeout);

      pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (err) => { clearTimeout(timer); reject(err); }
      });

      webview2.postMessage({ id, type, data });
    });
  }

  /* ---------- \u4E3B\u9898 ---------- */
  const THEME_KEY = 'folio.theme';

  const theme = {
    get() {
      return doc.documentElement.getAttribute('data-folio-theme') || 'light';
    },
    set(name) {
      const value = name === 'dark' ? 'dark' : 'light';
      doc.documentElement.setAttribute('data-folio-theme', value);
      try { localStorage.setItem(THEME_KEY, value); } catch { /* \u5FFD\u7565 */ }
      return value;
    },
    toggle() {
      return theme.set(theme.get() === 'dark' ? 'light' : 'dark');
    },
    /**
     * \u542F\u52A8\u65F6\u8C03\u7528\uFF1A\u4F18\u5148\u8BFB localStorage\uFF0C\u6CA1\u6709\u5219\u7528\u6D45\u8272\uFF08\u9ED8\u8BA4\uFF09\u3002
     * \u60F3\u8981"\u8DDF\u968F\u7CFB\u7EDF"\u5C31\u4F20 true\u3002
     */
    init(followSystem = false) {
      let saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch { /* \u5FFD\u7565 */ }
      if (saved) return theme.set(saved);
      if (!followSystem) return theme.set('light');
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      return theme.set(prefersDark ? 'dark' : 'light');
    }
  };

  /* ---------- Toast ---------- */
  let toastWrap = null;

  function ensureToastWrap() {
    if (toastWrap && toastWrap.isConnected) return toastWrap;
    toastWrap = doc.querySelector('.f-toast-wrap');
    if (!toastWrap) {
      toastWrap = doc.createElement('div');
      toastWrap.className = 'f-toast-wrap';
      doc.body.appendChild(toastWrap);
    }
    return toastWrap;
  }

  function toast(message, kind = 'ok', ms = 2200) {
    const wrap = ensureToastWrap();
    const el = doc.createElement('div');
    el.className = 'f-toast' + (kind === 'ok' ? '' : ' f-toast--' + kind);

    const dot = doc.createElement('span');
    dot.className = 'f-toast__dot';
    const text = doc.createElement('span');
    text.textContent = message;

    el.append(dot, text);
    wrap.appendChild(el);

    setTimeout(() => {
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 220);
    }, ms);
  }

  /* ---------- \u6A21\u6001 ---------- */
  /**
   * Folio.modal({
   *   title, body: 'HTML \u5B57\u7B26\u4E32' | Node,
   *   confirmText, cancelText,
   *   onConfirm: () => boolean | void   // \u8FD4\u56DE false \u4E0D\u5173\u95ED
   *   onCancel
   * })
   */
  function modal(options = {}) {
    const mask = doc.createElement('div');
    mask.className = 'f-modal-mask';

    const box = doc.createElement('div');
    box.className = 'f-modal';

    const head = doc.createElement('div');
    head.className = 'f-modal__head';
    const title = doc.createElement('h3');
    title.className = 'f-modal__title';
    title.textContent = options.title || '';
    const close = doc.createElement('button');
    close.className = 'f-btn f-btn--icon f-btn--ghost f-btn--sm';
    close.textContent = '\u2715';
    head.append(title, close);

    const body = doc.createElement('div');
    body.className = 'f-modal__body';
    if (typeof options.body === 'string') body.innerHTML = options.body;
    else if (options.body instanceof Node) body.appendChild(options.body);

    const foot = doc.createElement('div');
    foot.className = 'f-modal__foot';
    const cancel = doc.createElement('button');
    cancel.className = 'f-btn';
    cancel.textContent = options.cancelText || '\u53D6\u6D88';
    const confirm = doc.createElement('button');
    confirm.className = 'f-btn f-btn--primary';
    confirm.textContent = options.confirmText || '\u786E\u5B9A';
    foot.append(cancel, confirm);

    box.append(head, body, foot);
    mask.appendChild(box);
    doc.body.appendChild(mask);

    const closeModal = () => mask.remove();

    close.addEventListener('click', closeModal);
    cancel.addEventListener('click', () => {
      if (options.onCancel) options.onCancel();
      closeModal();
    });
    mask.addEventListener('click', (e) => { if (e.target === mask) closeModal(); });

    confirm.addEventListener('click', async () => {
      if (!options.onConfirm) return closeModal();
      confirm.disabled = true;
      try {
        const keep = await options.onConfirm();
        if (keep !== false) closeModal();
      } finally {
        confirm.disabled = false;
      }
    });

    doc.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') {
        closeModal();
        doc.removeEventListener('keydown', esc);
      }
    });

    return { close: closeModal, body, box };
  }

  /* ---------- \u683C\u5F0F\u5316 ---------- */
  const format = {
    /** 12.3 \u2192 "12.3"\uFF1B12.0 \u2192 "12"\uFF1B\u6700\u591A 3 \u4F4D\u5C0F\u6570 */
    price(v) {
      const n = Number(v);
      if (!Number.isFinite(n)) return '\u2014';
      if (n >= 100) return n.toFixed(2).replace(/\\.?0+$/, '');
      return n.toFixed(3).replace(/0+$/, '').replace(/\\.$/, '');
    },
    /** \u5343\u5206\u4F4D\u91D1\u989D */
    money(v, digits = 2) {
      const n = Number(v) || 0;
      return n.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    },
    /** 1000000 \u2192 "1M"\uFF1B128000 \u2192 "128K" */
    ctx(n) {
      n = Number(n) || 0;
      if (n >= 1e6) return (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 2).replace(/\\.?0+$/, '') + 'M';
      if (n >= 1e3) return (n / 1e3).toFixed(n % 1e3 === 0 ? 0 : 1).replace(/\\.?0+$/, '') + 'K';
      return String(n);
    }
  };

  /* ---------- \u901A\u7528\u589E\u91CF\u5217\u8868 ---------- */
  /**
   * \u53EA\u66F4\u65B0\u53D8\u5316\u7684\u90E8\u5206\uFF0C\u987A\u5E8F\u53D8\u5316\u65F6\u505A FLIP \u52A8\u753B\uFF0C\u5E76\u4FDD\u6301\u6EDA\u52A8\u4F4D\u7F6E\u3002
   *
   * const ins = Folio.list(el, {
   *   gap: 10,                                  // \u5361\u7247\u95F4\u8DDD\uFF08\u4E0E CSS \u7684 gap \u4E00\u81F4\uFF09
   *   key: item => item.id,
   *   fingerprint: item => \`\${item.price}\`,
   *   render: (item, el) => { ... }             // el \u5DF2\u5B58\u5728\u5219\u590D\u7528\uFF0C\u4F60\u53EA\u9700\u66F4\u65B0\u5185\u5BB9
   * });
   * ins.update(items);
   */
  function list(container, options) {
    const keyOf = options.key || ((item, i) => String(i));
    const fingerprintOf = options.fingerprint || ((item) => JSON.stringify(item));
    const render = options.render || (() => {});
    const create = options.create || ((item) => {
      const el = doc.createElement('div');
      el.className = 'f-card';
      return el;
    });
    const gap = options.gap;
    if (gap != null) container.style.gap = gap + 'px';

    const nodes = new Map();   // key -> element
    let orderKey = '';
    let contentKey = '';

    function buildFirst(items) {
      container.replaceChildren();
      nodes.clear();
      const frag = doc.createDocumentFragment();
      items.forEach((item, i) => {
        const el = create(item, i);
        el.dataset.fkey = String(keyOf(item, i));
        el.style.setProperty('--i', String(Math.min(i, 12)));
        el.classList.add('f-card--enter');
        render(item, el, i);
        nodes.set(el.dataset.fkey, el);
        frag.appendChild(el);
      });
      container.appendChild(frag);
    }

    function patch(items) {
      items.forEach((item, i) => {
        const el = nodes.get(String(keyOf(item, i)));
        if (el) render(item, el, i);
      });
    }

    function reorder(items) {
      const scrollTop = container.scrollTop;
      const firstRects = new Map();
      for (const [k, el] of nodes) {
        if (el.isConnected) firstRects.set(k, el.getBoundingClientRect());
      }

      const next = new Map();
      const frag = doc.createDocumentFragment();

      items.forEach((item, i) => {
        const k = String(keyOf(item, i));
        let el = nodes.get(k);
        if (!el) {
          el = create(item, i);
          el.dataset.fkey = k;
          el.classList.remove('f-card--enter');
        } else {
          render(item, el, i);
        }
        next.set(k, el);
        frag.appendChild(el);
      });

      nodes.clear();
      next.forEach((v, k) => nodes.set(k, v));

      container.replaceChildren(frag);
      container.scrollTop = scrollTop;

      // FLIP\uFF1A\u53EA\u52A8\u4F4D\u7F6E\u53D1\u751F\u53D8\u5316\u7684\u5143\u7D20
      for (const [k, first] of firstRects) {
        const el = nodes.get(k);
        if (!el || !el.animate) continue;
        const last = el.getBoundingClientRect();
        const dx = first.left - last.left;
        const dy = first.top - last.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;

        el.animate(
          [{ transform: \`translate(\${dx}px, \${dy}px)\` }, { transform: 'translate(0, 0)' }],
          { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' }
        );
      }
    }

    function update(items) {
      items = items || [];

      const nextOrder = items.map((item, i) => String(keyOf(item, i))).join('\\u0001');
      const nextContent = nextOrder + '\\u0002' +
        items.map((item) => String(fingerprintOf(item))).join('\\u0001');

      // \u5185\u5BB9\u5B8C\u5168\u6CA1\u53D8\uFF1A\u4E0D\u52A8 DOM
      if (nextContent === contentKey && nodes.size === items.length) return;

      if (nodes.size === 0) {
        buildFirst(items);
      } else if (nextOrder === orderKey) {
        patch(items);
      } else {
        reorder(items);
      }

      orderKey = nextOrder;
      contentKey = nextContent;
    }

    return {
      update,
      get size() { return nodes.size; },
      reset() { nodes.clear(); orderKey = ''; contentKey = ''; container.replaceChildren(); }
    };
  }

  /* ---------- \u8FDB\u5EA6\u6761 ---------- */
  const progress = {
    /**
     * \u8BBE\u7F6E\u5355\u6761\u8FDB\u5EA6\u3002value \u76F8\u5BF9 max \u6362\u7B97\u6210\u767E\u5206\u6BD4\uFF0C\u8FD4\u56DE\u5B9E\u9645\u767E\u5206\u6BD4\u3002
     * \u4F20\u5165 fill \u5143\u7D20\u6216\u4EFB\u610F\u5E26 --f-progress-value \u7684\u5BB9\u5668\u90FD\u884C\u3002
     */
    set(el, value, max = 100) {
      if (!el) return 0;
      const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
      el.style.setProperty('--f-progress-value', pct.toFixed(2) + '%');
      return pct;
    },

    /** \u8BBE\u7F6E\u67D0\u4E00\u6BB5\u7684\u8D77\u70B9\u4E0E\u5BBD\u5EA6\uFF08\u90FD\u662F\u767E\u5206\u6BD4\uFF09 */
    segment(el, from, width) {
      if (!el) return;
      const f = Math.max(0, Number(from) || 0);
      const w = Math.max(0, Number(width) || 0);
      el.style.setProperty('--f-seg-from', f.toFixed(3) + '%');
      el.style.setProperty('--f-seg-w', w.toFixed(3) + '%');
    },

    /**
     * \u4E00\u6B21\u6027\u8BBE\u7F6E\u591A\u6BB5\uFF0C\u81EA\u52A8\u9996\u5C3E\u76F8\u63A5\u3002
     * list \u5F62\u5982 [{ value: 0.011 }, { value: 0.62 }]\uFF0C\u4E5F\u53EF\u5E26 from \u8986\u76D6\u8D77\u70B9\u3002
     */
    segments(container, list) {
      if (!container) return;
      const segs = container.querySelectorAll('.f-progress__seg');
      let cursor = 0;
      Array.prototype.forEach.call(segs, (el, i) => {
        const item = (list && list[i]) || {};
        const w = Number(item.value) || 0;
        progress.segment(el, item.from == null ? cursor : item.from, w);
        cursor += w;
      });
    },

    /** \u5207\u6362"\u4E0D\u786E\u5B9A\u8FDB\u5EA6"\uFF08\u6765\u56DE\u6ED1\u52A8\uFF09 */
    indeterminate(el, on = true) {
      if (el) el.classList.toggle('f-progress--indeterminate', !!on);
    }
  };

  /* ---------- \u62D6\u52A8\u6761\uFF08\u65E0\u8FB9\u6846\u7A97\u53E3\uFF09 ---------- */
  function bindDrag(el, sender) {
    if (!el) return;
    el.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      (sender || ((msg) => webview2 && webview2.postMessage(msg)))({ type: 'window.drag' });
    });
  }

  /* ---------- \u5BFC\u51FA ---------- */
  const Folio = {
    rpc,
    toast,
    modal,
    format,
    list,
    progress,
    bindDrag,
    theme,
    /** \u81EA\u5B9A\u4E49\u4F20\u8F93\u5C42\uFF1Aasync (type, data) => result */
    transport: null,
    _stateListeners: [],
    _eventListeners: [],
    /** \u8BA2\u9605\u5BBF\u4E3B\u63A8\u9001\u7684 state */
    onState(fn) { Folio._stateListeners.push(fn); },
    /** \u8BA2\u9605\u5BBF\u4E3B\u63A8\u9001\u7684\u81EA\u5B9A\u4E49\u4E8B\u4EF6 */
    onEvent(fn) { Folio._eventListeners.push(fn); },
    get host() { return webview2 ? 'webview2' : 'browser'; }
  };

  window.Folio = Folio;
})();` }, "/icons/baidu.png": { "t": "image/png", "e": '"af9841b6f0923f89"', "b64": "AAABAAEAQEAAAAEAIAAoQgAAFgAAACgAAABAAAAAgAAAAAEAIAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA////Kv///4/////V////8/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////P////V////j////yoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD///8G////lf////3////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9////lf///wYAAAAAAAAAAAAAAAD///8G////vf////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+9////BgAAAAAAAAAA////lf///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////5UAAAAA////Kv////3////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9////Kv///4////////////////////////////////////////////////////////////////////////////3y8f/2vLn/8JSP/+2Efv/tg33/74yH//Gcl//0s7D/+M7M//3x8P///////////////////////////////////////////////////////////////////////e/v//jNy//0sq7/8ZuX/+6Lhv/tg33/7YR+//CVkf/2vrz//vT0/////////////////////////////////////////////////////////////////////////////////////4/////V/////////////////////////////////////////////////////////////////Ojn/+2Aev/iOC//4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/5UtD/+t3cf/xn5v/9sC9//ve3P/86+r//vPy//zq6f/63Nv/9r68//GdmP/rdG7/5UhA/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+M7Mv/uhYD//ezr///////////////////////////////////////////////////////////////////////////V////8///////////////////////////////////////////////////////////9bay/+M9NP/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+NAOP/2vrz/////////////////////////////////////////////////////////////////////8///////////////////////////////////////////////////////////9LCs/+IzKv/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4jYt//W6t///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+tzb/+I2Lf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/iOTD/++Tj/////////////////////////////////////////////////////////////////////////////////////////////////////////////////+ljXP/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+I+Nv/sfXf/8qmm//W7uP/1wb7/9cG+//XBvv/1wb7/9cG+//XBvv/sgXz/4TIp/+EyKf/hMin/4TIp/+VNRf/vko3/87Gt//XBvv/1wb7/9cG+//XBvv/1wb7/9cG+//XBvv/xpKD/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+pvaP////////////////////////////////////////////////////////////////////////////////////////////////////////////rb2f/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+p0bv/86+r/////////////////////////////////////////////////8aSg/+EyKf/hMin/4TIp/+yAe//++Pj/////////////////////////////////////////////////+NXT/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin//Obl///////////////////////////////////////////////////////////////////////////////////////////////////////xm5f/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//Ccl/////////////////////////////////////////////////////////////GkoP/hMin/4TIp/+RKQ//99/f///////////////////////////////////////////////////////jV0//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//Kmov//////////////////////////////////////////////////////////////////////////////////////////////////////6WRe/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+ZXUP/++/v///////////////////////76+f/99PT//fT0//329v/////////////////xpKD/4TIp/+EyKf/sgXz///////////////////////309P/98vL//fLy//3y8v/+/v7////////////41dP/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/rcGr//////////////////////////////////////////////////////////////////////////////////////////////////////+ZTS//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/3ycf/////////////////+dbU/+dcVf/hNCv/4TIp/+EyKf/nX1j/////////////////8aSg/+EyKf/hMin/8J2Z/////////////////+2Ggf/hMin/4TIp/+EyKf/hMin/++bk////////////+NXT/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/6F9Y///////////////////////////////////////////////////////////////////////////////////////////////////////kRDz/4TIp/+EyKf/hMin/4TIp/+EyKf/iPTT//vz8/////////////O/v/+NBOP/hMin/4TIp/+EyKf/hMin/519Y//////////////////GkoP/hMin/4TIp//Ghnf/////////////////lTUX/4TIp/+EyKf/hMin/4TIp//vm5P////////////jV0//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+ZQSf//////////////////////////////////////////////////////////////////////////////////////////////////////5UtE/+EyKf/hMin/4TIp/+EyKf/hMin/5lZP//////////////////Oyr//hMin/4TIp/+EyKf/hMin/4TIp/+dfWP/////////////////xpKD/4TIp/+EyKf/xoZ3/////////////////5EhA/+EyKf/hMin/4TIp/+EyKf/75uT////////////41dP/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/nV1D//////////////////////////////////////////////////////////////////////////////////////////////////////+twav/hMin/4TIp/+EyKf/hMin/4TIp/+dfV//////////////////ypqL/4TIp/+EyKf/hMin/4TIp/+EyKf/nX1j/////////////////8aSg/+EyKf/hMin/8aGd/////////////////+RIQP/hMin/4TIp/+EyKf/hMin/++bk////////////+NXT/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/7Hx3///////////////////////////////////////////////////////////////////////////////////////////////////////xnpr/4TIp/+EyKf/hMin/4TIp/+EyKf/kSkP/////////////////+dfV/+EyKf/hMin/4TIp/+EyKf/hMin/519Y//////////////////GkoP/hMin/4TIp//Ghnf/////////////////kSED/4TIp/+EyKf/hMin/4TIp//vm5P////////////jV0//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//Oqp////////////////////////////////////////////////////////////////////////////////////////////////////////e7t/+I4L//hMin/4TIp/+EyKf/hMin/4TIp//vm5P/////////////////vlJD/4TIp/+EyKf/hMin/4TIp/+dfWP/////////////////xpKD/4TIp/+EyKf/xoZ3/////////////////5EhA/+EyKf/hMin/4TIp/+EyKf/75uT////////////41dP/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+M9NP/+9fX////////////////////////////////////////////////////////////////////////////////////////////////////////////uiYT/4TIp/+EyKf/hMin/4TIp/+EyKf/sgXz///////////////////////nc2v/zsq//8qyo//KsqP/1vrv/////////////////8aSg/+EyKf/hMin/8aGd/////////////////+RIQP/hMin/4TIp/+EyKf/hMin/++bk////////////+NXT/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/wlZH//////////////////////////////////////////////////////////////////////////////////////////////////////////////////vf2/+ZQSf/hMin/4TIp/+EyKf/hMin/4TIp//fJxv////////////////////////////////////////////////////////////GkoP/hMin/4TIp//Ghnf/////////////////kSED/4TIp/+EyKf/hMin/4TIp//vm5P////////////jV0//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/nWFH///v6///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////63dv/5EI5/+EyKf/hMin/4TIp/+EyKf/jQDj/9Le0///////////////////////////////////////////////////////xpKD/4TIp/+EyKf/xoZ3/////////////////5EhA/+EyKf/hMin/4TIp/+EyKf/75uT////////////41dP/4TIp/+EyKf/hMin/4TIp/+EyKf/kRz7/++Tj//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////nW1f/kQzv/4TIp/+EyKf/hMin/4TIp/+EyKf/qcWv/9sXC//3x8P//////////////////////////////////////8aSg/+EyKf/hMin/8aGd/////////////////+RIQP/hMin/4TIp/+EyKf/hMin/++bk////////////+NXT/+EyKf/hMin/4TIp/+EyKf/lSED/+97c////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////++Tj/+dVTv/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TUs/+E3Lv/hNy7/6GNd//////////////////GkoP/hMin/4TIp/+NCOf/lT0j/5U9I/+VPSP/hNSz/4TIp/+EyKf/hMin/4TIp/+RMRP/lT0j/5U9I/+RJQf/hMin/4TIp/+EyKf/nW1T//Orp///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+9/b/7Hhy/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+dfV//////////////////xpKD/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/tgXz///r6///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////xmpb/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/nX1f/////////////////8aSg/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+I0K//ypKD///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////W2s//iNy//4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/519X//////////////////GkoP/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+M6Mf/2v7z/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+MvJ/+M/Nv/hMin/4TIp/+EyKf/hMin/4TIp/+dfV//////////////////xpKD/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+RDOv/509H////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////50tD/4zsz/+EyKf/hMin/4TIp/+EyKf/mWVL/++Pi//vj4v/74+L/75SQ/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+NAOP/62tj/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////++Tj//Syr//zp6P/9LSx//zn5f////////////////////////////jKyP/iOTD/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+M8NP/509H////////////////////////////74+L/9LKv//Ono//1tbH//Ofm///////////////////////////////////////////////////////////////////////////////////////////////////////97u3/63Zw/+IzKv/hMin/4TIp/+EyKf/iMyr/7Hx2//719f//////////////////////9LOw/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/2v7z///////////////////////3x8P/rdW//4TIp/+EyKf/hMin/4TIp/+I0K//sfHf//vPy///////////////////////////////////////////////////////////////////////////////////////97+//5k9H/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/oYVr///z8///////////////////////senT/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/uhYD///////////////////////74+P/nWFH/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+dVTv/+9fX/////////////////////////////////////////////////////////////////////////////////7YR+/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//KkoP///////////////////////vPz/+VMRP/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/mU0z//vj4///////////////////////wmJP/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/75CL////////////////////////////////////////////////////////////////////////////+dbU/+I0K//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/nW1P////////////////////////////51dP/4jgv/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/jPDT/+t3b////////////////////////////5k9H/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+I3Lv/7397//////////////////////////////////////////////////////////////////////+2Ae//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//zp6P////////////////////////////SvrP/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/9bu4////////////////////////////+97c/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/742H///////////////////////////////////////////////////////////////////////mT0j/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/2wb7/////////////////////////////////9LGt/+I4L//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/jOzP/9bq2//////////////////////////////////W1sf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+dbVP//////////////////////////////////////////////////////////////////////4zox/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/9r26///////////////////////////////////////51tT/6WNc/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/paGH/+tzb///////////////////////////////////////0sa3/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/kRj7//////////////////////////////////////////////////////////////////////+RDOv/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//W6tv/////////////////////////////////////////////////51tT/8JSP/+x4c//pZV7/7Hp0//CWkv/629n/////////////////////////////////////////////////862q/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/5k9H///////////////////////////////////////////////////////////////////////oXlf/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/4z83///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fDwf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+lpY///////////////////////////////////////////////////////////////////////7Hlz/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/iOTD///v6///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+8/P/4jQr/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/uhYD///////////////////////////////////////////////////////////////////////a+u//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/6mtk/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+hfWP/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/+MrH/////////////////////////////////////////////////////////////////////////v7/5lFJ/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//nS0P/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////3xsT/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/51tU//////////////////////////////////////////////////////////////////////////////////a8uf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+x6dP/////////////////+8/P/8JmU/+dbU//kQjn/5EU9/+puaP/3xsT/////////////////////////////////////////////////9sC9/+prZP/kQzv/5EM6/+heV//xnpr//vb1/////////////////+puaP/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4jQr//fGxP//////////////////////////////////////////////////////////////////////////////////////8qSg/+I0K//hMin/4TIp/+EyKf/hMin/4TIp/+heV//+8/P////////////51NL/5EQ8/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//CUj///////////////////////////////////////7omD/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+VJQf/629r////////////97+//51dP/+EyKf/hMin/4TIp/+EyKf/hMin/4jcu//Otqv/////////////////////////////////////////////////////////////////////////////////////////////////509H/63Rt/+NAOP/iNi3/5k9I//GdmP//+/r////////////75OP/4z41/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/9r26////////////////////////////9LGt/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/5EM6//3r6/////////////74+P/wl5L/5U1F/+I1LP/kQzr/7Hhz//rY1v//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////6mpj/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+hcVf///////////////////////////+ZQSf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/rdnD/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+tva/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/++Pi//////////////////rY1v/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4jQr//zm5f////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////KhnP/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//Klov/////////////////xmZX/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/zran////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////seXP/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/vkIv/////////////////7YR+/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/7oWA////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////6mxm/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/7YB6/////////////////+t0bf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+x4c////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+txa//hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+x5c//////////////////qbWf/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/sfXj////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////uiYP/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/wl5L/////////////////7ouG/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/8JWR////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9bi1/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/9bi1//////////////////Otqf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp//fEwf////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////709P/kQjn/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4jQr//vj4v/////////////////62df/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+VJQf//+fn/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8qSg/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+x7df///////////////////////////+pvaP/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/0sKz///////////////////////////////////////////////////////////////////////////////////////////////////////////P////////////////////////////////////////////////////////////////////////////////////////////6+v/mUUn/4TIp/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+I2Lf/74eD////////////////////////////619b/4jMq/+EyKf/hMin/4TIp/+EyKf/hMin/4TIp/+EyKf/nWlP///39//////////////////////////////////////////////////////////////////////////////////////////////////////P////V/////////////////////////////////////////////////////////////////////////////////////////////////Ofl/+ZTS//hMin/4TIp/+EyKf/hMin/4TIp/+I2Lf/1t7T///////////////////////////////////////Otqf/iNCv/4TIp/+EyKf/hMin/4TIp/+EyKf/nWFH//ezr///////////////////////////////////////////////////////////////////////////////////////////////////////////V////j//////////////////////////////////////////////////////////////////////////////////////////////////////+9/f/8Z6a/+dXT//jOjH/5EQ8/+x4c//62tj/////////////////////////////////////////////////+dTS/+t0bv/kQzr/4zox/+dZUv/ypKD///r6////////////////////////////////////////////////////////////////////////////////////////////////////////////////j////yr////9/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////f///yoAAAAA////lf///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////5UAAAAAAAAAAP///wb///+9/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////73///8GAAAAAAAAAAAAAAAA////Bv///5X////9/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////f///5X///8GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA////Kv///4/////V////8/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////P////V////j////yoAAAAAAAAAAAAAAAAAAAAA+AAAAAAAAB/gAAAAAAAAB8AAAAAAAAADgAAAAAAAAAGAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAABgAAAAAAAAAHAAAAAAAAAA+AAAAAAAAAH+AAAAAAAAB8=" }, "/icons/bilibili.png": { "t": "image/png", "e": '"9566a02d9d66bbea"', "b64": "AAABAAEAICAAAAEAIACoEAAAFgAAACgAAAAgAAAAQAAAAAEAIAAAAAAAABAAABMLAAATCwAAAAAAAAAAAAD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A1qEAANahAADWoQAG1qEAb9ahAMvWoQD01qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD01qEAy9ahAG/WoQAG1qEAANahAADWoQAA1qEAG9ahAM/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahANDWoQAb1qEAANahAAfWoQDQ1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahANHWoQAH1qEAbtahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAG7WoQDH1qEA/9ahAP/WoQD/1qEAtdahABjWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahABvWoQC11qEA/9ahAP/WoQD/1qEAx9ahAPnWoQD/1qEA/9ahAP/WoQAZ1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahABjWoQD/1qEA/9ahAP/WoQDz1qEA/9ahAP/WoQD/1qEA/9ahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEAANahAADWoQAA1qEAANahAErWoQDn1qEA5NahAErWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAErWoQDn1qEA5NahAErWoQAA1qEAANahAADWoQAA1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQAA1qEAANahAADWoQAA1qEA5tahAP/WoQD/1qEA59ahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEA5tahAP/WoQD/1qEA59ahAADWoQAA1qEAANahAADWoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAADWoQAA1qEAANahAADWoQD/1qEA/9ahAP/WoQD/1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQD/1qEA/9ahAP/WoQD/1qEAANahAADWoQAA1qEAANahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEAANahAADWoQAA1qEAANahAP/WoQD/1qEA/9ahAP/WoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAP/WoQD/1qEA/9ahAP/WoQAA1qEAANahAADWoQAA1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQAA1qEAANahAADWoQAA1qEA5tahAP/WoQD/1qEA5tahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEA5tahAP/WoQD/1qEA5tahAADWoQAA1qEAANahAADWoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAADWoQAA1qEAANahAADWoQBJ1qEA5tahAObWoQBJ1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQBJ1qEA5tahAObWoQBJ1qEAANahAADWoQAA1qEAANahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQD/1qEA/9ahAP/WoQD/1qEA+dahAP/WoQD/1qEA/9ahABnWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAGdahAP/WoQD/1qEA/9ahAPjWoQDH1qEA/9ahAP/WoQD/1qEAttahABnWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahABnWoQC21qEA/9ahAP/WoQD/1qEAx9ahAG3WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQBt1qEABtahAM/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA0NahAAfWoQAA1qEAG9ahAM/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAM/WoQAb1qEAANahAADWoQAA1qEABtahAG7WoQDH1qEA89ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA/9ahAP/WoQD/1qEA89ahAMfWoQBu1qEABtahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEADtahAMXWoQD/1qEA/9ahAP/WoQD/1qEAxdahAA/WoQAA1qEAANahAADWoQAA1qEADtahAMXWoQD/1qEA/9ahAP/WoQD/1qEAxdahAA/WoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAAbWoQDF1qEA/9ahAP/WoQD/1qEA/9ahAMXWoQAP1qEAANahAADWoQAA1qEAANahAADWoQAA1qEADtahAMXWoQD/1qEA/9ahAP/WoQD/1qEAxdahAAbWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAYtahAP/WoQD/1qEA/9ahAP/WoQDF1qEADtahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEADtahAMXWoQD/1qEA/9ahAP/WoQD/1qEAY9ahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQBf1qEA/9ahAP/WoQD/1qEAxdahAA7WoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEADtahAMXWoQD/1qEA/9ahAP/WoQBf1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAATWoQCg1qEA6tahAKjWoQAO1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEAANahAADWoQAA1qEADtahAKjWoQDr1qEAoNahAATWoQAA1qEAANahAADWoQAA1qEAAP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A////AP///wD///8A///////////AAAADgAAAAQAAAAAAAAAAA///wAf//+AP///wD///8A////AP///wDw/w8A8P8PAPD/DwDw/w8A8P8PAPD/DwD///8A////AH///gA///wAAAAAAAAAAAgAAAAcAAAAP8A8A/+AfgH/gP8B/4H/gf+D/8H/////8=" }, "/icons/github.png": { "t": "image/png", "e": '"07ed688be6d6288a"', "b64": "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AAAAAAAAKysrBhYWGUcWFhiVFRUYvxUVGNkWFhfzFhYX8xUVGNkVFRi/FhYYlRYWGUcrKysGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=" }, "/icons/mail.png": { "t": "image/png", "e": '"2369a3f338b13167"', "b64": "AAABAAEAICAAAAEAIACoEAAAFgAAACgAAAAgAAAAQAAAAAEAIAAAAAAAABAAABILAAASCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAj631GWiI9JBOdPPVLlvx8xpM8f0JP/D/DEHx/yBS8/w0YfTyUnn303KT+Iubsf8XAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAaor0SEJr8twMQO//ADfv/wE47/8BOPD/ATnw/wE58f8BOvL/ATrz/wE78/8CO/T/Ajz1/xFI9v9XfvnTlq3/OAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAATnb1GkNr89EDOe//ADfv/wE48P8BOPD/ATnx/wE58v8BOvL/ATrz/wE79P8CPPT/Ajz1/wI99v8CPff/Aj74/wM/+P8OSPn/aIz7v9HR/wsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFyA9U4aSvD6ATjv/wE48P8BOfD/ATnx/wE68v8BOvP/ATvz/wI79P8CPPX/Aj32/wI99v8CPvf/Aj74/wM/+f8DQPn/A0D6/wNB+/8DQfz/R3T98bvM/y0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABbfvVlDEHw/gE48P8BOfH/Fkrz/0tz9v9sjfj/dpX5/2+Q+f9Te/j/KFr3/wI99/8CPvj/Az/4/wM/+f8DQPr/A0D6/wNB+/8DQfz/A0L8/wRC/f8EQ/7/M2b++8DR/z0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWXz1UAtA8f4FPPH/XYH3/8bS/P/9/f//////////////////////////////////5ev+/5av/f8xY/v/A0H7/wNB/P8DQvz/BEL9/wRD/f8EQ/7/BEP+/wRE//8ERP//Tnv/+P///yQAAAAAAAAAAAAAAAAAAAAAAAAAAEx79hsYS/P6PGf1/9Xf/f////////////////////////////////////////////////////////////////+4yv7/NGb9/wRD/v8EQ/7/BEP+/wRE//8ERP//BET//wRE//8FRf//2e3w2LHrxA0AAAAAAAAAAAAAAAAAAAAAOmb11nKS+f/8/f/////////////////////////////////////////////////////////////////////////////8/f//kq7//w5L//8ERP//BET//wRE//8ERP//BET//wdG///k8vT/b9OhwwAAAAAAAAAAAAAAAFV89lSJpPr8////////////////////////////////////////////////////////////////////////////////////////////////2OL//zhr//8ERP//BET//wRE//8ERP//X4j///////9VypD+kNq1PgAAAAAAAAAAs8T8sv//////////////////////////////////////////////////////////////////////////////////////////////////////////+/z//4yp//8nXv//FlH//2eO///1+P///////4nbsv9lz5rVAAAAAP///w+u4/z6LLf4/wqs9v8/vvj/y+39////////////////////////////7siG/+GdJ//gmB3/57FT//bhvf/+/fv/9d62/+izWP/hnSj/4qEw/+7Ihv//////////////////////////////////////q+XI/yi9c/+m6cgXktn7egis9v8Fq/b/Bav2/wWr9v8VsPf/7Pn+///////////////////////jojT/3pUV/96VFf/elRX/3pUV/9+WF//elRX/3pUV/96VFf/elRX/5apD//////////////////////////////////////+46dH/HLps/33Xqo1eyfrPBav2/wWr9v8Fq/b/Bav2/wWr9v+q4/z///////////////////////vx4P/flxv/35YY/9+WGP/flhj/35YY/9+WGP/flhj/35YY/+WsSf/+/Pj//////////////////////////////////////7Xp0P8cu23/ZNGc0zy++fEGrPf/Bqz3/was9/8GrPf/Bqz3/53e/P////////////79+//ioTD/57NZ/9+XG//flxv/35cb/9+XG//flxv/35cb/9+XG//flxv/35gc/+m4Y//hny3///79////////////////////////////puTG/xy7bv9JyIvyJLf4/Aat9/8Grff/Bq33/wat9/8Grff/ruT8/////////////////+GgL//fmR//35kf/9+ZH//fmR//35kf/9+ZH//fmR//35kf/9+ZH//fmR//35kf/+KiM/////////////////////////////////972Kv/HLxv/zDCe/0Tsvf/Bq73/wau9/8Grvf/Bq73/wau9//B6/3/////////////////6rtr/9+aIv/fmiL/35oi/9+aIv/fmiL/35oi/9+aIv/fmiL/35oi/9+aIv/fmiL/6r1v/////////////////////////////////0PIiP8cvHD/Jb91/wew9/8Hr/f/B6/3/wev9/8Hr/f/B6/3/83v/f/////////////////35MT/4Jwl/+CcJf/gnCX/4Jwl/+CcJf/gnCX/4Jwl/+CcJf/gnCX/4Jwl/+CcJf/358r////////////////////////////U8+T/HL1w/xy9cP8jv3X/FbX4/gex+P8Hsfj/B7H4/wex+P8Hsfj/0PD+///////////////////////jpTv/4J0p/+CdKf/gnSn/4J0p/+CdKf/gnSn/4J0p/+CdKf/gnSn/46U7/////////////////////////////////2rUov8cvnH/HL5x/zDEfv0rvfr1B7L4/wey+P8Hsvj/B7L4/wey+P/N7/7//////////////////////+axVf/gniz/4J4s/+CeLP/gniz/4J4s/+CeLP/gniz/4J4s/+CeLP/ns1r////////////////////////////N8eD/Hr9z/xy+cv8cvnL/RcuM80LF+d0Hs/j/B7P4/wez+P8Hs/j/B7P4/7Ln/f//////////////////////7suN/+CgL//goC//4KAv/+CgL//goC//4KAv/+CgL//goC//4KAv/+/Olf//////////////////////8fv2/z7IiP8cv3P/HL9z/xy/c/9f0pzWVsv6ngi0+P8ItPj/CLT4/wi0+P8ItPj/jd38///////////////////////78uP/4qQ4/+GhMv/hoTL/4aEy/+GhMv/hoTL/4aEy/+GhMv/ipjz//PXq//////////////////r+/P9d0pz/HL90/xy/dP8cv3T/HL90/3bYq5FZ0v8oCrb5/wi2+f8Itvn/CLb5/wi2+f9Zzvv////////////////////////////03LT/4aM3/+GiNP/hojT/4aI0/+GiNP/hojT/4aM3//Xhvf/////////////////1/Pn/YNOe/xzAdf8cwHX/HMB1/xzAdf8iwnn/l+O9GwAAAAA4xfnkCbf5/wm3+f8Jt/n/Cbf5/x29+v/8/v/////////////////////////////57NX/68J6/+SsSv/hozj/46pG/+q+cv/46tH/////////////////3PXq/0fMkP8cwXb/HMF2/xzBdv8cwXb/HMF2/1fSmtsAAAAAAAAAAFHN+VsJuPn/Cbj5/wm4+f8JuPn/Cbj5/77s/f//////////////////////////////////////////////////////////////////////9v36/5Hhvf8kw3v/HMF3/xzBd/8cwXf/HMF3/xzBd/8ewnj/fNyuSAAAAAAAAAAAAAAAADzH+toJufr/Cbn6/wm5+v8Jufr/Ts37////////////////////////////////////////////////////////////8Pv2/5fjwf8zyIX/HMJ4/xzCeP8cwnj/HMJ4/xzCeP8cwnj/HMJ4/1vTnM8AAAAAAAAAAAAAAAAAAAAAUtH/HB/B+/oJuvr/Cbr6/wm6+v8Juvr/we7+////////////////////////////////////////////6Pnx/3zcsf8nxX//HcJ4/x3CeP8dwnj/HcJ4/x3CeP8dwnj/HcJ4/x3CeP84yoj5edu2FQAAAAAAAAAAAAAAAAAAAAAAAAAAVdD8VxO++v4Ku/r/Crv6/wq7+v8rxfv/8fv//////////////////////////////////83y4f8pxoH/HcN5/x3Def8dw3n/HcN5/x3Def8dw3n/HcN5/x3Def8dw3n/KseC/nrbsEcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVtL9axC/+/4KvPr/Crz6/wq8+v9Y0fz/+f3/////////////////////////////SM+T/x3Eev8dxHr/HcR6/x3Eev8dxHr/HcR6/x3Eev8dxHr/HcR6/ynHgv53269cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWdT8Ux3C+/sKvfv/Cr37/wq9+/9V0fz/9fz///////////////////////8fxXz/HcR7/x3Ee/8dxHv/HcR7/x3Ee/8dxHv/HcR7/x3Ee/8+zI73eNyxSAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAT9P/HULN/dYKvvv/Cr77/wq++/81yfv/yfH+/////////////////0vQlv8dxHv/HcR7/x3Ee/8dxHv/HcR7/x3Ee/8jxn//ZNilyY7juBIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFvV/FQ+zPzhDb/7/wu/+/8Nv/v/ZNb8/8/y/v//////zfLi/yzJhf8dxXz/HcV8/x3FfP8pyIP/YNei147jvj8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABn1vglYtb9l0vQ+9kyyvz0Isb7/TfL+/5y2/38qun18aDnytyD4LfFjeK8gq7o0RYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/8AD//8AAP/8AAA/+AAAH/AAAA/gAAAHwAAAA8AAAAOAAAABgAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAGAAAABwAAAA8AAAAPgAAAH8AAAD/gAAB/8AAA//wAA///AA/8=" }, "/icons/pan.ico": { "t": "image/x-icon", "e": '"b14f08233208c77a"', "b64": "AAABAAEAICAAAAEAIACoEAAAFgAAACgAAAAgAAAAQAAAAAEAIAAAAAAAABAAABILAAASCwAAAAAAAAAAAAAAAAAA2dnYANDQzwXt7e1M9PT0t/v7+/H8/Pv8+/v7/fv7+/37+/v9+/v7/fv7+/37+/v9+/v7/fv7+/37+/v9+/v7/fv7+/37+/v9+/v7/fv7+/37+/v9+/v7/fv7+/37+/v9/Pz7/Pv7+/H09PS37e3tTNDQzwXZ2dgAAAAAAOrq6gDj4+IO9vb1fvz8/On////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8/Pzp9vb1fuPj4g7q6uoAvLy7BPX19X7+/v76///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+/v769fX1fry8uwTt7e1M/Pz86P/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8/Pzo7e3tTPT09Lf//////////////////////////////////v3///r5///7+f///v7////////////////////////////////////////////////////////+/v//+/n///r5///+/f/////////////////////////////////09PS3+/v78P//////////////////////+Pb//tTF//2tj//9k2z//ZRu//2wk//+2Mn///n3///////////////////////////////////59//+18n//bCT//2Ubf/9k2z//a2P//7Uxf//+Pb///////////////////////v7+/D7+/v8/////////////////uTa//2dd//8cz///Gsz//xrM//8azP//Gsz//x1Qf/9on7//ujf////////////////////////6eD//aF+//x1QP/8azP//Gsz//xrM//8azP//HM///2dd//+5Nr/////////////////+/v7/Pv7+/3///////////7k2v/9jF3//Gwy//xuNP/8bjT//Gwy//xsMv/8bjT//G40//xtM//8jmL//ePZ//////////////n3//2gef/8bDL//G40//xuNP/8bDL//Gwy//xuNP/8bjT//Gwy//2MXf/+5Nr////////////7+/v9+/v7/f//////+PX//aB4//xuMv/8cDX//HA1//yASv/9n3f//Z10//x9R//8cDT//HA1//xvM//7jmD//uXZ////////9PD//ZBh//xtMP/8bzP//H1H//2ddP/9n3f//IBK//xwNf/8cDX//G4y//2geP//+PX///////v7+/37+/v9//////7by//8eT7//HI0//xyNP/9n3b//uXa///7+f//+vj//uLV//iWbv/7cTT//HM1//xxM//9kWH//uXa///////+1sX//ZZo//2ngf/+4tX///r4///7+f/+5dr//Z92//xyNP/8cjT//Hk+//7by///////+/v7/fv8/P3//////sCj//xzM//8czP//IZP//7m2///////////////////////6dri/9B2af/8dDP//HQ0//xzMv/9kmD//uXZ////////+fb///v5///////////////////////+5tv//IZP//xzM//8czP//sCj///////7/Pz9+/z8/f/+/v/9sYv//HUy//x0Mf/9oXP///37///////////////////////z9f7/dXLJ/7pjZP/9dzP//HY0//x1Mv/9lGD//ubZ///////////////////////////////////9+//9oXP//HQx//x1Mv/9sYv///7+//v8/P37/Pz9//7+//2zjf/8dzL//HYx//2hcf//+/n///////////////////////P1/f9Yad3/QETA/75oY//8eTT//Hg0//x3Mv/9lV///ubZ//////////////////////////////v5//2hcf/8djH//Hcy//2zjf///v7/+/z8/fv8/P3//////sao//x6M//8ejL//IdH//7h0f//////////////////////xcry/ztN1f8pP9P/REbA/8hqWv/+ezL//Hoz//x5Mf/9ll7//uXX///////////////////////+4dH//IdH//x6Mv/8ejP//sao///////7/Pz9+/v7/f/////+4M///IQ///x8Mv/8ezL//Ztj//7gzv/++PT/8vP8/8TI8f9VYtf/Kj/S/ytA0/86QsX/vVtR//dzLf/8fDP//Hwz//x7Mf/8lFj//tnE///48///+PT//uDO//2bY//8ezL//Hwy//yEP//+4M////////v7+/37+/v9///////69//9rn///H0w//x+M//8fTL//IlD//ygaf/Tkob/VVTA/yk+0v8sQNL/Kz7R/31Tj//ld0z/7XxJ//Z6Nf/8fTH//H4z//x9Mf/8hkD//Z9n//2hav/8iEP//H0y//x+M//8fTD//a5////69///////+/v7/fv7+/3////////////t4v/9o2r//H8x//x/Mf/8gDL//H8w//5/L/+cYnv/Kj/U/ys/0v9sbMr/5MbH//3p3//76OD/+cy2//uXXP/8fzL//IAz//yAMv/8fzD//H8w//yAMv/8fzH//H8x//2jav//7eL////////////7+/v9+/v7/f/////////////////v5v/9s4P//I9H//yCMf/8gS//+YE0/5Jgg/9BQ77/gmip/+nf5////////////////////////eTX//eMTf/6fjD//IIy//yCMv/8gC///IIx//yPR//9s4P//+/m//////////////////v7+/37+/v9///////////////////////9+//+59j//sqn//y2iP/ge03/ql5n/8pjSf/xqor////+//////////////////////////7/9KqG/+5vLf/zdi//9YE9//y2iP/+yqf//ufY///9+///////////////////////+/v7/fv7+/3//////////////////////////////////////e7n/+6ASP/vbiv/73Ew//jFq//////////////////////////////////3w6n/7XAx/+1tLf/vgEj//e7m///////////////////////////////////////7+/v9+/v7/f/////////////////////////////////////98Or/8YZN/+9xLv/vci//97aT//////////////////////////////////e1kv/vcS//73Eu//GFTP/98On///////////////////////////////////////v7+/37+/v9//////////////////////////////////////749f/0lWD/8HMt//BzLv/0klv//vHp///////////////////////98Oj/9JFb//BzLv/wcy3/9JRf//749P//////////////////////////////////////+/v7/fv7+/3///////////////////////////////////////////m7mP/yeDH/8ngx//N5M//3o3P//eLT//728f/+9fD//OLS//ajcv/yeTL/8ngx//J4Mf/4upb////////////////////////////////////////////7+/v9+/v7/f///////////////////////////////////////////u7l//aSVv/0eS//9Hsy//R6Mf/1hUH/95lh//eZYP/1hUH/9Hox//R7Mv/0eS//9pFV//7u5f////////////////////////////////////////////v7+/37+/v9/////////////////////////////////////////////////NvH//ePTv/2fC//9n4y//Z9Mv/2fDD/9nww//Z9Mv/2fjL/9nwv//ePTv/82sb/////////////////////////////////////////////////+/v7/fv7+/z//////////////////////////////////////////////////////d/L//qlbv/4hTr/+IAx//h/MP/4fzD/+IAx//iFOf/6pW7//d7K///////////////////////////////////////////////////////7+/v8+/v78P////////////////////////////////////////////////////////////jz//3Zwf/8uY3/+6Vr//ula//8uY3//dnA///38v////////////////////////////////////////////////////////////v7+/D09PS3///////////////////////////////////////////////////////////////////////+/f//+/n///v5///+/f//////////////////////////////////////////////////////////////////////9PT0t+3t7Uz8/Pzo//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////z8/Ojt7e1MvLy7BPX19X7+/v76///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+/v769fX1fry8uwTq6uoA4+PiDvb29X78/Pzp/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////Pz86fb29X7j4+IO6urqAAAAAADZ2dgA0NDPBe3t7Uz09PS3+/v78fz8+/z7+/v9+/v7/fv7+/37+/v9+/v7/fv7+/37+/v9+/v7/fv7+/37+/v9+/v7/fv7+/37+/v9+/v7/fv7+/37+/v9+/v7/fv7+/38/Pv8+/v78fT09Lft7e1M0NDPBdnZ2AAAAAAAwAAAA4AAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAcAAAAM=" }, "/icons/translate.svg": { "t": "image/svg+xml; charset=utf-8", "e": '"daf88249532dcb0d"', "b": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n  <rect width="64" height="64" rx="14" fill="#4285f4"/>\n  <circle cx="32" cy="32" r="21" fill="none" stroke="#fff" stroke-width="3"/>\n  <path d="M11 32h42M32 11c6 6 6 36 0 42M32 11c-6 6-6 36 0 42" fill="none" stroke="#fff" stroke-width="2.5"/>\n  <text x="32" y="38" font-family="sans-serif" font-size="20" font-weight="bold" fill="#fff" text-anchor="middle">\u6587</text>\n</svg>\n' }, "/icons/weibo.png": { "t": "image/png", "e": '"b7609ea7f3e0c2c7"', "b64": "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" }, "/icons/zhihu.png": { "t": "image/png", "e": '"8bee212578c280c0"', "b64": "AAABAAEAICAAAAEAIACoEAAAFgAAACgAAAAgAAAAQAAAAAEAIAAAAAAAABAAABMLAAATCwAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/ZQBg/2cAv/9lAP7/ZgD//2YA//9mAf//ZgD//2YA//9mAP//ZgD//2YA//9mAP//ZgD//2YA//9mAf7/ZgH//2YB//9lAP//ZgD//2YB/v9nAP7/agH//2sA//9sAe7/bwC//3EAXwAAAAAAAAAAAAAAAAAAAAD/YAAQ/2YAz/9lAP7/ZgD//2YA//9lAP7/ZgD//2YA//9mAP//ZgD//2YB/v9lAf7/ZgH//2UA//9mAf7/ZgH//2YA//9mAP//ZgH//2YA//9nAf//aAD//2kA//9rAP//bAD//24A//9wAP//cQD+/3QAv/9wABAAAAAAAAAAAP9lAb//ZQH+/2YA//9mAP//ZgH//2YA//9mAP//ZgD//2YA//9mAP//ZgD//2YA//9mAP//ZwH//2YA//9mAf7/ZgD//2YA//9mAP//ZwD//2gA/v9qAP//bAD//2wB/v9uAP//cAD//3IA//9zAP//dQD//3cAzwAAAAD/ZgBf/2YA//9mAP//ZgH+/2YA//9mAP//ZgH//2YA//9lAP7/ZgH//2YB/v9lAP7/ZgD//2UB/v9lAP7/ZgH+/2UB/v9mAP//ZgH//2cA//9pAP//agD//2wA//9uAP//bwD//3AA//9xAf7/dAD//3UA//92AP//eAH//3kAX/9nAL//ZQD//2YB//9mAP//ZgD//2YA//9mAP//ZgD//2UA/v9lAP7/ZgD//2YA//9mAf//ZgD//2YA//9mAP//ZgH//2cB//9nAP//aQD//2sA//9sAP//bgH//28B/v9wAP7/cgH//3MA//91AP7/dgD//3gA//95AP7/ewC//2YB7v9mAf//ZgD//2UA/v9mAf//jUD//59g//+MQP//ZgD//2UA/v9lAf7/ZgH//2YA//9lAP7/ZgD//2UA/v9mAf7/aAD//2kA//9rAP//bAH+/20A/v9vAP//cQH+/3MA//9zAf7/dQD+/3YA//95AP//egD//3sB/v99Af//ZgD//2YB/v9lAP//ZgD//2UA/v+gYP//9e/////////Yv///eSD+/2YA//9mAP//ZgH//2UA/v9mAf//xaD//2gA//9qAf//awD//2wB/v/JoP//lED//3EA//9zAP//dAD//3YB//93AP//eAD+/3oA//97AP//fQH+/38A//9lAP7/ZgH//2YA//9mAP//ZgD//2YA//+CMP//9e/////////s3///ZgD//2YB/v9lAP7/ZgD//6lw////////cxD//2wA//9tAP//bgD///bv////////wpD//30R//91Af7/eAD//3kA//96AP7/fAH//30B/v+AAf//gAD//2YA//9mAP7/ZgD//2YA//9mAP//ZgD//2YA//+fYP////////////+zgP7/ZQH+/2YA//96If//9e////////9+IP//pGD//////////////////////////////////////////////////3wA/v9+Af//gAD//4AA/v+CAP7/ZQD+/2YA//9mAf//ZgH//2UA//9mAf//ZgH+/2YA///FoP///////+zf//95IP//ZwD//9m/////////2r///20B//+lYP//////////////////l0D//9Wv////////////////////////fgD//4AB//+AAf7/ggD+/4QB//9mAP//ZgD//2YA//9mAP//ZgD//2YA//9mAf//ZgH+/3gh/v///////////6Fg//+scP7///////bv//+AIP7/bwD+/6Zg////////3L///3UA//92Af7/eAD//3oA//+LIP////////////+AAP//gQH+/4IB/v+EAP//hQD//2YA//9mAP//ZQD+/2YB//9nAf//ZgD//2UB/v9mAP//ZgD//8ag////////2r///+zf////////rnD//3AA//9xAP//p2D////////dv///dwD+/3kA//95Af7/fAD//40h/v///////////4IA//+DAP//hQD//4YA//+IAP//ZgH+/2YA//9mAP//ZgD//2YA//9mAf//ZQD+/2YA//9nAP//jkD+///////27///fyD//8CQ//9wAP//cQH+/3MA//+oYP///////96///95AP//egD+/3wB//9+Af//jyD/////////////gwD//4UA//+HAf//iAH//4kA//9mAf7/ZgD//2YA//9mAP//ZgH//2YA//9mAP//ZgD+/2gB/v9qAP//9u////////+JMf7/cAH//3EA//9zAP//dAH+/6lg////////3r///3sB//99Af//fQD+/38A//+RIf7///////////+FAf//hwH//4gB/v+KAP//igH+/2YB//9mAf7/ZgH+/2YA//9mAf//cBD//3oh/v97IP7/fSD//34g///kz////////51Q//9xAf7/cwD//3UA//92AP//q2H+///////ev///fQD//34A//9/AP//gAH+/5Ig/////////////4cA//+JAf//iQD+/4sA/v+NAf7/ZgD//2YB//9mAf7/ZgD//2YB/v+9kP///////////////////////////////////////////////////////+7f//+tYP7//////9+///9+Af//gAH+/4EA//+DAP//lCD/////////////iQH//4oB//+MAf//jgH//48A//9mAP//ZgH//2YB/v9mAP//aAD//3wg///av///7N///+3f///t3///9u/////////37///7t///+7f///v3///zp///61g////////37///4AB//+BAP//gwD//4QA/v+VIP////////////+LAf//jAD//44B//+PAP//kQD+/2YB//9mAP//ZwD//2kA//9pAP//awD//20B//9uAP7/cAD//3EA//+5gP///////8uf//93AP//eQH//3oA/v97AP//rmD////////gv///ggD//4MB/v+FAP//hgH+/5ch/v///////////4wA/v+OAP//jwD//5EA//+TAf7/ZgD//2cA//9pAf//agD//2wA//9tAP//bwD//3AA//9yAP//cwD//7mA////////zJ///3kA//97Af//fAD//34A//+vYP///////+C///+EAP//hQD//4cA//+HAf7/mCD/////////////jwD//5AA/v+RAf//kwH+/5QA//9nAP//aQH//2oB/v9sAf7/bQD//5tQ//+vcP7/ehH+/3QB//91AP//uoD////////Nn///ewD//3wB/v9+AP//gAD//7Bh////////4L///4UA//+HAP7/iAD//4oB/v+aIP////////////+QAP//kgD//5MA//+UAP//lwD+/2kA//9qAP//bAD//20A//9vAP//lED////////u3///hyD//3cB//+8gP///////86f//98AP//fgD//4AA//+BAP//sWD////////gv///iAH//4kA//+KAP//jAH//5sg/////////////5IB//+TAf//lQD//5cB/v+YAP//agD+/20B//9uAf//cAH//3EA//9yAP//3L/////////DkP//eAH+/7yA////////z5///34A//+AAf//gQD//4MB/v+yYP///////+G///+JAf//igD//4wA//+OAP//nSD/////////////lAH//5UA//+XAf7/mAD//5oA//9sAf7/bgH+/3AA//9xAP//cwD//3QA/v+pYP////////fv///ev///79/////////37///37///9+////fv///s2D//7Nh////////9+///+G////jv///47///+O////jv/////////////+VAP//lwD+/5gA//+aAP//mwD//24A//9wAP//cQD//3MA/v91AP//dgD//4gg//////////////////////////////////////////////////+0YP//tGD//////////////////////////////////////////////////5gA/v+ZAf//mgD//5wA//+eAf//cQD//3EB/v9zAP//dQD//3YA//94AP//eQH+/9av////////x5D//6BA/v+hQP//oUD//6NA/v+kQP//pUD//4kB//+REf//qUD//6pA//+rQP//rED//61A//+uQP//r0D//7BA//+yQP//mQD//5sA/v+cAf//ngD+/58A//9yAP//dAH//3UA//92AP//eAH+/3kA/v97Af//rWD////////nz///gQD//4IA//+FAf//hgH//4cA/v+JAP//igD+/4wA//+NAP//jwD//5AA//+SAf7/kwD//5YB/v+WAP//mAD//5oA/v+bAP//nQH//54A/v+fAP//oQD//3QA//91Af//dwD//3gA//96Af//ewD//30A//9/AP//t3D///fv//+TIP7/hAD//4UA//+HAP//iAD+/4sA//+MAf//jQD//48A//+RAf//kgH//5QA//+VAP//lwH+/5gB/v+aAP//mwH//50B//+eAP//oAD+/6EA//+jAO//dwG//3cA//95AP//egH+/3sA//99AP//fwD//4AA//+CAf//hAD//4UA//+GAP7/hwH+/4kA//+LAf7/jAD//44B/v+PAP//kQH+/5MA//+VAf7/lQD//5cA//+YAP//mgD//5wB//+dAP//nwH//6AA//+iAf//owH//6QAv/94AGD/eQH//3oA//98Af//fgH//4AA//+AAP//ggH//4MA//+FAP7/hgH//4gA//+KAP//iwH//40A//+OAP//kAD//5EA//+TAP//lQD//5YB/v+XAP//mQD//5sA/v+cAf7/nQH//58A//+gAP//ogH//6MA//+lAP//pgBfAAAAAP96Ac//fAD//34B/v+AAf//gQD//4IB//+DAf7/hgH//4YA/v+IAf7/igH+/4sB/v+NAP//jgD+/5AA/v+RAP//kwD+/5UA//+XAP7/lwD//5kA//+aAP//nAD//54B/v+fAP//oQD//6IB//+kAf7/pQD//6cAvwAAAAAAAAAA/4AAEP99AL//gAH+/4EA//+DAP//hAH+/4UA//+HAf//iQH//4oA//+LAP//jQH+/44A//+QAP//kgH+/5QA/v+UAP//lgD//5gA//+ZAP//mwD//5wA//+dAP//nwH//6EB//+iAf//owD//6UA//+nAM//nwAQAAAAAAAAAAAAAAAAAAAAAP+BAF//gwC//4QA7/+FAP7/hwD//4kB/v+KAP//jAD//40A//+QAf7/kAD//5IB//+UAf//lQD//5cA//+YAP//mgH+/5sA//+dAf7/ngD//58A//+hAP//owH//6QA//+lAL//pgBfAAAAAAAAAAAAAAAA4AAAB4AAAAGAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAABgAAAAeAAAAc=" }, "/nav.css": { "t": "text/css; charset=utf-8", "e": '"bbb8916756ba3e71"', "b": `/* ==========================================================================
   my-nav \xB7 \u9875\u9762\u6837\u5F0F
   --------------------------------------------------------------------------
   \u8BBE\u8BA1\u76EE\u6807\uFF1A\u58C1\u7EB8\u4FDD\u6301\u4E3B\u89D2\uFF0C\u5185\u5BB9\u4EE5\u8F7B\u91CF\u6BDB\u73BB\u7483\u5361\u7247\u6D6E\u5728\u5176\u4E0A\uFF1B\u51B7\u7070\u84DD\u4E3A\u9ED8\u8BA4
   \u5F3A\u8C03\u8272\uFF0C\u53EF\u7531\u811A\u672C\u4ECE\u80CC\u666F\u56FE\u53D6\u8272\u8986\u76D6 --nav-accent-* \u53D8\u91CF\u3002
   ========================================================================== */

:root {
  --nav-accent: linear-gradient(135deg, #8ea0b5, #4c5f78);
  --nav-accent-solid: #64748b;
  --nav-accent-soft: rgba(100, 116, 139, .12);
  --nav-accent-ring: rgba(100, 116, 139, .18);
  --nav-accent-text: #fff;

  --nav-surface: rgba(255, 255, 255, .74);
  --nav-surface-solid: rgba(255, 255, 255, .94);
  --nav-surface-sunken: rgba(241, 245, 249, .78);
  --nav-border: rgba(255, 255, 255, .85);
  --nav-border-strong: rgba(148, 163, 184, .38);
  --nav-text: #1e293b;
  --nav-text-2: #526077;
  --nav-text-3: #6f7d90;
  --nav-shadow: 0 8px 28px -12px rgba(30, 41, 59, .28);
  --nav-shadow-hover: 0 18px 40px -16px rgba(30, 41, 59, .38);
  --nav-veil: rgba(248, 250, 252, .56);
}

[data-folio-theme="dark"] {
  --nav-accent: linear-gradient(135deg, #a8b6c8, #5b6d85);
  --nav-accent-solid: #94a3b8;
  --nav-accent-soft: rgba(148, 163, 184, .14);
  --nav-accent-ring: rgba(148, 163, 184, .22);

  --nav-surface: rgba(18, 26, 39, .72);
  --nav-surface-solid: rgba(19, 27, 41, .96);
  --nav-surface-sunken: rgba(30, 41, 59, .7);
  --nav-border: rgba(148, 163, 184, .16);
  --nav-border-strong: rgba(148, 163, 184, .34);
  --nav-text: #e8edf6;
  --nav-text-2: #a9b5c8;
  --nav-text-3: #7d8ba1;
  --nav-shadow: 0 10px 32px -14px rgba(0, 0, 0, .65);
  --nav-shadow-hover: 0 20px 46px -18px rgba(0, 0, 0, .78);
  --nav-veil: rgba(9, 14, 24, .64);
}

* { box-sizing: border-box; }
html, body { height: 100%; margin: 0; }

body.f-body.nav-page {
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  color: var(--nav-text);
  background: url('/bg.webp') center center / cover no-repeat fixed;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

/* \u80CC\u666F\uFF1A\u9ED8\u8BA4\u58C1\u7EB8 + \u4E00\u5C42\u67D4\u5316veil\uFF1B\u7528\u6237\u81EA\u5B9A\u4E49\u56FE\u8D70 #customBg */
#customBg {
  position: fixed; inset: 0; z-index: -2; display: none;
  background-size: cover; background-position: center; background-repeat: no-repeat;
}
.nav-page::before {
  content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none;
  background: var(--nav-veil);
  transition: background .35s ease;
}
.nav-page::after {
  content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none;
  background:
    radial-gradient(900px 460px at 14% -8%, rgba(148, 163, 184, .16), transparent 70%),
    radial-gradient(760px 420px at 92% 108%, rgba(100, 116, 139, .14), transparent 70%);
}

.f-app { height: 100%; background: transparent; }
.f-main {
  height: 100%; overflow-y: auto; overscroll-behavior: contain;
  padding: 44px 0 84px;
  scrollbar-width: thin;
  scrollbar-color: var(--nav-border-strong) transparent;
}
.f-main::-webkit-scrollbar { width: 8px; }
.f-main::-webkit-scrollbar-thumb { background: var(--nav-border-strong); border-radius: 8px; }

.nav-shell { width: min(1180px, calc(100% - 56px)); margin: 0 auto; }

/* ---------------- \u9876\u90E8 Hero ---------------- */
.hero {
  display: grid; grid-template-columns: minmax(0, 1fr) auto;
  align-items: end; gap: 32px;
  padding: 18px 6px 26px;
}
.eyebrow {
  display: inline-flex; align-items: center; gap: 9px;
  margin-bottom: 14px; padding: 6px 12px;
  border: 1px solid var(--nav-border); border-radius: 999px;
  background: var(--nav-surface); box-shadow: var(--nav-shadow);
  -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
  font-size: 11px; font-weight: 700; letter-spacing: 2.2px;
  color: var(--nav-text-2); text-transform: uppercase;
}
.eyebrow::before {
  content: ""; width: 6px; height: 6px; border-radius: 50%;
  background: var(--nav-accent-solid); box-shadow: 0 0 0 4px var(--nav-accent-soft);
}
.greeting {
  margin: 0;
  font-size: clamp(30px, 4.6vw, 50px); font-weight: 750;
  letter-spacing: -.8px; line-height: 1.12;
  color: var(--nav-text);
}
.greeting .accent {
  background: var(--nav-accent); -webkit-background-clip: text; background-clip: text;
  -webkit-text-fill-color: transparent; color: var(--nav-accent-solid);
}
.tagline { margin: 12px 0 0; font-size: 15px; line-height: 1.6; color: var(--nav-text-2); }
.hero-meta {
  display: flex; align-items: center; flex-wrap: wrap; gap: 8px 16px;
  margin-top: 18px; font-size: 12.5px; color: var(--nav-text-3);
}
.hero-meta .dot { width: 3px; height: 3px; border-radius: 50%; background: var(--nav-text-3); opacity: .7; }
#clock { font-variant-numeric: tabular-nums; font-weight: 650; color: var(--nav-text-2); letter-spacing: .4px; }

.glance {
  display: grid; grid-template-columns: repeat(2, minmax(96px, 1fr)); gap: 1px;
  overflow: hidden;
  border: 1px solid var(--nav-border); border-radius: 18px;
  background: var(--nav-surface); box-shadow: var(--nav-shadow);
  -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px);
}
.glance-item { padding: 16px 20px; min-width: 116px; }
.glance-item + .glance-item { border-left: 1px solid var(--nav-border-strong); }
.glance-num {
  font-size: 24px; font-weight: 780; line-height: 1;
  font-variant-numeric: tabular-nums; color: var(--nav-text);
}
.glance-label { margin-top: 7px; font-size: 11px; letter-spacing: 1.2px; color: var(--nav-text-3); }

/* ---------------- \u6A21\u5F0F\u5207\u6362\uFF08\u5206\u6BB5\u63A7\u4EF6\uFF09 ---------------- */
.modebar { display: flex; justify-content: center; margin: 2px 0 34px; }
.segmented {
  position: relative; display: inline-flex; gap: 2px; padding: 4px;
  border: 1px solid var(--nav-border); border-radius: 14px;
  background: var(--nav-surface); box-shadow: var(--nav-shadow);
  -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px);
}
.segmented::before {
  content: ""; position: absolute; z-index: 0;
  top: 4px; bottom: 4px; left: 4px; width: calc(50% - 4px);
  border-radius: 10px; background: var(--nav-accent);
  box-shadow: 0 4px 14px -6px var(--nav-accent-solid);
  transition: transform .38s cubic-bezier(.22, 1, .36, 1);
}
body.mode-search .segmented::before { transform: translateX(100%); }
.segmented button {
  position: relative; z-index: 1;
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-width: 132px; padding: 9px 16px; border: 0; border-radius: 10px;
  background: transparent; color: var(--nav-text-2);
  font-family: inherit; font-size: 13px; font-weight: 600; letter-spacing: .3px;
  cursor: pointer; transition: color .3s ease;
}
.segmented button svg { width: 15px; height: 15px; flex: 0 0 auto; }
.segmented button[aria-selected="true"] { color: var(--nav-accent-text); }
.segmented button:not([aria-selected="true"]):hover { color: var(--nav-text); }

/* ---------------- \u641C\u7D22\u6A21\u5F0F ---------------- */
body.mode-home .searchbar { display: none; }
body.mode-search .hero,
body.mode-search .profile-zone { display: none; }
/* \u641C\u7D22\u9875\u4E0D\u518D\u663E\u793A\u9192\u76EE\u7684\u6A21\u5F0F\u5207\u6362\u6761\uFF0C\u8FD4\u56DE\u4E3B\u9875\u6536\u8FDB\u53F3\u4E0B\u89D2\u5C0F\u6309\u94AE */
body.mode-search .modebar { display: none; }
body.mode-search .searchbar { margin-top: 8px; }

.searchbar { position: relative; z-index: 10; max-width: 720px; margin: 0 auto 34px; }
.search-row {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 9px 9px 18px;
  border: 1px solid var(--nav-border-strong); border-radius: 17px;
  background: var(--nav-surface-solid); box-shadow: var(--nav-shadow);
  -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px);
  transition: border-color .25s, box-shadow .25s, transform .25s cubic-bezier(.22, 1, .36, 1);
}
.search-row:hover { transform: translateY(-2px); box-shadow: var(--nav-shadow-hover); }
.search-row:focus-within {
  border-color: var(--nav-accent-solid);
  box-shadow: 0 0 0 4px var(--nav-accent-ring), var(--nav-shadow-hover);
}
.search-icon { width: 20px; height: 20px; flex: 0 0 auto; color: var(--nav-text-3); transition: color .25s, transform .25s; }
.search-row:focus-within .search-icon { color: var(--nav-accent-solid); transform: scale(1.1); }
.search-input {
  flex: 1 1 auto; min-width: 0; border: 0; outline: 0; background: transparent;
  color: var(--nav-text); font-family: inherit; font-size: 15px;
}
.search-input::placeholder { color: var(--nav-text-3); }
.search-hint {
  flex: 0 0 auto; font-size: 11px; color: var(--nav-text-3);
  border: 1px solid var(--nav-border-strong); border-radius: 6px; padding: 2px 6px;
}
.engine-picker { position: relative; flex: 0 0 auto; }
.engine-trigger {
  display: flex; align-items: center; gap: 7px; justify-content: space-between;
  min-width: 82px; padding: 8px 10px;
  border: 1px solid var(--nav-border-strong); border-radius: 10px;
  background: var(--nav-surface-sunken); color: var(--nav-text-2);
  font-family: inherit; font-size: 13px; cursor: pointer;
  transition: border-color .25s, color .25s, transform .25s cubic-bezier(.22, 1, .36, 1);
}
.engine-trigger:hover { transform: translateY(-1px); border-color: var(--nav-accent-solid); color: var(--nav-text); }
.engine-arrow { width: 12px; height: 12px; transition: transform .28s cubic-bezier(.22, 1, .36, 1); }
.engine-picker.open .engine-arrow { transform: rotate(180deg); }
.engine-menu {
  position: absolute; right: 0; top: calc(100% + 10px); z-index: 25;
  min-width: 126px; padding: 6px;
  border: 1px solid var(--nav-border-strong); border-radius: 13px;
  background: var(--nav-surface-solid); box-shadow: var(--nav-shadow-hover);
  -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px);
  opacity: 0; transform: translateY(-8px) scale(.96); transform-origin: top right; pointer-events: none;
  transition: opacity .2s ease, transform .26s cubic-bezier(.16, 1, .3, 1);
}
.engine-picker.open .engine-menu { opacity: 1; transform: none; pointer-events: auto; }
.engine-option {
  display: flex; align-items: center; gap: 9px; padding: 9px 10px;
  border-radius: 9px; font-size: 13px; color: var(--nav-text); cursor: pointer;
  transition: background .2s, transform .2s;
}
.engine-option::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--nav-text-3); transition: background .2s, box-shadow .2s; }
.engine-option:hover { background: var(--nav-accent-soft); transform: translateX(3px); }
.engine-option.selected { color: var(--nav-accent-solid); font-weight: 650; }
.engine-option.selected::before { background: var(--nav-accent-solid); box-shadow: 0 0 0 3px var(--nav-accent-ring); }
.search-btn {
  flex: 0 0 auto; padding: 9px 18px; border: 0; border-radius: 11px;
  background: var(--nav-accent); color: var(--nav-accent-text);
  font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
  transition: transform .2s, filter .25s, box-shadow .25s;
}
.search-btn:hover { transform: translateY(-1px); filter: brightness(1.07); box-shadow: 0 6px 16px -6px var(--nav-accent-solid); }
.search-btn:active { transform: scale(.96); }

.suggest {
  display: none; position: absolute; left: 12px; right: 12px; top: calc(100% + 8px); z-index: 20;
  overflow: hidden; padding: 6px;
  border: 1px solid var(--nav-border-strong); border-radius: 15px;
  background: var(--nav-surface-solid); box-shadow: var(--nav-shadow-hover);
  -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px);
  opacity: 0; transform: translateY(-8px); transition: opacity .2s, transform .2s;
}
.suggest.show { opacity: 1; transform: none; }
.sug-item {
  display: flex; align-items: center; gap: 11px; padding: 8px 10px;
  border-radius: 9px; color: var(--nav-text); cursor: pointer;
  transition: background .18s; animation: sugIn .26s ease backwards;
}
@keyframes sugIn { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: none; } }
.sug-item:hover, .sug-item.active { background: var(--nav-accent-soft); }
.sug-icon { width: 22px; height: 22px; object-fit: contain; flex: 0 0 auto; border-radius: 6px; }
.sug-name { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sug-desc { margin-left: auto; font-size: 11.5px; color: var(--nav-text-3); flex: 0 0 auto; }
.sug-badge { margin-left: auto; font-size: 10.5px; padding: 2px 7px; border-radius: 6px; background: var(--nav-accent-soft); color: var(--nav-accent-solid); flex: 0 0 auto; }

/* ---------------- \u533A\u5757\u901A\u7528 ---------------- */
.section { margin-top: 30px; }
.section:first-child { margin-top: 0; }
.section-head {
  display: flex; align-items: end; gap: 14px;
  margin: 0 6px 14px; padding-bottom: 10px;
  border-bottom: 1px solid var(--nav-border-strong);
}
.section-kicker { font-size: 10px; font-weight: 700; letter-spacing: 2.4px; color: var(--nav-accent-solid); text-transform: uppercase; }
.section-title { margin: 3px 0 0; font-size: 19px; font-weight: 700; letter-spacing: -.2px; color: var(--nav-text); }
.section-count { margin-left: auto; font-size: 11.5px; color: var(--nav-text-3); font-variant-numeric: tabular-nums; }
.strip-actions { display: flex; gap: 6px; margin-left: 8px; }
.strip-btn {
  display: grid; place-items: center; width: 30px; height: 30px;
  border: 1px solid var(--nav-border-strong); border-radius: 9px;
  background: var(--nav-surface); color: var(--nav-text-2);
  box-shadow: var(--nav-shadow); cursor: pointer;
  -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
  transition: transform .2s, color .2s, border-color .2s;
}
.strip-btn:hover { transform: translateY(-2px); color: var(--nav-accent-solid); border-color: var(--nav-accent-solid); }
.strip-btn:active { transform: scale(.94); }
.strip-btn svg { width: 15px; height: 15px; }

/* ---------------- \u6211\u7684\u7F51\u7AD9 ---------------- */
.sites-grid {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px;
  padding: 0 4px;
}
.nav-card {
  --mark-url: none; position: relative; overflow: hidden;
  display: flex; flex-direction: column; justify-content: space-between; gap: 18px;
  min-height: 138px; padding: 18px;
  border: 1px solid var(--nav-border); border-radius: 18px;
  background: var(--nav-surface); box-shadow: var(--nav-shadow);
  -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px);
  text-decoration: none; color: inherit;
  transition: transform .32s cubic-bezier(.22, 1, .36, 1), box-shadow .32s, border-color .32s;
}
.nav-card::before {
  content: ""; position: absolute; inset: 0 auto 0 0; width: 3px;
  background: var(--nav-accent); opacity: 0; transition: opacity .3s;
}
.nav-card::after {
  content: ""; position: absolute; right: -16px; bottom: -22px; width: 108px; height: 88px;
  background-image: var(--mark-url); background-repeat: no-repeat; background-position: center; background-size: contain;
  filter: blur(5px) saturate(1.15); opacity: .18; transform: rotate(12deg); pointer-events: none;
}
.nav-card:hover {
  transform: translateY(-5px); border-color: var(--nav-border-strong);
  box-shadow: var(--nav-shadow-hover);
}
.nav-card:hover::before { opacity: 1; }
.nav-card-head { position: relative; z-index: 1; display: flex; align-items: center; gap: 12px; }
.nav-card-icon {
  width: 46px; height: 46px; flex: 0 0 auto; object-fit: contain;
  padding: 6px; border-radius: 13px;
  background: var(--nav-surface-solid); box-shadow: var(--nav-shadow);
}
.nav-card-title { font-size: 16px; font-weight: 700; color: var(--nav-text); letter-spacing: -.1px; }
.nav-card-desc { margin-top: 3px; font-size: 12px; color: var(--nav-text-3); }
.nav-card-foot { position: relative; z-index: 1; display: flex; align-items: center; gap: 8px; }
.nav-card-url {
  flex: 1 1 auto; min-width: 0; font-size: 12px; color: var(--nav-text-2);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.nav-card-arrow { width: 16px; height: 16px; flex: 0 0 auto; color: var(--nav-text-3); transition: transform .3s, color .3s; }
.nav-card:hover .nav-card-arrow { transform: translate(3px, -3px); color: var(--nav-accent-solid); }

/* ---------------- \u5173\u4E8E\u6211 ---------------- */
.profile-zone { margin-top: 30px; }
.profile-card {
  display: flex; align-items: flex-start; gap: 18px;
  padding: 22px 24px;
  border: 1px solid var(--nav-border); border-radius: 18px;
  background: var(--nav-surface); box-shadow: var(--nav-shadow);
  -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px);
}
.profile-avatar {
  display: grid; place-items: center; width: 54px; height: 54px; flex: 0 0 auto;
  border-radius: 16px; background: var(--nav-accent); color: var(--nav-accent-text);
  font-size: 24px; font-weight: 750; box-shadow: 0 8px 18px -8px var(--nav-accent-solid);
}
.profile-body { min-width: 0; }
.profile-title { margin: 1px 0 8px; font-size: 16px; font-weight: 700; color: var(--nav-text); }
.profile-line { margin: 0 0 5px; font-size: 13.5px; line-height: 1.75; color: var(--nav-text-2); }
.profile-line:last-child { margin-bottom: 0; }
.profile-tag {
  display: inline-flex; align-items: center; gap: 6px; margin-top: 12px;
  padding: 4px 10px; border-radius: 999px;
  background: var(--nav-accent-soft); color: var(--nav-accent-solid);
  font-size: 11px; font-weight: 600;
}
.profile-tag::before { content: ""; width: 5px; height: 5px; border-radius: 50%; background: currentColor; }

/* ---------------- \u6211\u7684\u4E66\u7B7E ---------------- */
.bookmark-strip {
  display: grid; grid-auto-flow: column; grid-template-rows: repeat(2, auto);
  grid-auto-columns: clamp(184px, calc((100% - 64px) / 4.6), 244px);
  gap: 12px; overflow-x: auto; overscroll-behavior-x: contain;
  padding: 10px 40px 16px; scrollbar-width: none; cursor: grab; user-select: none;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 28px, #000 calc(100% - 28px), transparent);
  mask-image: linear-gradient(90deg, transparent, #000 28px, #000 calc(100% - 28px), transparent);
}
.bookmark-strip:active { cursor: grabbing; }
.bookmark-strip::-webkit-scrollbar { display: none; }
.bookmark-strip .nav-card {
  min-height: 96px; gap: 0; padding: 14px;
  border-radius: 15px;
}
.bookmark-strip .nav-card::after { width: 74px; height: 62px; right: -12px; bottom: -18px; }
.bookmark-strip .nav-card-head { gap: 10px; }
.bookmark-strip .nav-card-icon { width: 34px; height: 34px; padding: 4px; border-radius: 10px; }
.bookmark-strip .nav-card-title { font-size: 13.5px; }
.bookmark-strip .nav-card-desc { font-size: 11px; }
.bookmark-strip .nav-card-foot { margin-top: 10px; }
.bookmark-strip .nav-card-url { font-size: 11px; }

/* ---------------- \u53F3\u4E0B\u89D2\u60AC\u6D6E\u6309\u94AE ---------------- */
.fab-group { position: fixed; right: 24px; bottom: 24px; z-index: 30; display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
.fab {
  display: grid; place-items: center; width: 44px; height: 44px;
  border: 1px solid var(--nav-border); border-radius: 13px;
  background: var(--nav-surface); color: var(--nav-text-2);
  box-shadow: var(--nav-shadow); cursor: pointer;
  -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px);
  transition: transform .28s cubic-bezier(.22, 1, .36, 1), color .25s, border-color .25s, box-shadow .25s, opacity .25s;
}
.fab svg { width: 19px; height: 19px; }
.fab:hover { transform: translateY(-3px) scale(1.06) rotate(-5deg); color: var(--nav-accent-solid); border-color: var(--nav-accent-solid); box-shadow: var(--nav-shadow-hover); }
.fab:active { transform: scale(.94); }
.fab[data-state="hidden"] { opacity: 0; transform: translateY(8px) scale(.9); pointer-events: none; }
/* \u8FD4\u56DE\u4E2A\u4EBA\u4E3B\u9875\uFF1A\u684C\u9762\u7AEF\u60AC\u505C\u53F3\u4E0B\u89D2\u6309\u94AE\u7EC4\u624D\u6D6E\u51FA\uFF0C\u89E6\u5C4F\u8BBE\u5907\u5E38\u9A7B */
.fab-home {
  display: grid; position: absolute; right: 0; bottom: 108px;
  opacity: 0; visibility: hidden; transform: translateY(8px) scale(.9); pointer-events: none;
}
body.mode-home .fab-home { display: none; }
body.mode-search .fab-group:hover .fab-home,
body.mode-search .fab-group:focus-within .fab-home {
  opacity: 1; visibility: visible; transform: none; pointer-events: auto;
}
@media (hover: none) {
  body.mode-search .fab-home { opacity: 1; visibility: visible; transform: none; pointer-events: auto; }
}

/* ---------------- \u80CC\u666F\u8BBE\u7F6E\u5F39\u7A97 ---------------- */
.bg-modal {
  display: none; position: fixed; inset: 0; z-index: 50;
  align-items: center; justify-content: center; padding: 20px;
  background: rgba(8, 13, 22, .42);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
}
.bg-modal.show { display: flex; animation: fadeIn .2s ease; }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.bg-panel {
  position: relative; width: min(420px, 100%); padding: 26px;
  border: 1px solid var(--nav-border-strong); border-radius: 20px;
  background: var(--nav-surface-solid); box-shadow: var(--nav-shadow-hover);
  animation: panelIn .3s cubic-bezier(.16, 1, .3, 1);
}
@keyframes panelIn { from { opacity: 0; transform: translateY(14px) scale(.97); } to { opacity: 1; transform: none; } }
.bg-panel h3 { margin: 0 0 8px; font-size: 17px; color: var(--nav-text); }
.bg-panel p { margin: 0 0 20px; font-size: 12.5px; line-height: 1.7; color: var(--nav-text-3); }
.bg-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.bg-btn {
  border: 0; border-radius: 10px; padding: 10px 17px;
  font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer;
  transition: transform .2s, filter .2s;
}
.bg-btn:hover { transform: translateY(-1px); filter: brightness(1.05); }
.bg-btn.primary { background: var(--nav-accent); color: var(--nav-accent-text); }
.bg-btn.ghost { background: var(--nav-surface-sunken); color: var(--nav-text-2); border: 1px solid var(--nav-border-strong); }
.bg-close {
  position: absolute; right: 16px; top: 14px;
  border: 0; background: none; color: var(--nav-text-3); font-size: 22px; line-height: 1; cursor: pointer;
}
.bg-close:hover { color: var(--nav-text); }

/* ---------------- \u9875\u811A ---------------- */
.nav-footer {
  margin: 34px 6px 0; padding-top: 16px;
  border-top: 1px solid var(--nav-border-strong);
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  font-size: 11.5px; color: var(--nav-text-3);
}
.nav-footer kbd {
  font-family: inherit; font-size: 10.5px; padding: 2px 6px;
  border: 1px solid var(--nav-border-strong); border-radius: 5px; background: var(--nav-surface);
}

/* ---------------- \u7126\u70B9\u4E0E\u52A8\u6548\u504F\u597D ---------------- */
a:focus-visible, button:focus-visible, input:focus-visible {
  outline: 2px solid var(--nav-accent-solid); outline-offset: 3px;
}
/* \u641C\u7D22\u6846\u81EA\u8EAB\u5DF2\u6709 focus-within \u5149\u73AF\uFF0C\u4E0D\u518D\u53E0\u4E00\u5C42\u63CF\u8FB9 */
.search-input:focus-visible { outline: none; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
  .f-main { scroll-behavior: auto; }
}

/* ---------------- \u54CD\u5E94\u5F0F ---------------- */
@media (max-width: 1080px) {
  .sites-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 820px) {
  .nav-shell { width: min(100% - 36px, 720px); }
  .hero { grid-template-columns: 1fr; gap: 20px; padding-top: 8px; }
  .glance { width: 100%; grid-template-columns: repeat(3, 1fr); }
  .glance-item + .glance-item { border-left: 1px solid var(--nav-border-strong); }
  .bookmark-strip { grid-auto-columns: clamp(170px, 44vw, 230px); }
}
@media (max-width: 560px) {
  .f-main { padding: 26px 0 92px; }
  .nav-shell { width: calc(100% - 28px); }
  .hero { padding: 4px 2px 18px; }
  .greeting { font-size: 30px; }
  .tagline { font-size: 13.5px; }
  .glance { grid-template-columns: repeat(2, 1fr); }
  .glance-item { padding: 13px 14px; }
  .glance-num { font-size: 21px; }
  .segmented button { min-width: 112px; padding: 9px 12px; font-size: 12.5px; }
  .sites-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .nav-card { min-height: 118px; padding: 14px; border-radius: 15px; }
  .nav-card-icon { width: 38px; height: 38px; }
  .nav-card-title { font-size: 14px; }
  .nav-card-foot { margin-top: 0; }
  .profile-card { padding: 18px; gap: 14px; }
  .profile-avatar { width: 44px; height: 44px; border-radius: 13px; font-size: 20px; }
  .bookmark-strip { grid-auto-columns: 68vw; padding-left: 22px; padding-right: 22px; }
  .search-hint { display: none; }
  .search-row { padding-left: 14px; }
  .fab-group { right: 14px; bottom: 14px; }
  .nav-footer { flex-direction: column; align-items: flex-start; }
}
` }, "/nav.js": { "t": "text/javascript; charset=utf-8", "e": '"c530958d7c9fd7fc"', "b": `/* ==========================================================================
   my-nav \xB7 \u9875\u9762\u4EA4\u4E92
   --------------------------------------------------------------------------
   \u6570\u636E\u7531 Worker \u6CE8\u5165\u5230 #nav-data\uFF0C\u9759\u6001\u8D44\u6E90\u5168\u90E8\u8D70 /public\uFF0C\u4FBF\u4E8E\u7F13\u5B58\u548C
   \u5355\u6587\u4EF6\u6253\u5305\u3002\u65E0\u6846\u67B6\u3001\u65E0\u5916\u90E8\u4F9D\u8D56\u3002
   ========================================================================== */
(() => {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var DATA_NODE = $('nav-data');
  var D = {};
  try { D = JSON.parse(DATA_NODE ? DATA_NODE.textContent : '{}'); } catch (e) { D = {}; }

  var UI = D.ui || {};
  var SITES = D.sites || [];
  var BOOKMARKS = D.bookmarks || [];
  var ALL = SITES.concat(BOOKMARKS);
  var PERSONAL = D.personal || { title: '\u5173\u4E8E\u6211', lines: [] };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function host(url) {
    return String(url || '').replace(/^https?:\\/\\//, '').replace(/\\/$/, '');
  }
  function toast(msg, kind) {
    if (window.Folio && typeof Folio.toast === 'function') Folio.toast(msg, kind);
  }

  /* ---------------- \u4E3B\u9898 ---------------- */
  if (window.Folio && Folio.theme) Folio.theme.init(true);
  var themeBtn = $('themeBtn');
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.4A8.6 8.6 0 0 1 9.6 3.5 8.6 8.6 0 1 0 20.5 14.4z"/></svg>';
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.5 1.5M17.3 17.3l1.5 1.5M18.8 5.2l-1.5 1.5M6.7 17.3l-1.5 1.5"/></svg>';

  function syncThemeIcon() {
    var dark = Folio && Folio.theme.get() === 'dark';
    themeBtn.innerHTML = dark ? ICON_SUN : ICON_MOON;
    themeBtn.title = dark ? '\u5207\u6362\u5230\u6D45\u8272' : '\u5207\u6362\u5230\u6DF1\u8272';
    themeBtn.setAttribute('aria-label', themeBtn.title);
  }
  themeBtn.addEventListener('click', function () {
    Folio.theme.toggle();
    syncThemeIcon();
  });
  syncThemeIcon();

  /* ---------------- \u65F6\u949F\u4E0E\u95EE\u5019 ---------------- */
  var WEEK = ['\u661F\u671F\u65E5', '\u661F\u671F\u4E00', '\u661F\u671F\u4E8C', '\u661F\u671F\u4E09', '\u661F\u671F\u56DB', '\u661F\u671F\u4E94', '\u661F\u671F\u516D'];
  function greetingOf(hour) {
    if (hour < 5) return '\u591C\u6DF1\u4E86';
    if (hour < 11) return '\u65E9\u4E0A\u597D';
    if (hour < 14) return '\u4E2D\u5348\u597D';
    if (hour < 18) return '\u4E0B\u5348\u597D';
    return '\u665A\u4E0A\u597D';
  }
  function tick() {
    var now = new Date();
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    var clock = $('clock');
    var date = $('today');
    var prefix = $('greetingPrefix');
    if (clock) clock.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    if (date) date.textContent = now.getFullYear() + '\u5E74' + (now.getMonth() + 1) + '\u6708' + now.getDate() + '\u65E5 \xB7 ' + WEEK[now.getDay()];
    if (prefix) prefix.textContent = greetingOf(now.getHours());
  }
  tick();
  setInterval(tick, 1000);
  var yearNode = $('year');
  if (yearNode) yearNode.textContent = String(new Date().getFullYear());

  /* ---------------- \u80CC\u666F\uFF1A\u672C\u5730\u7F13\u5B58 + \u4ECE\u56FE\u7247\u53D6\u8272 ---------------- */
  var BG_KEY = 'mhzun_nav_bg';
  var customBg = $('customBg');
  var rootStyle = document.documentElement.style;
  var DEFAULT_BG = '/bg.webp';

  function setAccent(r, g, b) {
    function clamp(v) { return Math.max(0, Math.min(255, Math.round(v))); }
    var lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 128) {
      var k = 128 / Math.max(lum, 1);
      r *= k; g *= k; b *= k;
    }
    var rr = clamp(r), gg = clamp(g), bb = clamp(b);
    var solid = 'rgb(' + rr + ',' + gg + ',' + bb + ')';
    var light = 'rgb(' + clamp(r + 34) + ',' + clamp(g + 34) + ',' + clamp(b + 34) + ')';
    rootStyle.setProperty('--nav-accent', 'linear-gradient(135deg,' + light + ',' + solid + ')');
    rootStyle.setProperty('--nav-accent-solid', solid);
    rootStyle.setProperty('--nav-accent-soft', 'rgba(' + rr + ',' + gg + ',' + bb + ',.13)');
    rootStyle.setProperty('--nav-accent-ring', 'rgba(' + rr + ',' + gg + ',' + bb + ',.22)');
    rootStyle.setProperty('--nav-accent-text', '#fff');
  }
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
        setAccent(r / n, g / n, b / n);
      } catch (e) { /* \u8DE8\u57DF\u6216 canvas \u53D7\u9650\u65F6\u4FDD\u7559\u9ED8\u8BA4\u8272 */ }
    };
    img.src = src;
  }
  function resetAccent() {
    ['--nav-accent', '--nav-accent-solid', '--nav-accent-soft', '--nav-accent-ring', '--nav-accent-text']
      .forEach(function (k) { rootStyle.removeProperty(k); });
    accentFromImage(DEFAULT_BG);
  }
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
    else resetAccent();
  } catch (e) { resetAccent(); }

  var bgModal = $('bgModal');
  $('editBgBtn').addEventListener('click', function () { bgModal.classList.add('show'); });
  $('bgClose').addEventListener('click', function () { bgModal.classList.remove('show'); });
  bgModal.addEventListener('click', function (e) { if (e.target === bgModal) bgModal.classList.remove('show'); });
  $('pickBgBtn').addEventListener('click', function () { $('bgFile').click(); });
  $('bgFile').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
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
        try { localStorage.setItem(BG_KEY, dataUrl); } catch (err) { toast('\u672C\u5730\u7A7A\u95F4\u4E0D\u8DB3\uFF0C\u80CC\u666F\u53EA\u5728\u672C\u6B21\u6253\u5F00\u6709\u6548', 'warn'); }
        applyBg(dataUrl);
        accentFromImage(dataUrl);
        bgModal.classList.remove('show');
        toast('\u80CC\u666F\u5DF2\u66F4\u65B0');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });
  $('resetBgBtn').addEventListener('click', function () {
    try { localStorage.removeItem(BG_KEY); } catch (e) {}
    applyBg(null);
    resetAccent();
    bgModal.classList.remove('show');
    toast('\u5DF2\u6062\u590D\u9ED8\u8BA4\u80CC\u666F');
  });

  /* ---------------- \u6A21\u5F0F\u5207\u6362 ---------------- */
  var MODE_KEY = 'mhzun_nav_mode';
  var tabHome = $('tabHome');
  var tabSearch = $('tabSearch');
  function applyMode(mode) {
    var searchMode = mode === 'search';
    document.body.classList.toggle('mode-search', searchMode);
    document.body.classList.toggle('mode-home', !searchMode);
    tabHome.setAttribute('aria-selected', String(!searchMode));
    tabSearch.setAttribute('aria-selected', String(searchMode));
    document.title = searchMode ? (UI.welcomeSearch || UI.pageTitle || '\u641C\u7D22') : (UI.pageTitle || UI.welcomeHome || '\u4E2A\u4EBA\u4E3B\u9875');
  }
  var savedMode = 'home';
  try { var m = localStorage.getItem(MODE_KEY); if (m === 'search' || m === 'home') savedMode = m; } catch (e) {}
  applyMode(savedMode);
  function goMode(next) {
    try { localStorage.setItem(MODE_KEY, next); } catch (e) {}
    applyMode(next);
    if (next === 'search') setTimeout(function () { $('searchInput').focus(); }, 60);
  }
  tabHome.addEventListener('click', function () { goMode('home'); });
  tabSearch.addEventListener('click', function () { goMode('search'); });
  $('homeBtn').addEventListener('click', function () { goMode('home'); });

  /* ---------------- \u641C\u7D22\u5F15\u64CE\u4E0E\u5386\u53F2 ---------------- */
  var ENGINES = {
    baidu: { name: '\u767E\u5EA6', url: 'https://www.baidu.com/s?wd=' },
    google: { name: 'Google', url: 'https://www.google.com/search?q=' },
    bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
    sogou: { name: '\u641C\u72D7', url: 'https://www.sogou.com/web?query=' }
  };
  var ICON_HISTORY = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>');
  var ICON_SEARCH = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>');
  var ICON_CLEAR = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>');

  var ENGINE_KEY = 'mhzun_nav_engine';
  var currentEngine = 'baidu';
  var enginePicker = $('enginePicker');
  var engineMenu = $('engineMenu');
  var engineLabel = $('engineLabel');

  function selectEngine(val, persist) {
    if (!ENGINES[val]) return;
    currentEngine = val;
    engineLabel.textContent = ENGINES[val].name;
    var opts = engineMenu.querySelectorAll('.engine-option');
    for (var i = 0; i < opts.length; i++) {
      opts[i].classList.toggle('selected', opts[i].getAttribute('data-val') === val);
    }
    enginePicker.classList.remove('open');
    if (persist !== false) { try { localStorage.setItem(ENGINE_KEY, val); } catch (e) {} }
    if ($('searchInput').value.trim()) renderSuggest();
  }
  try {
    var savedEngine = localStorage.getItem(ENGINE_KEY);
    if (savedEngine && ENGINES[savedEngine]) currentEngine = savedEngine;
  } catch (e) {}
  selectEngine(currentEngine, false);

  $('engineTrigger').addEventListener('click', function (e) {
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

  var HISTORY_KEY = 'mhzun_nav_history';
  function getHistory() {
    try {
      var h = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return h && h.length ? h.slice(0, 10) : [];
    } catch (e) { return []; }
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

  var input = $('searchInput');
  var sug = $('suggest');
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
  function bookItems(q, limit) {
    var low = q.toLowerCase();
    return ALL.filter(function (x) {
      return (x.name + ' ' + x.desc + ' ' + x.url).toLowerCase().indexOf(low) >= 0;
    }).slice(0, limit).map(function (x) {
      return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
    });
  }
  function buildItems(q) {
    var bookHits = bookItems(q, 4);
    webSuggest(q, function (webHits) {
      webHits = (webHits || []).slice(0, 6).filter(function (w) { return w && w.trim(); });
      var items;
      if (webHits.length) {
        items = bookHits.concat(webHits.map(function (w) {
          return { kind: 'web', name: w, icon: ICON_SEARCH, badge: '\u641C\u7D22', target: w };
        }));
      } else {
        items = bookItems(q, 10);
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
        ? '<span class="sug-badge">' + esc(x.badge) + '</span>'
        : '<span class="sug-desc">' + esc(x.desc || '') + '</span>';
      html += '<div class="sug-item" data-i="' + i + '" style="animation-delay:' + (i * 25) + 'ms" data-kind="' + esc(x.kind) + '" data-target="' + esc(x.target) + '">' +
        '<img class="sug-icon" src="' + esc(x.icon || ICON_SEARCH) + '" alt=""><span class="sug-name">' + esc(x.name) + '</span>' + right + '</div>';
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
  function showHistoryOrBlank() {
    var h = getHistory();
    var items;
    if (h.length) {
      items = h.map(function (w) {
        return { kind: 'web', name: w, icon: ICON_HISTORY, badge: '\u5386\u53F2', target: w };
      });
      items.push({ kind: 'clear', name: '\u6E05\u7A7A\u641C\u7D22\u5386\u53F2', icon: ICON_CLEAR, badge: '', target: '' });
    } else {
      items = ALL.slice(0, 10).map(function (x) {
        return { kind: 'book', name: x.name, desc: host(x.url), icon: x.icon, target: x.url };
      });
    }
    paintSuggest(items);
  }
  input.addEventListener('focus', renderSuggest);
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
      input.blur();
    }
  });
  $('searchBtn').addEventListener('click', function () { doSearch(); });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.searchbar')) hideSuggest();
  });

  /* \u5FEB\u6377\u952E\uFF1A/ \u6216 Ctrl/\u2318 + K \u76F4\u8FBE\u641C\u7D22 */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); goMode('search'); return;
    }
    if (e.key === '/' && !typing && !bgModal.classList.contains('show')) {
      e.preventDefault(); goMode('search');
    }
    if (e.key === 'Escape' && bgModal.classList.contains('show')) bgModal.classList.remove('show');
  });

  /* ---------------- \u4E66\u7B7E\u6761\uFF1A\u6EDA\u8F6E\u7FFB\u5217 + \u62D6\u62FD + \u7BAD\u5934 ---------------- */
  var strip = $('bookmarkStrip');
  function colStep() {
    var card = strip.querySelector('.nav-card');
    if (!card) return 220;
    var gap = parseFloat(getComputedStyle(strip).columnGap) || 12;
    return card.getBoundingClientRect().width + gap;
  }
  function limit(v) { return Math.max(0, Math.min(v, strip.scrollWidth - strip.clientWidth)); }
  function move(dir) {
    var step = colStep();
    strip.scrollTo({ left: limit(Math.round(strip.scrollLeft / step) * step + dir * step), behavior: 'smooth' });
  }
  $('stripPrev').addEventListener('click', function () { move(-1); });
  $('stripNext').addEventListener('click', function () { move(1); });

  var wheelLock = false;
  strip.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    if (wheelLock) return;
    wheelLock = true;
    setTimeout(function () { wheelLock = false; }, 300);
    move(e.deltaY > 0 ? 1 : -1);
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

  /* ---------------- \u5173\u4E8E\u6211\uFF08\u6570\u636E\u6CE8\u5165\u589E\u5F3A\uFF09 ---------------- */
  if (PERSONAL.title) $('profileTitle').textContent = PERSONAL.title;
  if (PERSONAL.lines && PERSONAL.lines.length) {
    var box = $('profileLines');
    box.innerHTML = PERSONAL.lines.map(function (line) {
      return '<p class="profile-line">' + esc(line) + '</p>';
    }).join('');
  }
  var monogram = $('profileAvatar');
  if (monogram) monogram.textContent = (UI.heroName || 'M').charAt(0).toUpperCase();
})();
` }, "/personal.json": { "t": "application/json; charset=utf-8", "e": '"cdbab56f77b07ca5"', "b": '{\n  "title": "\u5173\u4E8E\u6211",\n  "lines": [\n    "\u4F60\u597D\uFF0C\u6211\u662F Mohuanzun\u3002\u6B22\u8FCE\u6765\u5230\u6211\u7684\u4E2A\u4EBA\u4E3B\u9875\u3002",\n    "\u8FD9\u91CC\u6536\u96C6\u4E86\u5E38\u7528\u7684\u7F51\u7AD9\u3001\u5DE5\u5177\u4E0E\u4E66\u7B7E\uFF0C\u5E0C\u671B\u4E5F\u80FD\u7ED9\u4F60\u7684\u65E5\u5E38\u4E0A\u7F51\u7701\u51E0\u6B65\u3002"\n  ],\n  "badge": "\u6301\u7EED\u6574\u7406\u4E2D"\n}\n' }, "/site-info.json": { "t": "application/json; charset=utf-8", "e": '"329029b8a484f298"', "b": '{\n  "pageTitle": "Mohuanzun \xB7 \u4E2A\u4EBA\u4E3B\u9875",\n  "welcomeHome": "\u6B22\u8FCE\u8BBF\u95EE Mohuanzun \u7684\u4E3B\u9875",\n  "welcomeHomeEn": "WELCOME TO MY HOMEPAGE",\n  "welcomeSearch": "\u641C\u7D22\u4E9B\u4EC0\u4E48\u2026",\n  "welcomeSearchEn": "WELCOME BACK, WHAT ARE YOU SEARCHING FOR",\n  "switchToSearch": "\u5207\u6362\u5230\u641C\u7D22\u9996\u9875",\n  "switchToHome": "\u8FD4\u56DE\u4E2A\u4EBA\u4E3B\u9875",\n  "heroName": "Mohuanzun",\n  "eyebrow": "MOHUANZUN \xB7 PERSONAL SPACE",\n  "tagline": "\u8FD9\u91CC\u6C47\u603B\u4E86 Mohuanzun \u5E38\u7528\u7684\u7F51\u7AD9\u3001\u4E66\u7B7E\u4E0E\u641C\u7D22\u5165\u53E3\uFF0C\u6B22\u8FCE\u968F\u624B\u901B\u901B\u3002",\n  "navLabel": "\u4E2A\u4EBA\u4E3B\u9875",\n  "searchLabel": "\u641C\u7D22\u9996\u9875"\n}\n' }, "/sites/git.png": { "t": "image/png", "e": '"9869bd5eb5534464"', "b64": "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" }, "/sites/home.jpg": { "t": "image/jpeg", "e": '"0701afdedc972593"', "b64": "/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCAAgACADASIAAhEBAxEB/8QAGgAAAgIDAAAAAAAAAAAAAAAABgcECAIFCf/EACsQAAEDAgUDAwQDAAAAAAAAAAECAwQFEQAGBxIxEyFRCCJBFDKBkRUjsf/EABUBAQEAAAAAAAAAAAAAAAAAAAIB/8QAFhEBAQEAAAAAAAAAAAAAAAAAABEB/9oADAMBAAIRAxEAPwCrHBxOocE1OqRoKY8iQuQsNpbYtvUTxa/bEHuO+Gz6dYrc7PUOnpSkSJSyOqEblNtgEqsfi9ucEDy009PdEgQEJqKnpcklKlXSgbU/LS7XS4m/kGx4OCfNXpi06zHHX0KUaXLXez8JZRY+dn2n9YPP4uTl+npRS1dfa7vcD/uU4j5SCOD47Y3QV/WCfabe0HkYsOOdelGUqdnTNLVFqomIYkpKQ/FSVKaV8G1iLeb4bOWNIszab6gok5eqX1MdpYUHW2wHthNtjiFcDyQCD5GDjSnKsXIMaFIjJWtt8WkF5kJ3G/wb/wC4PM0VCPNzFQDTnG1PB/pqcT3Q43s3KSSOeB+cTBzBy5ODPSLxJdd+1IPYYxfnsw46pMt5tICd5uqwsPN/jCvzfqbS8uOtSp05MCGh1fRbU2SXCk2t5sbH94r7q1qtmLM1WW1Q5rzdLdZSgtMoKTyVdye9iTf8DxhUq//Z" }, "/sites/pan.svg": { "t": "image/svg+xml; charset=utf-8", "e": '"e957e3e93bc0c5e8"', "b": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n  <rect width="64" height="64" rx="14" fill="#1e88e5"/>\n  <path d="M18 44h28a9 9 0 0 0 1-17.9A13 13 0 0 0 22.4 24 10 10 0 0 0 18 44z" fill="#fff"/>\n  <path d="M25 36h14M25 41h9" stroke="#1e88e5" stroke-width="2.5" stroke-linecap="round"/>\n</svg>\n' }, "/sites/work.svg": { "t": "image/svg+xml; charset=utf-8", "e": '"d0afffc3150a764e"', "b": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n  <rect width="64" height="64" rx="14" fill="#8e24aa"/>\n  <circle cx="24" cy="25" r="8" fill="#fff"/>\n  <circle cx="43" cy="27" r="6" fill="#fff" opacity=".85"/>\n  <path d="M10 50c0-8 6.3-13 14-13s14 5 14 13z" fill="#fff"/>\n  <path d="M40 39c7 0 13 4.5 13 11" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>\n</svg>\n' } };

// .build/entry.js
var CACHE_IMMUTABLE = "public, max-age=86400";
var CACHE_HTML = "no-cache";
var binCache = /* @__PURE__ */ new Map();
function toBody(a) {
  if (a.b !== void 0) return a.b;
  let body = binCache.get(a);
  if (body) return body;
  const raw2 = atob(a.b64);
  const bytes = new Uint8Array(raw2.length);
  for (let i = 0; i < raw2.length; i++) bytes[i] = raw2.charCodeAt(i);
  binCache.set(a, bytes);
  return bytes;
}
function serveAsset(asset, request, url) {
  const headers = new Headers({
    "content-type": asset.t,
    etag: asset.e,
    "cache-control": asset.t.startsWith("text/html") ? CACHE_HTML : CACHE_IMMUTABLE,
    "x-content-type-options": "nosniff"
  });
  const inm = request.headers.get("if-none-match");
  if (inm && inm.split(",").some((v) => v.trim() === asset.e)) {
    return new Response(null, { status: 304, headers });
  }
  if (request.method === "HEAD") {
    headers.set("content-length", String(toBody(asset).byteLength ?? toBody(asset).length));
    return new Response(null, { status: 200, headers });
  }
  return new Response(toBody(asset), { status: 200, headers });
}
function resolveAsset(pathname) {
  if (ASSETS[pathname]) return ASSETS[pathname];
  if (pathname.endsWith("/")) {
    const idx = pathname + "index.html";
    if (ASSETS[idx]) return ASSETS[idx];
  } else {
    const idx = pathname + "/index.html";
    if (ASSETS[idx]) return ASSETS[idx];
  }
  return null;
}
var entry_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "GET" || request.method === "HEAD") {
      let pathname = url.pathname;
      try {
        pathname = decodeURIComponent(pathname);
      } catch (e) {
      }
      const asset = resolveAsset(pathname);
      if (asset) return serveAsset(asset, request, url);
    }
    return app_default.fetch(request, env, ctx);
  }
};
export {
  entry_default as default
};
//# sourceMappingURL=worker.js.map
