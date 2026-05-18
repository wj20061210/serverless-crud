type Handler<T = Record<string, string>> = (params?: T) => Promise<Response>;

interface Route {
  pattern: RegExp;
  handler: Handler;
  paramNames: string[];
}

export class Router {
  private routes: Map<string, Route[]> = new Map();

  get(path: string, handler: Handler): void {
    this.addRoute('GET', path, handler);
  }

  post(path: string, handler: Handler): void {
    this.addRoute('POST', path, handler);
  }

  put(path: string, handler: Handler): void {
    this.addRoute('PUT', path, handler);
  }

  delete(path: string, handler: Handler): void {
    this.addRoute('DELETE', path, handler);
  }

  private addRoute(method: string, path: string, handler: Handler): void {
    const paramNames: string[] = [];
    const regexPattern = path.replace(/:([^/]+)/g, (match, paramName) => {
      paramNames.push(paramName);
      return '([^/]+)';
    });

    const route: Route = {
      pattern: new RegExp(`^${regexPattern}$`),
      handler,
      paramNames
    };

    if (!this.routes.has(method)) {
      this.routes.set(method, []);
    }
    this.routes.get(method)!.push(route);
  }

  async handle(request: Request): Promise<Response> {
    const method = request.method;
    const url = new URL(request.url);
    const path = url.pathname;

    const methodRoutes = this.routes.get(method);
    if (!methodRoutes) {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    for (const route of methodRoutes) {
      const match = path.match(route.pattern);
      if (match) {
        const params: Record<string, string> = {};
        route.paramNames.forEach((name, index) => {
          params[name] = match[index + 1];
        });
        
        try {
          return await route.handler(params);
        } catch (error) {
          console.error('Route handler error:', error);
          return new Response(JSON.stringify({ 
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error'
          }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
          });
        }
      }
    }

    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
