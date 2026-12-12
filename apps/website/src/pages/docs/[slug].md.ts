import { DOCS } from "../../lib/docs.js";
import { text } from "../../lib/respond.js";

export function getStaticPaths() {
  return DOCS.map((doc) => ({ params: { slug: doc.slug }, props: { doc } }));
}

export const GET = ({ props }: { props: { doc: (typeof DOCS)[number] } }) =>
  text(props.doc.markdown);
