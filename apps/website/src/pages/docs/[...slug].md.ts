import { ALL_DOCS } from "../../lib/docs.js";
import { text } from "../../lib/respond.js";

export function getStaticPaths() {
  return ALL_DOCS.map((doc) => ({
    params: { slug: doc.slug },
    props: { doc },
  }));
}

export const GET = ({ props }: { props: { doc: (typeof ALL_DOCS)[number] } }) =>
  text(props.doc.markdown);
