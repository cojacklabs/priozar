export const text = (body: string, type = "text/markdown") =>
  new Response(body, {
    headers: { "Content-Type": `${type}; charset=utf-8` },
  });
