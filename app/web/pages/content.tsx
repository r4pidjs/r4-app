import { CONTENT_COMPONENTS } from "../content/registry.js";

export type ContentProps = {
  path: string;
};

export function Content({ path }: ContentProps) {
  const Page = CONTENT_COMPONENTS[path];

  if (Page === undefined) {
    return (
      <div className="not-found container">
        <p className="eyebrow">Content missing</p>
        <h1>This page has not been written.</h1>
        <p>The route exists, but there is no content registered for {path}.</p>
      </div>
    );
  }

  return <Page />;
}
