// Router mínimo con la misma forma que Express (router.get/post/put/patch/delete,
// req.params/query/body/user, res.status().json()). Permite reutilizar en el
// navegador la lógica de las rutas del servidor para la demo pública.

const compile = (pattern) => {
  const keys = [];
  const source = pattern
    .split('/')
    .map((part) => {
      if (part.startsWith(':')) {
        keys.push(part.slice(1));
        return '([^/]+)';
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { regex: new RegExp(`^${source}/?$`), keys };
};

export function createRouter() {
  const routes = [];
  const add = (method) => (path, ...handlers) => {
    routes.push({ method, ...compile(path), handlers });
  };
  return {
    routes,
    get: add('GET'),
    post: add('POST'),
    put: add('PUT'),
    patch: add('PATCH'),
    delete: add('DELETE'),
  };
}

export function createResponse() {
  const res = {
    statusCode: 200,
    body: undefined,
    headers: {},
    finished: false,
    status(code) {
      res.statusCode = code;
      return res;
    },
    set(name, value) {
      res.headers[name] = value;
      return res;
    },
    json(payload) {
      res.body = payload;
      res.finished = true;
      return res;
    },
  };
  return res;
}

// Recorre los routers montados (prefijo -> router) y ejecuta la cadena de handlers.
export async function dispatch(mounts, req) {
  for (const [prefix, router] of mounts) {
    if (!req.path.startsWith(prefix)) continue;
    const rest = req.path.slice(prefix.length) || '/';
    for (const route of router.routes) {
      if (route.method !== req.method) continue;
      const match = rest.match(route.regex);
      if (!match) continue;
      req.params = Object.fromEntries(route.keys.map((k, i) => [k, decodeURIComponent(match[i + 1])]));
      const res = createResponse();
      for (const handler of route.handlers) {
        let calledNext = false;
        await handler(req, res, () => {
          calledNext = true;
        });
        if (res.finished || !calledNext) break;
      }
      return res;
    }
  }
  return null;
}
