import type { ReactNode } from 'react';
export function TreeViewport({children}:{children:ReactNode}) {
 return <div style={{ "--tree-ground": `url("${import.meta.env.BASE_URL}art/ground.png")` } as import("react").CSSProperties} className="tree-window tree-static"><div className="tree-static-stage">{children}</div></div>;
}
