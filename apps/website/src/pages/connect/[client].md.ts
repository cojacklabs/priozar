import { CLIENTS, type Client } from "../../data/clients.js";
import { clientMarkdown } from "../../lib/markdown.js";
import { text } from "../../lib/respond.js";

export function getStaticPaths() {
  return CLIENTS.map((client) => ({
    params: { client: client.id },
    props: { client },
  }));
}

export const GET = ({ props }: { props: { client: Client } }) =>
  text(clientMarkdown(props.client));
