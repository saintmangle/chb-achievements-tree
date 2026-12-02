import type { CatalogAchievement } from '../hooks/useAppData';
import './BranchList.css';

type Props = {
  items: CatalogAchievement[];
  title: string;
  selected: string | null;
  completed: Record<string, boolean>;
  onSelect: (id: string) => void;
};

function orderedRows(items: CatalogAchievement[]) {
  const ordered = [...items].sort((a, b) => a.order - b.order);
  const ids = new Set(ordered.map(item => item.id));
  const children = new Map<string, CatalogAchievement[]>();
  for (const item of ordered) {
    if (!item.requires || !ids.has(item.requires)) continue;
    const siblings = children.get(item.requires) ?? [];
    siblings.push(item);
    children.set(item.requires, siblings);
  }
  const rows: { item: CatalogAchievement; depth: number }[] = [];
  const seen = new Set<string>();
  function visit(item: CatalogAchievement, depth: number) {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    rows.push({ item, depth });
    for (const child of children.get(item.id) ?? []) visit(child, depth + 1);
  }
  for (const item of ordered) {
    if (!item.requires || !ids.has(item.requires)) visit(item, 0);
  }
  // Keep malformed cycles in a remote catalog visible exactly once.
  for (const item of ordered) if (!seen.has(item.id)) visit(item, 0);
  return rows;
}

export function BranchList({ items, title, selected, completed, onSelect }: Props) {
  return <ul className="branch-list" aria-label={title}>
    {!items.length && <li className="branch-empty">Пока нет достижений</li>}
    {orderedRows(items).map(({ item, depth }) => (
      <li key={item.id} className={depth ? 'continuation' : undefined}
          style={{ marginInlineStart: Math.min(depth, 3) * 14 }}>
        <button type="button" className={'branch-entry' + (completed[item.id] ? ' earned' : '')}
                aria-pressed={selected === item.id} onClick={() => onSelect(item.id)}>
          <span className="entry-icon" aria-hidden="true">
            {String(item.order).padStart(2, '0')}
            {item.icon_url && <img key={item.icon_url} src={item.icon_url} alt="" loading="lazy"
              onError={event => { event.currentTarget.hidden = true; }} />}
          </span>
          <span className="entry-copy"><strong>{item.title}</strong>
            {item.description && <span>{item.description}</span>}
            {completed[item.id] && <small>Выполнено</small>}
          </span>
        </button>
      </li>
    ))}
  </ul>;
}
