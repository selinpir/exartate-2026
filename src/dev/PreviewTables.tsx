import type { ReactNode } from 'react';
import type { PreviewLabels } from '../i18n/devPreview';
type Rows = [string, ReactNode][];
export function Facts({ rows }: { rows: Rows }) {
  return (
    <dl>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Distribution({
  title,
  id,
  rows,
  l,
}: {
  title: string;
  id?: string;
  rows: Rows;
  l: PreviewLabels;
}) {
  return (
    <details id={id}>
      <summary>{title}</summary>
      <table>
        <thead>
          <tr>
            <th>{l.bucket}</th>
            <th>{l.value}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, value]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
